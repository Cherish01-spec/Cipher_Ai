from pydantic import BaseModel

from app.schemas.common import RequestBody


class AuthRequest(RequestBody):
    email: str | None = None
    name: str | None = None
    otp: str | None = None
    query: str | None = None


class UserLookupDto(BaseModel):
    name: str
    maskedEmail: str
    realEmail: str


class Login(BaseModel):
    token: str
    name: str
    email: str
