"""Reverse geocoding for map clicks, with polite rate limiting.

Nominatim (OpenStreetMap) is free and keyless; their usage policy asks for an
identifying User-Agent and at most one request per second. We cache aggressively
and serialise calls. If it fails, the caller still gets coordinates back.
"""

from __future__ import annotations

import asyncio
import time
from typing import Any

from ..cache import cache
from ..http_client import HttpClient, UpstreamError

NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse"

_lock = asyncio.Lock()
_last_call = 0.0


async def reverse(client: HttpClient, latitude: float, longitude: float) -> dict[str, Any]:
    key = f"reverse:{latitude:.2f}:{longitude:.2f}"

    async def load() -> dict[str, Any]:
        global _last_call
        async with _lock:
            wait = 1.1 - (time.monotonic() - _last_call)
            if wait > 0:
                await asyncio.sleep(wait)
            data = await client.get_json(
                NOMINATIM_URL,
                params={
                    "lat": f"{latitude:.5f}",
                    "lon": f"{longitude:.5f}",
                    "format": "jsonv2",
                    "zoom": 10,
                    "addressdetails": 1,
                    "accept-language": "en",
                },
                service="OpenStreetMap Nominatim",
                retries=1,
            )
            _last_call = time.monotonic()

        address = data.get("address") or {}
        name = (
            address.get("city")
            or address.get("town")
            or address.get("village")
            or address.get("municipality")
            or address.get("county")
            or data.get("name")
            or "Selected point"
        )
        return {
            "name": name,
            "country": address.get("country"),
            "country_code": (address.get("country_code") or "").upper() or None,
            "admin1": address.get("state") or address.get("region"),
            "latitude": latitude,
            "longitude": longitude,
            "kind": "point",
            "source": "OpenStreetMap Nominatim",
        }

    try:
        value, _ = await cache.get_or_set(key, 604_800, load)
        return value
    except UpstreamError:
        return {
            "name": "Selected point",
            "country": None,
            "country_code": None,
            "admin1": None,
            "latitude": latitude,
            "longitude": longitude,
            "kind": "point",
            "source": "coordinates",
        }
