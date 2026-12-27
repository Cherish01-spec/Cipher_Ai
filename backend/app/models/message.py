from pydantic import BaseModel, Field


class Message(BaseModel):
    role: str
    content: str | None
    timestamp: int
    image: str | None = None
    filename: str | None = None
    feedback: str | None = None
    sources: list[str] | None = None
    searchUnavailable: bool = False
    author: str | None = Field(None, exclude=True)
    mine: bool = False
    avatar: str | None = None
