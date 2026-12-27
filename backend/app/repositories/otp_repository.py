from bson.int64 import Int64

from app.core.database import DB
from app.models.otp import OtpRecord


class OtpRepository:
    def __init__(self, db: DB):
        self.codes = db["OtpRecords"]

    def save(self, record: OtpRecord) -> None:
        self.codes.update_one(
            {"_id": record.email},
            {
                "$set": {
                    "otp": record.otp,
                    "expiryTime": Int64(record.expiryTime),
                    "_class": "com.chatbot.model.OtpRecord",
                }
            },
            upsert=True,
        )

    def consume(self, email: str, otp: str | None, now: int) -> bool:
        if otp is None:
            return False
        # A single conditional delete prevents simultaneous reuse.
        return (
            self.codes.delete_one(
                {"_id": email, "otp": otp, "expiryTime": {"$gt": now}}
            ).deleted_count
            == 1
        )
