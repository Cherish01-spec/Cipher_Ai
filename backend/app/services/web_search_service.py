import logging

import httpx

from app.core.config import Settings


def search(
    client: httpx.Client,
    settings: Settings,
    query: str,
    local_time: str,
    sources: list[str] | None = None,
) -> str:
    key = settings.tavily_api_key.get_secret_value()
    if not key or "your_tavily" in key:
        return ""
    try:
        response = client.post(
            "https://api.tavily.com/search",
            json={
                "api_key": key,
                "query": f"{query} (Current Date Context: {local_time})",
                "search_depth": "advanced",
                "include_answer": False,
            },
        )
        if response.status_code == 200:
            results = response.json().get("results", [])
            if sources is not None:
                for item in results:
                    url = item.get("url")
                    if (
                        isinstance(url, str)
                        and url.startswith(("https://", "http://"))
                        and url not in sources
                    ):
                        sources.append(url)
            return "".join(
                f"- {item.get('url', '') + ' ' if item.get('url') else ''}{item.get('content', '')}\n"
                for item in results
            )
    except (httpx.HTTPError, ValueError, TypeError, AttributeError):
        logging.getLogger(__name__).warning("Search unavailable")
    return ""
