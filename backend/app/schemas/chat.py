from typing import Literal

from pydantic import Field

from app.schemas.common import RequestBody


class ChatRequest(RequestBody):
    requestId: str | None = Field(None, pattern=r"^[a-f0-9-]{32,36}$")
    modelId: str | None = None
    effort: Literal["low", "medium", "high"] | None = None
    revision: int | None = Field(None, ge=0)
    branchAt: int | None = Field(None, ge=0)
    persona: Literal["standard", "creative", "coder"] = "standard"
    filename: str | None = Field(None, max_length=255)
    instructions: str = Field("", max_length=1500)
    stream: bool = False
    conversationId: str | None = None
    message: str | None = None
    mode: str | None = None
    localTime: str | None = None
    timeZone: str | None = None
    attachedImageBase64: str | None = None


class RenameRequest(RequestBody):
    newTitle: str | None = Field(None, max_length=256)


class Organization(RequestBody):
    pinned: bool | None = None
    archived: bool | None = None


class Rating(RequestBody):
    index: int = Field(ge=0)
    value: Literal["up", "down"] | None


class ShareKey(RequestBody):
    token: str = Field(pattern=r"^[A-Za-z0-9_-]{43}$")
