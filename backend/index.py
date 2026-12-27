"""Vercel ASGI entry point. Local development still uses python -m app.main."""

from app.main import create_app

app = create_app()
