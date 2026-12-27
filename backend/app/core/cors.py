"""Handle API preflight before identity checks, including disallowed origins."""

from collections.abc import Awaitable, Callable

from fastapi import Request, Response

from app.core.config import Settings

METHODS = ("GET", "POST", "PUT", "DELETE", "OPTIONS")


async def dispatch(
    request: Request, call_next: Callable[[Request], Awaitable[Response]], settings: Settings
) -> Response:
    headers = request.headers
    origin = headers.get("origin")
    cross = origin and origin != str(request.base_url).rstrip("/")
    requested = (
        headers.get("access-control-request-method") if request.method == "OPTIONS" else None
    )
    if cross and (
        origin not in settings.cors_allowed_origins or (requested or request.method) not in METHODS
    ):
        return Response("Invalid CORS request", 403)
    if cross and requested:
        response = Response(headers={"Access-Control-Allow-Methods": ",".join(METHODS)})
        if allowed := headers.get("access-control-request-headers"):
            response.headers["Access-Control-Allow-Headers"] = ", ".join(
                k.strip() for k in allowed.split(",")
            )
    else:
        response = await call_next(request)
    response.headers.add_vary_header(
        "Origin, Access-Control-Request-Method, Access-Control-Request-Headers"
    )
    if cross and origin:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
    return response
