import json
import logging
from collections.abc import Callable, Iterator
from typing import Any

import httpx

from app.core.config import Settings
from app.models.message import Message

FALLBACK = "Error: Unable to process the request at this time."
logger = logging.getLogger(__name__)


def generate(
    client: httpx.Client,
    settings: Settings,
    system: str,
    history: list[Message],
    image: str | None,
    model: str | None = None,
) -> str:
    payload = build_payload(
        model or (settings.groq_vision_model if image else settings.groq_api_model),
        system,
        history,
        image,
    )
    try:
        for key in settings.groq_keys:
            if "your_groq_key" in key:
                continue
            response = client.post(
                settings.groq_api_url, headers={"Authorization": f"Bearer {key}"}, json=payload
            )
            if response.status_code == 200:
                data = response.json()
                logger.info("Inference tokens: %s", data.get("usage", {}).get("total_tokens"))
                content = data["choices"][0]["message"]["content"]
                return content if isinstance(content, str) else FALLBACK
            logger.warning("Inference returned status %s", response.status_code)
    except (httpx.HTTPError, ValueError, IndexError, KeyError, TypeError, AttributeError):
        logger.error("Inference request failed")
    return FALLBACK


def build_payload(
    model: str, system: str, history: list[Message], image: str | None
) -> dict[str, Any]:
    messages: list[dict[str, Any]] = [{"role": "system", "content": system}]
    messages.extend({"role": msg.role, "content": msg.content} for msg in history)
    if image:
        messages[-1]["content"] = [
            {"type": "text", "text": history[-1].content},
            {"type": "image_url", "image_url": {"url": image}},
        ]
    return {
        "model": model,
        "messages": messages,
    }


def stream_completion(
    client: httpx.Client,
    settings: Settings,
    payload: dict[str, Any],
    before_attempt: Callable[[], None] | None = None,
) -> Iterator[str]:
    for key in settings.groq_keys:
        if "your_groq_key" in key:
            continue
        if before_attempt:
            before_attempt()
        started = False
        try:
            with client.stream(
                "POST",
                settings.groq_api_url,
                headers={"Authorization": f"Bearer {key}"},
                json={**payload, "stream": True},
            ) as response:
                if response.status_code != 200:
                    if response.status_code in (400, 413, 422):
                        raise ValueError("Unsupported request")
                    continue
                for line in response.iter_lines():
                    if not line.startswith("data:"):
                        continue
                    data = line[5:].strip()
                    if data == "[DONE]" and started:
                        return
                    choices = json.loads(data).get("choices")
                    if not choices:
                        continue
                    text = choices[0].get("delta", {}).get("content")
                    if isinstance(text, str) and text:
                        started = True
                        yield text
                if started:
                    break
        except httpx.HTTPError:
            if started:
                break
    raise RuntimeError("Provider unavailable")
