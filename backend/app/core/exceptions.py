from datetime import UTC, datetime
from http import HTTPStatus

from fastapi import Request, Response
from fastapi.responses import JSONResponse


def error(request: Request, status: int) -> JSONResponse:
    return JSONResponse(
        {
            "timestamp": datetime.now(UTC).isoformat(timespec="milliseconds"),
            "status": status,
            "error": HTTPStatus(status).phrase,
            "path": request.url.path,
        },
        status_code=status,
    )


def text(body: str, status: int = 200) -> Response:
    return Response(body, status_code=status, headers={"Content-Type": "text/plain;charset=UTF-8"})
