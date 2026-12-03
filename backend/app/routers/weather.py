"""Weather composition endpoints."""

from __future__ import annotations

import asyncio
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query

from ..config import get_settings
from ..deps import get_http
from ..http_client import HttpClient, UpstreamError
from ..services import open_meteo, openweather
from ..services.summary import build_facts, generate_summary
from ..weather_codes import iso_now

router = APIRouter(prefix="/weather", tags=["weather"])
settings = get_settings()


def _sources(weather: dict[str, Any], air: dict[str, Any] | None, alerts: dict[str, Any] | None) -> list[dict[str, Any]]:
    sources: list[dict[str, Any]] = [
        {
            "name": "Open-Meteo",
            "kind": "forecast",
            "url": "https://open-meteo.com/",
            "retrieved_at": weather.get("retrieved_at"),
            "detail": "ECMWF/GFS/ICON best-match blend — current analysis, hourly and 7-day forecast",
        }
    ]
    if air:
        sources.append(
            {
                "name": "Open-Meteo Air Quality (CAMS)",
                "kind": "air-quality",
                "url": "https://open-meteo.com/en/docs/air-quality-api",
                "retrieved_at": weather.get("retrieved_at"),
                "detail": "European and US AQI, PM2.5, PM10, ozone, NO₂, SO₂, CO",
            }
        )
    if alerts is not None:
        sources.append(
            {
                "name": alerts.get("provider") or "OpenWeather One Call 3.0",
                "kind": "alert",
                "url": "https://openweathermap.org/api/one-call-3",
                "retrieved_at": alerts.get("retrieved_at"),
                "detail": alerts.get("detail") or f"Official alert status: {alerts.get('status')}",
            }
        )
    return sources


async def compose_weather(
    http: HttpClient,
    latitude: float,
    longitude: float,
    *,
    name: str | None = None,
    country: str | None = None,
    country_code: str | None = None,
    admin1: str | None = None,
    timezone: str = "auto",
    include_ai: bool = True,
    refresh: bool = False,
) -> dict[str, Any]:
    weather, air, alerts = await asyncio.gather(
        open_meteo.fetch_weather(http, latitude, longitude, timezone),
        open_meteo.fetch_air_quality(http, latitude, longitude, timezone),
        openweather.fetch_alerts(http, latitude, longitude),
        return_exceptions=True,
    )

    if isinstance(weather, Exception):
        if isinstance(weather, UpstreamError):
            raise HTTPException(
                status_code=502,
                detail={"code": "upstream_unavailable", "message": weather.message, "service": weather.service},
            )
        raise weather

    air_value = None if isinstance(air, Exception) else air
    alerts_value = (
        {
            "alerts": [],
            "status": "unavailable",
            "provider": "OpenWeather One Call 3.0",
            "detail": "Alert provider could not be reached.",
            "retrieved_at": iso_now(),
        }
        if isinstance(alerts, Exception)
        else alerts
    )

    current = weather.get("current") or {}
    location = dict(weather.get("location") or {})
    location.update(
        {
            "name": name or f"{latitude:.3f}, {longitude:.3f}",
            "country": country,
            "country_code": country_code,
            "admin1": admin1,
        }
    )

    summary_payload = None
    if include_ai:
        facts = build_facts({**weather, "location_name": location["name"], "location_country": country}, air_value, alerts_value)
        cache_key = (
            f"summary:{latitude:.2f}:{longitude:.2f}:{str(current.get('time'))[:13]}:"
            f"{current.get('weather_code')}:{location['name']}"
        )
        summary_payload = await generate_summary(facts, cache_key, force=refresh)

    return {
        "location": location,
        "current": current,
        "hourly": weather.get("hourly") or [],
        "daily": weather.get("daily") or [],
        "air_quality": air_value,
        "alerts": alerts_value,
        "summary": summary_payload,
        "units": weather.get("units"),
        "observation_time": weather.get("observation_time"),
        "forecast_start": (weather.get("hourly") or [{}])[0].get("time"),
        "retrieved_at": weather.get("retrieved_at"),
        "sources": _sources(weather, air_value, alerts_value),
        "cache": {
            "weather_stale": weather.get("stale", False),
            "air_stale": bool(air_value.get("stale")) if air_value else None,
            "alerts_stale": bool(alerts_value.get("stale")) if alerts_value else None,
        },
        "data_policy": {
            "current": "Model analysis for the current hour (not a station thermometer reading)",
            "forecast": "Hourly and daily values are forecasts, not observations",
            "alerts": "Official alerts supplied by OpenWeather where available",
        },
    }


@router.get("")
async def get_weather(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    name: str | None = Query(default=None, max_length=160),
    country: str | None = Query(default=None, max_length=120),
    country_code: str | None = Query(default=None, max_length=8),
    admin1: str | None = Query(default=None, max_length=160),
    timezone: str = Query(default="auto", max_length=80),
    include_ai: bool = Query(default=True),
    refresh: bool = Query(default=False),
    http: HttpClient = Depends(get_http),
) -> dict[str, Any]:
    if refresh:
        from ..cache import cache

        cache.delete(f"weather:{lat:.3f}:{lon:.3f}:{timezone}")
        cache.delete(f"air:{lat:.3f}:{lon:.3f}")

    return await compose_weather(
        http,
        lat,
        lon,
        name=name,
        country=country,
        country_code=country_code,
        admin1=admin1,
        timezone=timezone,
        include_ai=include_ai,
        refresh=refresh,
    )


@router.get("/brief")
async def get_brief(
    points: str = Query(..., description="Semicolon-separated lat,lon pairs (max 8)"),
    http: HttpClient = Depends(get_http),
) -> dict[str, Any]:
    parsed: list[tuple[float, float]] = []
    for chunk in points.split(";")[:8]:
        try:
            lat_text, lon_text = chunk.split(",")
            lat, lon = float(lat_text), float(lon_text)
        except ValueError:
            raise HTTPException(status_code=422, detail="points must be 'lat,lon;lat,lon'")
        if not (-90 <= lat <= 90 and -180 <= lon <= 180):
            raise HTTPException(status_code=422, detail="point out of range")
        parsed.append((lat, lon))
    if not parsed:
        raise HTTPException(status_code=422, detail="no points supplied")
    items = await open_meteo.fetch_brief(http, parsed)
    return {"points": items, "retrieved_at": iso_now(), "source": "Open-Meteo"}
