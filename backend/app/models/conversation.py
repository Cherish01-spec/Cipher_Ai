from pydantic import BaseModel, Field

from app.models.message import Message


class Conversation(BaseModel):
    id: str
    userEmail: str
    title: str | None
    messages: list[Message] = Field(default_factory=list)
    updatedAt: int
    pinned: bool = False
    archived: bool = False
    parentId: str | None = None
    modelId: str | None = None
    persona: str = "standard"
    effort: str = "medium"
    web: bool = False
    revision: int = 0
    version: int = 0
    incoming: str | None = None
