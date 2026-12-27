from hashlib import sha256

from fastapi import APIRouter, HTTPException, Request, Response

from app.api.dependencies import Auth
from app.api.limits import enforce_limit
from app.core.exceptions import text
from app.schemas.auth import AuthRequest, Login, UserLookupDto
from app.services import lease
from app.services.demo import DemoLogin, login

router = APIRouter(prefix="/api/auth")


def require_mode(service: Auth, *, demo: bool) -> None:
    if service.settings.demo_only != demo:
        raise HTTPException(status_code=403)


def limit_codes(request: Request, service: Auth, email: str | None = None) -> None:
    host = request.client.host if request.client else "unknown"
    enforce_limit(service.db, sha256(host.encode()).hexdigest(), "otp-client", 5)
    if email:
        key = sha256(email.strip().lower().encode()).hexdigest()
        enforce_limit(service.db, key, "otp-email", 3)


@router.get("/mode")
def mode(service: Auth) -> dict[str, dict[str, bool] | None]:
    return {"demo": {"shared": True} if service.settings.demo_only else None}


@router.post("/demo/login")
def demo_login(request: Request, service: Auth) -> DemoLogin:
    require_mode(service, demo=True)
    host = request.client.host if request.client else "unknown"
    enforce_limit(service.db, sha256(host.encode()).hexdigest(), "demo-login", 20)
    return login(service.db, service.settings)


@router.post("/request-otp")
def request_otp(request: Request, body: AuthRequest, service: Auth) -> Response:
    require_mode(service, demo=False)
    if body.email:
        limit_codes(request, service, body.email)
    return text("OTP Sent") if service.request_otp(body) else text("Failed to send OTP", 400)


@router.post("/verify-otp", response_model=Login)
def verify_otp(body: AuthRequest, service: Auth) -> Login | Response:
    require_mode(service, demo=False)
    return service.verify(body) or Response(status_code=401)


@router.post("/lookup")
def lookup(body: AuthRequest, service: Auth) -> list[UserLookupDto]:
    require_mode(service, demo=False)
    return service.lookup(body)


@router.post("/logout")
def logout(request: Request, service: Auth) -> Response:
    if service.settings.demo_only:
        owner = lease.identity(request.headers.get("authorization", ""))
        lease.leases(service.db).delete_one({"_id": owner})
    return text("Logged out")
