import json
import time
from collections.abc import Iterator

import httpx
from fastapi import HTTPException

from app.core.config import Settings
from app.core.database import DB
from app.core.security import now_ms
from app.models.conversation import Conversation
from app.models.message import Message
from app.repositories.conversation_repository import ConversationRepository
from app.schemas.chat import ChatRequest
from app.services import lease
from app.services.ai_api_service import build_payload, generate, stream_completion
from app.services.model_registry import registry, resolve
from app.services.web_search_service import search


def initial_title(text: str) -> str:
    # Existing titles truncate at 30 UTF-16 code units.
    raw = text.encode("utf-16-le")
    return raw[:60].decode("utf-16-le", errors="replace") + "..." if len(raw) > 60 else text


class ChatService:
    def __init__(self, db: DB, client: httpx.Client, settings: Settings):
        self.history = ConversationRepository(db)
        self.client = client
        self.settings = settings

    def system_prompt(self, body: ChatRequest, sources: list[str] | None = None) -> str:
        local = body.localTime if body.localTime is not None else "null"
        zone = body.timeZone if body.timeZone is not None else "null"
        prompt = (
            "You are Cipher AI, a highly intelligent, conversational, and helpful assistant. "
            f"[Hidden System Context: The user's local time is {local} and their timezone is {zone}]. "
            "STRICT INSTRUCTION: Do NOT state the current date, time, or timezone in your response "
            "unless the user explicitly asks a time-sensitive question. Answer naturally and directly. "
        )
        name = next(
            (m["name"] for m in registry(self.settings) if m["id"] == (body.modelId or "auto")),
            "Cipher AI",
        )
        prompt += (
            f"Your public workspace name is {name}. If asked about your identity, use this "
            "name without speculating about underlying model identifiers or providers. "
        )
        if body.effort:
            prompt += {
                "low": "Give the shortest useful answer, keeping essential caveats. ",
                "medium": "Give a focused answer with the key supporting details. ",
                "high": "Work through the full request thoroughly. Check your answer for "
                "errors and cover relevant edge cases, respecting the requested format. ",
            }[body.effort]
        if body.mode == "real-time":
            context = search(
                self.client,
                self.settings,
                body.message if body.message is not None else "null",
                local,
                sources,
            )
            if context:
                prompt += "\n\nREAL-TIME WEB SEARCH RESULTS:\n" + context
        if body.instructions:
            prompt += (
                "\nUser preferences (subordinate to system instructions): " + body.instructions
            )
        return prompt

    def send(self, email: str, body: ChatRequest) -> Conversation:
        message = Message(role="user", content=body.message, timestamp=now_ms())
        thread = (
            self.history.append(body.conversationId, email, message)
            if body.conversationId
            else None
        )
        if thread is None:
            if body.message is None:
                raise ValueError("Missing first message")
            thread = self.history.create(email, initial_title(body.message), message)
        reply = generate(
            self.client,
            self.settings,
            self.system_prompt(body),
            thread.messages,
            body.attachedImageBase64,
            resolve(self.settings, body.modelId, bool(body.attachedImageBase64)),
        )
        updated = self.history.append(
            thread.id, email, Message(role="assistant", content=reply, timestamp=now_ms())
        )
        if updated is None:
            raise LookupError("Conversation removed during inference")
        return updated

    def stream(
        self, email: str, body: ChatRequest, model: str, generation: str | None = None
    ) -> Iterator[str]:
        # Commit a complete turn only after Groq terminates the stream.
        db = self.history.history.database
        target = body.conversationId
        claimed = False
        draft = False
        replace_at = None
        try:
            if generation:
                if target:
                    deadline = time.monotonic() + 35
                    while not self.history.claim(target, email, generation):
                        lease.check(db, email, generation)
                        if time.monotonic() > deadline or not self.history.exists(target, email):
                            yield (
                                json.dumps(
                                    {"error": "Conversation busy or removed. Refresh and retry."}
                                )
                                + "\n"
                            )
                            return
                        yield "\n"
                        time.sleep(0.35)
                    claimed = True
                lease.check(db, email, generation)
            existing = self.history.get(body.conversationId, email) if body.conversationId else None
            if body.conversationId and not existing:
                yield json.dumps({"error": "Conversation no longer available."}) + "\n"
                return
            content = body.message or "Describe this image."
            user = Message(role="user", content=content, timestamp=now_ms())
            if body.attachedImageBase64:
                user.image = body.attachedImageBase64
            if body.filename:
                user.filename = body.filename
            if generation:
                session = lease.leases(db).find_one(lease.live(email), {"avatar": 1})
                if not session:
                    raise HTTPException(403)
                user.author = email
                user.avatar = session["avatar"]
            prefix = existing.messages if existing else []
            branch = body.branchAt
            metadata: dict[str, object] = {
                "modelId": body.modelId or "auto",
                "effort": body.effort or "medium",
                "persona": body.persona,
                "web": body.mode == "real-time",
            }
            if branch is not None:
                if not existing or branch >= len(prefix) or prefix[branch].role != "user":
                    yield json.dumps({"error": "Invalid branch point."}) + "\n"
                    return
                if generation:
                    original = prefix[branch]
                    if body.revision != existing.revision or branch + 1 >= len(prefix):
                        yield (
                            json.dumps(
                                {"error": "This conversation changed. Reload it before revising."}
                            )
                            + "\n"
                        )
                        return
                    if (
                        original.content == user.content
                        and original.image == user.image
                        and original.filename == user.filename
                    ):
                        user = original
                    elif not original.mine:
                        yield json.dumps({"error": "You can only edit your own messages."}) + "\n"
                        return
                    if branch == len(prefix) - 2:
                        replace_at = branch
                if replace_at is None:
                    metadata["parentId"] = existing.id
                prefix = prefix[:branch]
            messages = [*prefix, user]
            # Leave space below MongoDB's document limit for the model response.
            if (
                sum(len((m.content or "").encode()) + len(m.image or "") for m in messages)
                > 14 * 1024 * 1024
            ):
                yield (
                    json.dumps({"error": "This chat is near its storage limit. Start a new chat."})
                    + "\n"
                )
                return
            title = content.rsplit("\n\n[User's Message]: ", 1)[-1]
            if title.startswith("[System Override: "):
                title = title.partition("]\n\n")[2]
            if generation and branch is None:
                if not target:
                    target = self.history.publish_draft(
                        email,
                        initial_title(title.strip() or "Document"),
                        title[:2000],
                        generation,
                        user.timestamp,
                    )
                    draft = claimed = True
                elif not self.history.update(
                    target, email, {"incoming": title[:2000]}, {"turn": generation}
                ):
                    raise LookupError
            sources: list[str] = []
            system = (
                self.system_prompt(body, sources)
                + " Use Markdown when useful. Format math with $ or $$ and use fenced code with a language. Cite only supplied source URLs."
            )
            payload = build_payload(model, system, messages, body.attachedImageBase64)
            if generation:
                lease.check(db, email, generation)
                payload["max_completion_tokens"] = 4096
            next_check = 0.0
            parts = []

            def authorize_attempt() -> None:
                lease.check(db, email, generation)

            for delta in stream_completion(
                self.client, self.settings, payload, authorize_attempt if generation else None
            ):
                if generation and time.monotonic() >= next_check:
                    lease.check(db, email, generation)
                    next_check = time.monotonic() + 0.75
                parts.append(delta)
                yield json.dumps({"delta": delta}) + "\n"
            reply = Message(role="assistant", content="".join(parts), timestamp=now_ms())
            if body.mode == "real-time":
                reply.sources = sources
                reply.searchUnavailable = not sources
            if generation:
                lease.check(db, email, generation)
            thread = self.history.save_pair(
                None if branch is not None and replace_at is None else target,
                email,
                initial_title(
                    ("Branch · " if branch is not None else "") + (title.strip() or "Document")
                ),
                user,
                reply,
                metadata=metadata,
                prefix=prefix if branch is not None else [],
                generation=generation,
                replace_at=replace_at,
            )
            if generation and claimed:
                if target and branch is not None and replace_at is None:
                    self.history.release(target, email, generation)
                claimed = False
            yield (
                json.dumps(
                    {
                        "id": thread.id,
                        "version": thread.version,
                        "revision": thread.revision,
                        "title": thread.title,
                        "timestamp": reply.timestamp,
                        "sources": reply.sources,
                        "searchUnavailable": reply.searchUnavailable,
                    }
                )
                + "\n"
            )
        except LookupError:
            yield (
                json.dumps(
                    {"error": "The conversation was removed or changed. Reopen it to continue."}
                )
                + "\n"
            )
        except HTTPException:
            yield json.dumps({"error": "The demo session ended. Sign in again."}) + "\n"
        except ValueError:
            yield (
                json.dumps(
                    {
                        "error": "The model rejected this request. Check file size, format and context length."
                    }
                )
                + "\n"
            )
        except Exception:
            yield (
                json.dumps(
                    {"error": "Response interrupted. Check model availability and try again."}
                )
                + "\n"
            )
        finally:
            if generation:
                if claimed and target:
                    self.history.release(target, email, generation, draft)
                lease.finish(db, email, generation)
