"""Match the browser's existing HTTP contract before FastAPI parses a request."""

import logging
from collections.abc import Awaitable, Callable

from fastapi import HTTPException, Request, Response
from fastapi.routing import APIRoute
from pymongo.errors import PyMongoError
from starlette.concurrency import run_in_threadpool

from app.api.limits import enforce_limit
from app.api.routes import auth, chat
from app.core.config import Settings
from app.core.exceptions import error
from app.core.security import principal
from app.services import lease

ROUTES = [
    r
    for router in (auth.router, chat.router, chat.public)
    for r in router.routes
    if isinstance(r, APIRoute)
]


async def handle(
    request: Request, call_next: Callable[[Request], Awaitable[Response]], settings: Settings
) -> Response:
    path = request.url.path
    if path == "/api/chat" or path.startswith("/api/chat/"):
        header = request.headers.get("authorization", "")
        if settings.demo_only:
            try:
                request.state.email = lease.identity(header)
                await run_in_threadpool(lease.check, request.app.state.auth.db, request.state.email)
                if request.method in ("DELETE", "PUT"):
                    await run_in_threadpool(
                        enforce_limit,
                        request.app.state.auth.db,
                        request.state.email,
                        "mutations",
                        60,
                    )
            except HTTPException as exc:
                return error(request, exc.status_code)
            except PyMongoError:
                return error(request, 503)
        else:
            request.state.email = principal(header, settings)
            if request.state.email and request.state.email.startswith("demo:"):
                return error(request, 403)
        if request.state.email is None:
            return error(request, 403)
    if settings.demo_only and request.method in ("POST", "PUT"):
        maximum = 6 * 1024 * 1024 if path == "/api/chat/send" else 16384
        length = request.headers.get("content-length", "0")
        if not length.isdecimal() or len(length) > 10 or int(length) > maximum:
            return error(request, 413)
        chunks = []
        total = 0
        async for chunk in request.stream():
            total += len(chunk)
            if total > maximum:
                return error(request, 413)
            chunks.append(chunk)
        request._body = b"".join(chunks)
    matches = [r for r in ROUTES if r.path_regex.fullmatch(path)]
    methods = {method for r in matches for method in (r.methods or ())}
    original_method = request.method
    if "GET" in methods:
        methods.add("HEAD")
        if request.method == "HEAD":
            # Route through GET. The ASGI server suppresses the response body.
            request.scope["method"] = "GET"
    if request.method == "OPTIONS" and methods:
        return Response(headers={"Allow": ",".join([*sorted(methods), "OPTIONS"])})
    if any(r.body_field and request.method in (r.methods or ()) for r in matches):
        media = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
        if (
            media != "application/json"
            and not (media.startswith("application/") and media.endswith("+json"))
            and await request.body()
        ):
            return error(request, 415)
    try:
        return await call_next(request)
    except Exception as exc:
        logging.getLogger(__name__).error("Request failed: %s", type(exc).__name__)
        return error(request, 500)
    finally:
        request.scope["method"] = original_method
