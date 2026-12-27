from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from typing import Any

import httpx
import uvicorn
from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError
from pydantic_settings import SettingsError
from pymongo import MongoClient
from starlette.exceptions import HTTPException

from app.api.protocol import handle
from app.api.routes import auth, chat
from app.core.config import ON_VERCEL, Settings
from app.core.cors import dispatch
from app.core.database import select_database
from app.core.exceptions import error
from app.core.logging import configure
from app.services.auth_service import AuthService
from app.services.chat_service import ChatService


def create_app(
    settings: Settings | None = None, *, transport: httpx.BaseTransport | None = None
) -> FastAPI:
    config = settings or Settings()
    configure(config.log_level)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        with (
            MongoClient[dict[str, Any]](config.mongodb_uri.get_secret_value()) as mongo,
            httpx.Client(
                timeout=httpx.Timeout(90, connect=15), trust_env=False, transport=transport
            ) as client,
        ):
            db = select_database(mongo, config)
            app.state.auth = AuthService(db, config)
            app.state.chat = ChatService(db, client, config)
            yield

    app = FastAPI(title="Cipher AI", lifespan=lifespan, openapi_url=None, redirect_slashes=False)
    app.include_router(auth.router)
    app.include_router(chat.router)
    app.include_router(chat.public)

    @app.exception_handler(RequestValidationError)
    async def invalid(request: Request, exc: RequestValidationError) -> Response:
        return error(request, 400)

    @app.exception_handler(HTTPException)
    async def http_error(request: Request, exc: HTTPException) -> Response:
        response = error(request, exc.status_code)
        if exc.headers and "Retry-After" in exc.headers:
            response.headers["Retry-After"] = exc.headers["Retry-After"]
            response.headers["Access-Control-Expose-Headers"] = "Retry-After"
        return response

    @app.middleware("http")
    async def middleware(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        response = await dispatch(request, lambda req: handle(req, call_next, config), config)
        # Vercel limits buffered responses. Preserve the JSON wire format for
        # image-heavy chats while sending the serialized body in smaller chunks.
        if (
            ON_VERCEL
            and hasattr(response, "body_iterator")
            and int(response.headers.get("content-length", 0)) > 4_000_000
        ):
            del response.headers["content-length"]
            original = response.body_iterator

            async def chunks() -> AsyncIterator[bytes]:
                async for part in original:
                    for offset in range(0, len(part), 65536):
                        yield part[offset : offset + 65536]

            response.body_iterator = chunks()
        response.headers.update(
            {
                "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
                "Pragma": "no-cache",
                "Expires": "0",
                "X-Content-Type-Options": "nosniff",
                "X-Frame-Options": "DENY",
                "X-XSS-Protection": "0",
            }
        )
        return response

    return app


if __name__ == "__main__":
    try:
        settings = Settings()
    except ValidationError as exc:
        names = {
            str(item["loc"][0]).upper() for item in exc.errors(include_input=False) if item["loc"]
        }
        raise SystemExit(
            f"Check {', '.join(sorted(names)) or 'SMTP transport and login settings'} in the backend configuration. "
            "See backend/.env.example for requirements."
        ) from None
    except SettingsError:
        raise SystemExit(
            "Invalid settings format. Check backend configuration against backend/.env.example."
        ) from None
    uvicorn.run(
        create_app(settings),
        host=settings.host,
        port=settings.port,
        log_level=settings.log_level.lower(),
        access_log=False,
    )
