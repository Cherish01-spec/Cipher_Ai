"""Independent expiring visitor sessions and per-session request deduplication."""

import secrets
from hashlib import sha256
from typing import Any

from fastapi import HTTPException
from pymongo import ReturnDocument, WriteConcern
from pymongo.read_preferences import ReadPreference

from app.core.config import Settings
from app.core.database import DB

WORKSPACE = "demo:public:v1"
DEFAULT = "pilot"
AVATARS = {
    "pilot",
    "studio",
    "scholar",
    "artist",
    "beard",
    "curls",
    "glasses",
    "cap",
    "fox",
    "panda",
    "cat",
    "owl",
    "orbit",
    "prism",
    "wave",
    "bloom",
}


def leases(db: DB) -> Any:
    return db["DemoChallenges"].with_options(
        write_concern=WriteConcern(w="majority", wtimeout=5000),
        read_preference=ReadPreference.PRIMARY,
    )


def identity(header: str) -> str:
    if not header.startswith("Bearer visitor.") or len(header) > 128:
        raise HTTPException(403)
    return "demo:" + sha256(header[7:].encode()).hexdigest()


def live(owner: str) -> dict[str, Any]:
    return {"_id": owner, "$expr": {"$gt": ["$expiresAt", "$$NOW"]}}


def acquire(db: DB, settings: Settings) -> str:
    token = "visitor." + secrets.token_urlsafe(32)
    owner = identity("Bearer " + token)
    leases(db).update_one(
        {"_id": owner},
        [
            {
                "$set": {
                    "avatar": DEFAULT,
                    "expiresAt": {"$add": ["$$NOW", settings.demo_lease_seconds * 1000]},
                    "deadline": {"$add": ["$$NOW", settings.demo_session_seconds * 1000]},
                }
            }
        ],
        upsert=True,
    )
    return token


def check(db: DB, owner: str, generation: str | None = None) -> None:
    query = live(owner)
    if generation:
        query["generation"] = generation
        query["$expr"] = {"$and": [query["$expr"], {"$gt": ["$busyUntil", "$$NOW"]}]}
    if not leases(db).find_one(query, {"_id": 1}):
        raise HTTPException(403)


def renew(db: DB, owner: str, settings: Settings) -> dict[str, Any]:
    row = leases(db).find_one_and_update(
        live(owner),
        [
            {
                "$set": {
                    "expiresAt": {
                        "$min": [
                            "$deadline",
                            {"$add": ["$$NOW", settings.demo_lease_seconds * 1000]},
                        ]
                    }
                }
            }
        ],
        return_document=ReturnDocument.AFTER,
    )
    if not row:
        raise HTTPException(403)
    return {"avatar": row["avatar"], "heartbeatSeconds": settings.demo_heartbeat_seconds}


def begin(db: DB, owner: str, request_id: str) -> str:
    generation = secrets.token_hex(16)
    row = leases(db).find_one_and_update(
        {
            **live(owner),
            "requests": {"$ne": request_id},
            "$or": [{"generation": None}, {"$expr": {"$lte": ["$busyUntil", "$$NOW"]}}],
        },
        [
            {
                "$set": {
                    "generation": generation,
                    "busyUntil": {"$add": ["$$NOW", 120000]},
                    "requests": {
                        "$concatArrays": [{"$ifNull": ["$requests", []]}, [request_id]],
                    },
                }
            }
        ],
    )
    if not row:
        check(db, owner)
        raise HTTPException(409)
    return generation


def finish(db: DB, owner: str, generation: str) -> None:
    leases(db).update_one(
        {"_id": owner, "generation": generation},
        {"$unset": {"generation": "", "busyUntil": ""}},
    )
