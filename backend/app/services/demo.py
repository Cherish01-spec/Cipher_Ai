"""Server-only demo verification. Never read or disclose personal email codes."""

import secrets
from datetime import UTC, datetime, timedelta

from fastapi import HTTPException

from app.core.config import Settings
from app.core.database import DB
from app.schemas.auth import Login
from app.services import lease


class DemoLogin(Login):
    avatar: str = lease.DEFAULT
    heartbeatSeconds: int


def login(db: DB, settings: Settings) -> DemoLogin:
    if not settings.demo_only:
        raise HTTPException(403)
    codes = db["DemoChallenges"]
    codes.create_index("expiresAt", expireAfterSeconds=0)
    db["History"].create_index([("userEmail", 1), ("updatedAt", -1)])
    db["History"].create_index("draftExpiry", expireAfterSeconds=0)
    db["WorkspaceLimits"].create_index("start", expireAfterSeconds=86400)
    challenge = secrets.token_hex(24)
    code = f"{secrets.randbelow(1000000):06d}"
    codes.insert_one(
        {"_id": challenge, "otp": code, "expiresAt": datetime.now(UTC) + timedelta(minutes=5)}
    )
    consumed = db["DemoChallenges"].delete_one(
        {"_id": challenge, "otp": code, "expiresAt": {"$gt": datetime.now(UTC)}}
    )
    if not consumed.deleted_count:
        raise HTTPException(401)
    return DemoLogin(
        token=lease.acquire(db, settings),
        heartbeatSeconds=settings.demo_heartbeat_seconds,
        name="Demo account",
        email="demo@cipher.invalid",
    )
