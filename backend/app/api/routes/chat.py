import base64
import hashlib
import json
import secrets
from typing import Any

from fastapi import APIRouter, HTTPException, Response
from fastapi.responses import JSONResponse, StreamingResponse
from starlette.background import BackgroundTask

from app.api.dependencies import Auth, Chat, Email
from app.api.limits import enforce_limit
from app.core.security import now_ms
from app.models.conversation import Conversation
from app.repositories.conversation_repository import by_id
from app.schemas.chat import ChatRequest, Organization, Rating, RenameRequest, ShareKey
from app.services import lease, weather
from app.services.model_registry import registry, resolve

router = APIRouter(prefix="/api/chat")


@router.post("/weather")
def conditions(
    cell: weather.Cell, service: Auth, email: Email, response: Response
) -> weather.Conditions:
    enforce_limit(service.db, email, "weather", 6)
    response.headers["Cache-Control"] = "private, no-store"
    return weather.forecast(cell, service.settings.open_meteo_key.get_secret_value())


@router.post("/heartbeat")
def heartbeat(service: Auth, email: Email) -> dict[str, Any]:
    if not service.settings.demo_only:
        raise HTTPException(404)
    enforce_limit(service.db, email, "heartbeat", 30)
    return lease.renew(service.db, email, service.settings)


@router.put("/avatar/{name}")
def avatar(name: str, service: Auth, email: Email) -> dict[str, str]:
    if not service.settings.demo_only or name not in lease.AVATARS:
        raise HTTPException(400)
    enforce_limit(service.db, email, "avatar", 30)
    if (
        not lease.leases(service.db)
        .update_one(lease.live(email), {"$set": {"avatar": name}})
        .matched_count
    ):
        raise HTTPException(403)
    return {"avatar": name}


@router.get("/changes")
def changes(service: Chat, email: Email) -> dict[str, int]:
    if not service.settings.demo_only:
        raise HTTPException(404)
    collection = service.history.history
    enforce_limit(collection.database, email, "changes", 60)
    return {
        str(row["_id"]): row["version"]
        for row in collection.find({"userEmail": lease.WORKSPACE}, {"version": 1})
    }


@router.get("/history", response_model_exclude_unset=True)
def history(service: Chat, email: Email) -> list[Conversation]:
    return service.history.all(email)


@router.get("/history/{id}", response_model=Conversation, response_model_exclude_unset=True)
def conversation(id: str, service: Chat, email: Email) -> Conversation | Response:
    return service.history.get(id, email) or Response(status_code=404)


@router.get("/models")
def models(service: Chat, email: Email, details: bool = False) -> list[dict[str, Any]]:
    rows = registry(service.settings)
    if details and not service.settings.demo_only:
        for row in rows:
            row["provider"] = "Groq"
            row["model"] = (
                " / ".join(
                    dict.fromkeys(
                        resolve(service.settings, row["id"], image)
                        for image in ([False, True] if row["id"] == "auto" else [row["images"]])
                    )
                )
                if row["available"]
                else None
            )
    return rows


@router.post("/send", response_model=Conversation, response_model_exclude_unset=True)
def send(body: ChatRequest, service: Chat, email: Email) -> Conversation | Response:
    if body.branchAt is not None and (not body.stream or not body.conversationId):
        return JSONResponse({"error": "Branch requires a saved conversation."}, 400)
    db = service.history.history.database
    demo = service.settings.demo_only
    if demo:
        if not body.requestId:
            return JSONResponse({"error": "A unique request ID is required."}, 400)
        enforce_limit(db, "shared", "budget", 60)
    enforce_limit(db, email, "send", 12 if demo else 30)
    try:
        model = resolve(service.settings, body.modelId, bool(body.attachedImageBase64))
    except ValueError as exc:
        return JSONResponse({"error": str(exc)}, status_code=400)
    if body.stream or demo:
        if len(body.message or "") > 185000:
            return JSONResponse({"error": "Please send a shorter document."}, 400)
        image = body.attachedImageBase64
        if not (body.message or "").strip() and not image:
            return JSONResponse({"error": "Enter a message."}, status_code=400)
        if image:
            kind, _, data = image.partition(",")
            signatures = {
                "data:image/png;base64": b"\x89PNG",
                "data:image/jpeg;base64": b"\xff\xd8",
                "data:image/webp;base64": b"RIFF",
            }
            try:
                if (
                    len(data) > 4 * 1024 * 1024
                    or kind not in signatures
                    or not base64.b64decode(data, validate=True).startswith(signatures[kind])
                ):
                    raise ValueError
            except ValueError:
                return JSONResponse(
                    {"error": "Use a valid PNG, JPEG or WebP up to 3 MB."}, status_code=400
                )
        if demo and (len(body.localTime or "") > 128 or len(body.timeZone or "") > 128):
            raise HTTPException(400)
        generation = (
            lease.begin(db, email, body.requestId or secrets.token_hex(16)) if demo else None
        )
        stream = service.stream(email, body, model, generation)
        if not body.stream:
            for line in stream:
                if not line.strip():
                    continue
                event = json.loads(line)
                if "error" in event:
                    return JSONResponse(event, 502)
                if "id" in event:
                    return service.history.get(event["id"], email) or Response(status_code=404)
            raise HTTPException(502)
        return StreamingResponse(
            stream,
            background=BackgroundTask(lease.finish, db, email, generation) if generation else None,
            media_type="application/x-ndjson",
            headers={"X-Accel-Buffering": "no"},
        )
    return service.send(email, body)


@router.delete("/history/{id}")
def delete(id: str, service: Chat, email: Email) -> Response:
    service.history.delete(id, email)
    return Response(status_code=200)


@router.put("/rename/{id}", response_model=Conversation, response_model_exclude_unset=True)
def rename(id: str, body: RenameRequest, service: Chat, email: Email) -> Conversation | Response:
    return service.history.rename(id, email, body.newTitle) or Response(status_code=404)


@router.put("/organization/{id}")
def organize(id: str, body: Organization, email: Email, service: Chat) -> Response:
    changes = body.model_dump(exclude_none=True)
    if not changes:
        raise HTTPException(400)
    return Response(status_code=204 if service.history.update(id, email, changes) else 404)


@router.put("/feedback/{id}")
def feedback(id: str, body: Rating, email: Email, service: Chat) -> Response:
    key = f"messages.{body.index}"
    ok = service.history.update(
        id, email, {key + ".feedback": body.value}, {key + ".role": "assistant"}
    )
    return Response(status_code=204 if ok else 404)


@router.post("/share/{id}")
def share(id: str, email: Email, service: Chat) -> dict[str, str]:
    enforce_limit(
        service.history.history.database,
        email,
        "share",
        10,
    )
    row = service.history.get(id, email)
    if not row:
        raise HTTPException(404)
    token = secrets.token_urlsafe(32)
    grant = {
        "digest": hashlib.sha256(token.encode()).hexdigest(),
        "expires": now_ms() + 7 * 86400000,
        "count": len(row.messages),
        "title": row.title,
    }
    if not service.history.update(
        id,
        email,
        {"share": grant},
        {"revision": row.revision} if service.settings.demo_only else None,
    ):
        raise HTTPException(404)
    return {"token": token}


@router.delete("/share/{id}")
def revoke(id: str, email: Email, service: Chat) -> Response:
    return Response(status_code=204 if service.history.update(id, email, {"share": None}) else 404)


public = APIRouter()


@public.post("/api/shared/{id}")
def shared(id: str, body: ShareKey, service: Chat) -> dict[str, Any]:
    query = by_id(id)
    row = service.history.history.find_one(
        {
            **query,
            "share.digest": hashlib.sha256(body.token.encode()).hexdigest(),
            "share.expires": {"$gt": now_ms()},
        },
        {"share": 1, "messages.role": 1, "messages.content": 1},
    )
    if not row:
        raise HTTPException(404)
    grant = row["share"]
    messages = row["messages"][: grant["count"]]
    for message in messages:
        if message["role"] == "user":
            text = (message.get("content") or "").rsplit("\n\n[User's Message]: ", 1)[-1]
            message["content"] = (
                text.partition("]\n\n")[2] if text.startswith("[System Override: ") else text
            )
    return {"title": grant["title"], "messages": messages}
