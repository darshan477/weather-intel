"""Location search + reverse geocoding."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Query

from ..deps import get_http
from ..http_client import HttpClient
from ..services import geo, open_meteo

router = APIRouter(tags=["locations"])


@router.get("/search")
async def search(
    q: str = Query(..., min_length=2, max_length=120),
    limit: int = Query(default=8, ge=1, le=20),
    language: str = Query(default="en", max_length=8),
    http: HttpClient = Depends(get_http),
) -> dict[str, Any]:
    results = await open_meteo.geocode(http, q, limit=limit, language=language)
    return {
        "query": q,
        "count": len(results),
        "results": results,
        "source": "Open-Meteo Geocoding (GeoNames)",
    }


@router.get("/reverse")
async def reverse(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    http: HttpClient = Depends(get_http),
) -> dict[str, Any]:
    return await geo.reverse(http, lat, lon)
