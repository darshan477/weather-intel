"""Health, configuration and provenance endpoints."""

from __future__ import annotations

import sqlite3
from typing import Any

from fastapi import APIRouter, Request
from sqlalchemy import text

from ..config import get_settings
from ..db import DATABASE_URL, SessionLocal
from ..weather_codes import iso_now

router = APIRouter(tags=["meta"])
settings = get_settings()


@router.get("/health")
async def health() -> dict[str, Any]:
    database_ok = True
    database_error = None
    try:
        async with SessionLocal() as session:
            await session.execute(text("SELECT 1"))
    except Exception as exc:  # pragma: no cover - depends on deployment
        database_ok = False
        database_error = str(exc)
    return {
        "status": "ok" if database_ok else "degraded",
        "time": iso_now(),
        "environment": settings.environment,
        "database": {
            "ok": database_ok,
            "engine": "postgresql" if DATABASE_URL.startswith("postgresql") else "sqlite",
            "error": database_error,
        },
        "providers": {
            "open_meteo": {"configured": True, "role": "forecast, air quality, geocoding, map fields"},
            "openweather": {
                "configured": settings.has_openweather,
                "role": "official alerts, optional raster tiles",
            },
            "llm": {"configured": settings.has_llm, "model": settings.llm_model if settings.has_llm else None},
        },
        "cache_ttl_seconds": {
            "weather": settings.weather_cache_ttl,
            "air_quality": settings.air_cache_ttl,
            "map_field": settings.field_cache_ttl,
            "summary": settings.summary_cache_ttl,
        },
    }


@router.get("/meta/sources")
async def sources() -> dict[str, Any]:
    return {
        "sources": [
            {
                "name": "Open-Meteo",
                "url": "https://open-meteo.com/",
                "license": "CC BY 4.0",
                "used_for": "current analysis, hourly + 7-day forecast, air quality, geocoding, global map fields",
                "requires_key": False,
            },
            {
                "name": "OpenWeather One Call 3.0",
                "url": "https://openweathermap.org/api/one-call-3",
                "license": "OpenWeather terms",
                "used_for": "official severe-weather alerts and optional high-resolution raster tiles",
                "requires_key": True,
                "configured": settings.has_openweather,
            },
            {
                "name": "OpenStreetMap Nominatim",
                "url": "https://nominatim.openstreetmap.org/",
                "license": "ODbL",
                "used_for": "reverse geocoding for map clicks",
                "requires_key": False,
            },
            {
                "name": "OpenFreeMap / OpenStreetMap",
                "url": "https://openfreemap.org/",
                "license": "Open data",
                "used_for": "dark basemap tiles",
                "requires_key": False,
            },
        ],
        "definitions": {
            "observation": "Current conditions are the provider's analysis for the current hour. They are not a physical station thermometer reading.",
            "forecast": "Hourly and daily values are model forecasts. They are never presented as observations.",
            "alerts": "Alerts are only shown when an official provider returns them. No alert is ever invented.",
        },
        "time": iso_now(),
    }


@router.get("/meta/config")
async def public_config(request: Request) -> dict[str, Any]:
    return {
        "api_version": "v1",
        "features": {
            "alerts": settings.has_openweather,
            "raster_tiles": settings.has_openweather,
            "llm_summary": settings.has_llm,
        },
        "time": iso_now(),
    }
