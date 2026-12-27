from typing import Any

from app.core.config import Settings


def registry(settings: Settings) -> list[dict[str, Any]]:
    text, vision = settings.groq_api_model, settings.groq_vision_model
    enabled = any("your_groq_key" not in k for k in settings.groq_keys)

    def entry(key: str, name: str, model: str, description: str, images: bool) -> dict[str, Any]:
        return dict(
            id=key,
            name=name,
            description=description,
            images=images,
            available=enabled and (bool(text and vision) if key == "auto" else bool(model)),
            context=131072 if model in {"openai/gpt-oss-120b", "qwen/qwen3.8-27b"} else None,
        )

    visual = entry("vision", "Edith", vision, "Image analysis and text", True)
    if text == vision:
        return [visual]
    return [
        entry("auto", "Veronica", text + " / " + vision, "Automatic - routes by attachment", True),
        entry("text", "Friday", text, "Reasoning and problem solving", False),
        visual,
    ]


def resolve(settings: Settings, key: str | None, image: bool) -> str:
    if key not in (None, "auto") and key not in {item["id"] for item in registry(settings)}:
        raise ValueError("Unknown model")
    if key and not any(item["available"] for item in registry(settings) if item["id"] == key):
        raise ValueError("Selected model is unavailable.")
    if key == "text" and image:
        raise ValueError("Select Edith or Veronica for images.")
    return settings.groq_vision_model if image or key == "vision" else settings.groq_api_model
