from typing import Annotated

from fastapi import Depends, Request

from app.services.auth_service import AuthService
from app.services.chat_service import ChatService


def auth_service(request: Request) -> AuthService:
    return request.app.state.auth


def chat_service(request: Request) -> ChatService:
    return request.app.state.chat


def identity(request: Request) -> str:
    return request.state.email


Auth = Annotated[AuthService, Depends(auth_service)]
Chat = Annotated[ChatService, Depends(chat_service)]
Email = Annotated[str, Depends(identity)]
