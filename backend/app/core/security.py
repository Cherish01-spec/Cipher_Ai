import time

import jwt

from app.core.config import Settings


def now_ms() -> int:
    return time.time_ns() // 1_000_000


def issue_token(email: str, settings: Settings) -> str:
    now = now_ms()
    claims = {"sub": email, "iat": now // 1000, "exp": (now + settings.jwt_expiration_ms) // 1000}
    return jwt.encode(claims, settings.jwt_secret.get_secret_value(), algorithm="HS256")


def principal(header: str, settings: Settings) -> str | None:
    if not header.startswith("Bearer "):
        return None
    try:
        data = jwt.decode(
            header[7:],
            settings.jwt_secret.get_secret_value(),
            algorithms=["HS256"],
            options={"require": ["sub", "exp"]},
        )
        if settings.demo_only or data.get("demo", False) is not False:
            return None
        return data["sub"] if isinstance(data["sub"], str) else None
    except jwt.InvalidTokenError:
        return None
