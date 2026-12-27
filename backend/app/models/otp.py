from pydantic import BaseModel


class OtpRecord(BaseModel):
    email: str
    otp: str
    expiryTime: int
