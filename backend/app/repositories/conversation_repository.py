from datetime import UTC, datetime, timedelta
from typing import Any

from bson import ObjectId
from pymongo import DESCENDING, ReturnDocument

from app.core.database import DB
from app.models.conversation import Conversation
from app.models.message import Message
from app.services.lease import WORKSPACE


def by_id(identifier: str) -> dict[str, Any]:
    ids: list[ObjectId | str] = [identifier]
    if ObjectId.is_valid(identifier):
        ids.append(ObjectId(identifier))
    return {"_id": {"$in": ids}}


def workspace(email: str) -> str:
    return WORKSPACE if email.startswith("demo:") else email


def stored(message: Message) -> dict[str, Any]:
    data = message.model_dump(exclude_unset=True, exclude={"mine"})
    if message.author:
        data["author"] = message.author
    return data


def owned(identifier: str, email: str) -> dict[str, Any]:
    return {**by_id(identifier), "userEmail": workspace(email)}


def decode(row: dict[str, Any], email: str) -> Conversation:
    if row.get("userEmail") == WORKSPACE:
        for message in row.get("messages", []):
            if message["role"] == "user":
                message["mine"] = message.get("author") == email
        if row.get("turnUntil") and row["turnUntil"].replace(tzinfo=UTC) <= datetime.now(UTC):
            row.pop("incoming", None)
    if row.get("temporaryDemo") or row.get("userEmail") == WORKSPACE:
        row["userEmail"] = "demo@cipher.invalid"
    return Conversation.model_validate({**row, "id": str(row["_id"])})


class ConversationRepository:
    def __init__(self, db: DB):
        self.history = db["History"]

    def all(self, email: str) -> list[Conversation]:
        return [
            decode(row, email)
            for row in self.history.find(
                {"userEmail": workspace(email)}, {"messages.image": 0}
            ).sort("updatedAt", DESCENDING)
        ]

    def get(self, identifier: str, email: str) -> Conversation | None:
        row = self.history.find_one(owned(identifier, email))
        return decode(row, email) if row else None

    def update(
        self,
        identifier: str,
        email: str,
        changes: dict[str, Any],
        condition: dict[str, Any] | None = None,
    ) -> bool:
        query = {**owned(identifier, email), **(condition or {})}
        return bool(
            self.history.update_one(query, {"$set": changes, "$inc": {"version": 1}}).matched_count
        )

    def delete(self, identifier: str, email: str) -> None:
        self.history.delete_one(owned(identifier, email))

    def rename(self, identifier: str, email: str, title: str | None) -> Conversation | None:
        row = self.history.find_one_and_update(
            owned(identifier, email),
            {"$set": {"title": title}, "$inc": {"version": 1}},
            return_document=ReturnDocument.AFTER,
        )
        return decode(row, email) if row else None

    def create(self, email: str, title: str, message: Message) -> Conversation:
        row = {
            "_id": ObjectId(),
            "userEmail": workspace(email),
            "title": title,
            "messages": [message.model_dump(exclude_unset=True)],
            "updatedAt": message.timestamp,
            "_class": "com.chatbot.model.Conversation",
        }
        self.history.insert_one(row)
        return decode(row, email)

    def append(self, identifier: str, email: str, message: Message) -> Conversation | None:
        # Preserve existing fields, embedded messages and concurrent appends.
        row = self.history.find_one_and_update(
            owned(identifier, email),
            {
                "$push": {"messages": message.model_dump(exclude_unset=True)},
                "$set": {"updatedAt": message.timestamp},
            },
            return_document=ReturnDocument.AFTER,
        )
        return decode(row, email) if row else None

    def publish_draft(
        self, email: str, title: str, preview: str, generation: str, timestamp: int
    ) -> str:
        # Only unfinished first turns have a TTL. A successful commit removes it atomically.
        expires = datetime.now(UTC) + timedelta(seconds=120)
        row = self.history.insert_one(
            {
                "userEmail": workspace(email),
                "title": title,
                "messages": [],
                "updatedAt": timestamp,
                "turn": generation,
                "turnUntil": expires,
                "draftExpiry": expires,
                "incoming": preview,
                "version": 0,
                "revision": 0,
                "_class": "com.chatbot.model.Conversation",
            }
        )
        return str(row.inserted_id)

    def exists(self, identifier: str, email: str) -> bool:
        return self.history.find_one(owned(identifier, email), {"_id": 1}) is not None

    def claim(self, identifier: str, email: str, generation: str) -> bool:
        # Serialize only turns on this conversation. An expired worker cannot commit.
        result = self.history.update_one(
            {
                **owned(identifier, email),
                "draftExpiry": None,
                "$or": [{"turn": None}, {"$expr": {"$lte": ["$turnUntil", "$$NOW"]}}],
            },
            [
                {"$set": {"turn": generation, "turnUntil": {"$add": ["$$NOW", 120000]}}},
                {"$unset": "incoming"},
            ],
        )
        return bool(result.matched_count)

    def release(self, identifier: str, email: str, generation: str, draft: bool = False) -> None:
        if draft:
            self.history.delete_one(
                {**owned(identifier, email), "turn": generation, "draftExpiry": {"$exists": True}}
            )
            return
        self.history.update_one(
            {**owned(identifier, email), "turn": generation},
            {"$unset": {"turn": "", "turnUntil": "", "incoming": ""}, "$inc": {"version": 1}},
        )

    def save_pair(
        self,
        identifier: str | None,
        email: str,
        title: str,
        user: Message,
        reply: Message,
        *,
        metadata: dict[str, Any],
        prefix: list[Message],
        generation: str | None = None,
        replace_at: int | None = None,
    ) -> Conversation:
        pair = [stored(user), stored(reply)]
        if identifier:
            query = owned(identifier, email)
            changes: dict[str, Any] = {
                "$set": {"updatedAt": reply.timestamp, **metadata},
                "$inc": {"version": 1, "revision": 1},
            }
            if generation:
                query.update(turn=generation)
                query["$expr"] = {"$gt": ["$turnUntil", "$$NOW"]}
                changes["$unset"] = {"turn": "", "turnUntil": "", "incoming": "", "draftExpiry": ""}
            if replace_at is None:
                changes["$push"] = {"messages": {"$each": pair}}
            else:
                changes["$set"].update(
                    {
                        f"messages.{replace_at}": pair[0],
                        f"messages.{replace_at + 1}": pair[1],
                        "share": None,
                    }
                )
            found = self.history.find_one_and_update(
                query, changes, return_document=ReturnDocument.AFTER
            )
            if not found:
                raise LookupError("Conversation removed")
            return decode(found, email)
        if generation and "parentId" in metadata:
            # Reject a second revision based on the same parent snapshot.
            parent = str(metadata["parentId"])
            if not self.history.update_one(
                {
                    **owned(parent, email),
                    "turn": generation,
                    "$expr": {"$gt": ["$turnUntil", "$$NOW"]},
                },
                {"$inc": {"revision": 1, "version": 1}},
            ).matched_count:
                raise LookupError("Branch source removed")
        row = {
            "_id": ObjectId(),
            "userEmail": workspace(email),
            "title": title,
            "messages": [
                *({k: v for k, v in stored(m).items() if k != "feedback"} for m in prefix),
                *pair,
            ],
            **metadata,
            "version": 1,
            "revision": 1,
            "updatedAt": reply.timestamp,
            "_class": "com.chatbot.model.Conversation",
        }
        self.history.insert_one(row)
        return decode(row, email)
