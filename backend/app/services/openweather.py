"""OpenWeather One Call 3.0 alerts + optional raster tile proxy.

The API key never leaves the server. If the key is missing, or the account has
no One Call 3.0 subscription, the response says so explicitly — no fabricated
alerts are ever returned.
"""

from __future__ import annotations

import asyncio
import time
from typing import Any

from ..cache import cache
from ..config import get_settings
from ..http_client import HttpClient, UpstreamError
from ..weather_codes import iso_now

settings = get_settings()

ONE_CALL_URL = "https://api.openweathermap.org/data/3.0/onecall"
TILE_URL = "https://tile.openweathermap.org/map/{layer}/{z}/{x}/{y}.png"

TILE_LAYERS = {
    "temperature": "temp_new",
    "precipitation": "precipitation_new",
    "clouds": "clouds_new",
    "wind": "wind_new",
}

_severity_by_tag = {
    "Extreme": "extreme",
    "Severe": "severe",
    "Moderate": "moderate",
    "Minor": "minor",
}


async def fetch_alerts(client: HttpClient, latitude: float, longitude: float) -> dict[str, Any]:
    if not settings.openweather_api_key:
        return {
            "alerts": [],
            "status": "not_configured",
            "provider": "OpenWeather One Call 3.0",
            "detail": "Set OPENWEATHER_API_KEY on the backend to enable official alerts.",
            "retrieved_at": iso_now(),
        }

    key = f"alerts:{latitude:.2f}:{longitude:.2f}"

    async def load() -> dict[str, Any]:
        try:
            data = await client.get_json(
                ONE_CALL_URL,
                params={
                    "lat": latitude,
                    "lon": longitude,
                    "appid": settings.openweather_api_key,
                    "units": "metric",
                    "exclude": "current,minutely,hourly,daily",
                },
                service="OpenWeather One Call",
                retries=1,
            )
        except UpstreamError as exc:
            status = "unavailable"
            detail = exc.message
            if exc.status_code in (401, 403):
                status = "subscription_required"
                detail = "OpenWeather key is valid but One Call 3.0 is not enabled for this account."
            elif exc.status_code == 429:
                status = "rate_limited"
            return {
                "alerts": [],
                "status": status,
                "provider": "OpenWeather One Call 3.0",
                "detail": detail,
                "retrieved_at": iso_now(),
            }

        alerts = []
        for item in data.get("alerts") or []:
            tags = item.get("tags") or []
            alerts.append(
                {
                    "id": str(item.get("id") or f"{item.get('event')}-{item.get('start')}"),
                    "event": item.get("event") or "Weather alert",
                    "sender": item.get("sender_name"),
                    "start": item.get("start"),
                    "end": item.get("end"),
                    "description": item.get("description"),
                    "tags": tags,
                    "severity": _severity_by_tag.get(tags[0], "unknown") if tags else "unknown",
                }
            )
        return {
            "alerts": alerts,
            "status": "ok" if alerts else "none",
            "provider": "OpenWeather One Call 3.0",
            "detail": None,
            "retrieved_at": iso_now(),
        }

    value, stale = await cache.get_or_set(key, 300, load)
    result = dict(value)
    result["stale"] = stale
    return result


_tile_lock = asyncio.Lock()
_last_tile_call = 0.0


async def fetch_tile(client: HttpClient, layer: str, z: int, x: int, y: int) -> tuple[bytes, str]:
    """Proxy OpenWeather raster tiles, staying inside the free-tier call rate."""
    global _last_tile_call
    if not settings.openweather_api_key or layer not in TILE_LAYERS:
        raise UpstreamError("OpenWeather Tiles", "Tile layer is not configured", 404)

    key = f"tile:{layer}:{z}:{x}:{y}"
    cached = cache.get(key)
    if cached:
        return cached[0], cached[1]

    async with _tile_lock:
        wait = 0.12 - (time.monotonic() - _last_tile_call)
        if wait > 0:
            await asyncio.sleep(wait)
        data, content_type = await client.get_bytes(
            TILE_URL.format(layer=TILE_LAYERS[layer], z=z, x=x, y=y),
            params={"appid": settings.openweather_api_key},
            service="OpenWeather Tiles",
        )
        _last_tile_call = time.monotonic()
        cache.set(key, (data, content_type), 900)
        return data, content_type
