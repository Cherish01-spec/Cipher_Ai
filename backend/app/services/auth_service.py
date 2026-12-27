import logging
import secrets

from app.core.config import Settings
from app.core.database import DB
from app.core.security import issue_token, now_ms
from app.models.otp import OtpRecord
from app.models.user import User
from app.repositories.otp_repository import OtpRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import AuthRequest, Login, UserLookupDto
from app.services.email_service import send_otp


class AuthService:
    def __init__(self, db: DB, settings: Settings):
        self.db = db
        self.users = UserRepository(db)
        self.codes = OtpRepository(db)
        self.settings = settings

    def request_otp(self, body: AuthRequest) -> bool:
        if body.email is None:
            return False
        try:
            email = body.email.lower()
            otp = f"{secrets.randbelow(999999):06d}"
            self.codes.save(OtpRecord(email=email, otp=otp, expiryTime=now_ms() + 300000))
            send_otp(self.settings, body.email, otp)
            if body.name:
                self.users.register(User(email=email, name=body.name, joinedAt=now_ms()))
            return True
        except Exception:
            logging.getLogger(__name__).error("OTP request failed")
            return False

    def verify(self, body: AuthRequest) -> Login | None:
        if body.email is None:
            raise ValueError("Missing email")
        email = body.email.lower()
        if not self.codes.consume(email, body.otp, now_ms()):
            return None
        return Login(
            token=issue_token(email, self.settings), email=email, name=self.users.name(email)
        )

    def lookup(self, body: AuthRequest) -> list[UserLookupDto]:
        if body.query is None:
            raise ValueError("Missing query")
        result = []
        for user in self.users.search(body.query):
            email = user.email
            masked = email[:2] + "****" + email[email.index("@") :]
            result.append(UserLookupDto(name=user.name, maskedEmail=masked, realEmail=email))
        return result
