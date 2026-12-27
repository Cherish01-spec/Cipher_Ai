from typing import Any

from pymongo import MongoClient
from pymongo.database import Database

from app.core.config import Settings

DB = Database[dict[str, Any]]


def select_database(client: MongoClient[dict[str, Any]], settings: Settings) -> DB:
    if settings.mongodb_database:
        return client[settings.mongodb_database]
    return client.get_default_database()
