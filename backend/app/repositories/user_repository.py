import re

from app.core.database import DB
from app.models.user import User


class UserRepository:
    def __init__(self, db: DB):
        self.users = db["Users"]

    def register(self, user: User) -> None:
        fields = user.model_dump(exclude={"email"})
        fields["_class"] = "com.chatbot.model.User"
        self.users.update_one({"_id": user.email}, {"$setOnInsert": fields}, upsert=True)

    def name(self, email: str) -> str:
        user = self.users.find_one({"_id": email})
        return user["name"] if user else "User"

    def search(self, query: str) -> list[User]:
        match = {"$regex": re.escape(query), "$options": "i"}
        # _id holds the email in existing documents.
        rows = self.users.find({"$or": [{"name": match}, {"_id": match}]})
        return [
            User(email=row["_id"], name=row["name"], joinedAt=row.get("joinedAt", 0))
            for row in rows
        ]
