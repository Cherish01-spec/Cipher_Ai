from datetime import UTC, datetime
from math import ceil

from fastapi import HTTPException
from pymongo import ReturnDocument

from app.core.database import DB


def enforce_limit(db: DB, identity: str, kind: str, limit: int) -> None:
    now = datetime.now(UTC)
    counters = db["WorkspaceLimits"]
    key = f"{kind}:{identity}"
    # Atomic fixed window reset, at most one counter per identity and operation.
    row = counters.find_one_and_update(
        {"_id": key},
        [
            {"$set": {"start": {"$ifNull": ["$start", now]}}},
            {"$set": {"expired": {"$gte": [{"$subtract": [now, "$start"]}, 60000]}}},
            {
                "$set": {
                    "count": {"$cond": ["$expired", 1, {"$add": [{"$ifNull": ["$count", 0]}, 1]}]},
                    "start": {"$cond": ["$expired", now, "$start"]},
                }
            },
        ],
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    if row and row["count"] > limit:
        elapsed = (now - row["start"].replace(tzinfo=UTC)).total_seconds()
        raise HTTPException(429, headers={"Retry-After": str(max(1, ceil(60 - elapsed)))})
