"""Short-lived weather by coarse grid cell. No user identifiers or location history."""

from threading import Lock
from time import time

import httpx
from fastapi import HTTPException
from pydantic import BaseModel, Field


class Cell(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class Conditions(BaseModel):
    sky: str
    day: bool
    sunrise: list[int | None]
    sunset: list[int | None]
    observed: int
    snowfall: float


def condition(code: int) -> str:
    if code in (0, 1):
        return "clear"
    if code in (2, 3):
        return "cloudy"
    if code in (45, 48):
        return "fog"
    if code in (71, 73, 75, 77, 85, 86):
        return "snow"
    if code in (95, 96, 99):
        return "storm"
    if code in (65, 67, 82):
        return "heavy"
    if code in (51, 53, 55, 56, 57, 61, 63, 66, 80, 81):
        return "rain"
    raise ValueError("Unknown weather code")


_cache: dict[tuple[float, float], Conditions] = {}
_locks = [Lock() for _ in range(32)]
_guard = Lock()


def forecast(cell: Cell, key: str) -> Conditions:
    pos = (round(cell.latitude, 1), round(cell.longitude, 1))
    with _locks[hash(pos) % len(_locks)]:
        last = _cache.get(pos)
        if last and time() - last.observed < 1800:
            return last
        params: dict[str, str | float] = {
            "latitude": pos[0],
            "longitude": pos[1],
            "current": "weather_code,is_day,snowfall",
            "daily": "sunrise,sunset",
            "timezone": "auto",
            "timeformat": "unixtime",
            "forecast_days": 2,
        }
        host = "api"
        if key:
            params["apikey"] = key
            host = "customer-api"
        try:
            response = httpx.get(
                f"https://{host}.open-meteo.com/v1/forecast", params=params, timeout=6
            )
            response.raise_for_status()
            data = response.json()
            current = data["current"]
            result = Conditions(
                sky=condition(current["weather_code"]),
                day=current["is_day"],
                observed=current["time"],
                sunrise=data["daily"]["sunrise"],
                sunset=data["daily"]["sunset"],
                snowfall=current["snowfall"] or 0,
            )
            if not -900 <= time() - result.observed < 3600:
                raise ValueError("Stale conditions")
        except (httpx.HTTPError, ValueError, KeyError, TypeError):
            if last and time() - last.observed < 3600:
                return last
            raise HTTPException(503, "Weather temporarily unavailable") from None
        with _guard:
            for k in list(_cache):
                if time() - _cache[k].observed >= 3600:
                    del _cache[k]
            if len(_cache) >= 512:
                del _cache[next(iter(_cache))]
            _cache[pos] = result
        return result
