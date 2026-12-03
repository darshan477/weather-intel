"""Global weather map data + optional OpenWeather raster tiles."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response

from ..config import get_settings
from ..deps import get_http
from ..http_client import HttpClient, UpstreamError
from ..services import open_meteo, openweather

router = APIRouter(prefix="/map", tags=["map"])
settings = get_settings()


@router.get("/overlays")
async def overlays() -> dict[str, Any]:
    return {
        "vector_fields": [
            {
                "id": key,
                "label": value["label"],
                "unit": value["unit"],
                "source": "Open-Meteo",
                "resolution_degrees": open_meteo.LAT_STEP,
                "kind": "forecast",
            }
            for key, value in open_meteo.FIELD_LAYERS.items()
        ],
        "raster_tiles": {
            "available": settings.has_openweather,
            "provider": "OpenWeather",
            "layers": list(openweather.TILE_LAYERS.keys()) if settings.has_openweather else [],
            "note": None
            if settings.has_openweather
            else "Set OPENWEATHER_API_KEY to enable high-resolution raster tiles.",
        },
    }


@router.get("/field")
async def field(
    layer: str = Query(default="temperature"),
    http: HttpClient = Depends(get_http),
) -> dict[str, Any]:
    if layer not in open_meteo.FIELD_LAYERS:
        raise HTTPException(
            status_code=422,
            detail=f"layer must be one of {', '.join(open_meteo.FIELD_LAYERS)}",
        )
    return await open_meteo.fetch_field(http, layer)


@router.get("/tiles/{layer}/{z}/{x}/{y}.png")
async def tile(
    layer: str,
    z: int,
    x: int,
    y: int,
    http: HttpClient = Depends(get_http),
) -> Response:
    if not settings.has_openweather:
        raise HTTPException(status_code=404, detail="Raster tiles are not configured")
    if layer not in openweather.TILE_LAYERS or not (0 <= z <= 12) or x < 0 or y < 0:
        raise HTTPException(status_code=422, detail="invalid tile request")
    try:
        data, content_type = await openweather.fetch_tile(http, layer, z, x, y)
    except UpstreamError as exc:
        raise HTTPException(status_code=502, detail=exc.message)
    return Response(
        content=data,
        media_type=content_type,
        headers={"Cache-Control": "public, max-age=600"},
    )
