"""Open-Meteo integrations: forecast, air quality, geocoding and global fields.

Open-Meteo is the primary data source because it needs no API key, is global and
CC-BY-4.0 licensed. All values returned here are real upstream values; nothing is
synthesised.
"""

from __future__ import annotations

import asyncio
import math
from typing import Any

from ..cache import cache
from ..config import get_settings
from ..http_client import HttpClient, UpstreamError
from ..weather_codes import condition, iso_now, nearest_hourly, wind_compass

settings = get_settings()

FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"
AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"

CURRENT_VARS = [
    "temperature_2m",
    "relative_humidity_2m",
    "apparent_temperature",
    "dew_point_2m",
    "is_day",
    "precipitation",
    "rain",
    "showers",
    "snowfall",
    "weather_code",
    "cloud_cover",
    "pressure_msl",
    "surface_pressure",
    "wind_speed_10m",
    "wind_direction_10m",
    "wind_gusts_10m",
]

HOURLY_VARS = [
    "temperature_2m",
    "relative_humidity_2m",
    "apparent_temperature",
    "dew_point_2m",
    "precipitation_probability",
    "precipitation",
    "weather_code",
    "cloud_cover",
    "visibility",
    "wind_speed_10m",
    "wind_direction_10m",
    "wind_gusts_10m",
    "uv_index",
    "is_day",
]

DAILY_VARS = [
    "weather_code",
    "temperature_2m_max",
    "temperature_2m_min",
    "apparent_temperature_max",
    "apparent_temperature_min",
    "sunrise",
    "sunset",
    "daylight_duration",
    "uv_index_max",
    "precipitation_sum",
    "rain_sum",
    "snowfall_sum",
    "precipitation_hours",
    "precipitation_probability_max",
    "wind_speed_10m_max",
    "wind_gusts_10m_max",
    "wind_direction_10m_dominant",
]

UNITS = {
    "temperature": "°C",
    "wind_speed": "km/h",
    "precipitation": "mm",
    "pressure": "hPa",
    "humidity": "%",
    "cloud_cover": "%",
    "visibility": "m",
    "uv_index": "",
}


async def geocode(client: HttpClient, query: str, limit: int = 8, language: str = "en") -> list[dict[str, Any]]:
    query = query.strip()
    if not query:
        return []
    key = f"geo:{language}:{limit}:{query.lower()}"

    async def load() -> list[dict[str, Any]]:
        data = await client.get_json(
            GEOCODE_URL,
            params={
                "name": query,
                "count": min(max(limit, 1), 20),
                "language": language,
                "format": "json",
            },
            service="Open-Meteo Geocoding",
        )
        results = []
        for item in data.get("results") or []:
            feature = item.get("feature_code") or ""
            is_country = feature == "PCLI" or feature.startswith("PCL")
            results.append(
                {
                    "id": f"{item.get('id')}",
                    "name": item.get("name"),
                    "country": item.get("country"),
                    "country_code": item.get("country_code"),
                    "admin1": item.get("admin1"),
                    "admin2": item.get("admin2"),
                    "latitude": item.get("latitude"),
                    "longitude": item.get("longitude"),
                    "elevation": item.get("elevation"),
                    "timezone": item.get("timezone"),
                    "population": item.get("population"),
                    "feature_code": feature,
                    "kind": "country" if is_country else "city",
                }
            )
        return results

    value, _ = await cache.get_or_set(key, settings.geo_cache_ttl, load)
    return value


def _series(hourly: dict[str, Any], key: str) -> list[Any]:
    return hourly.get(key) or []


async def fetch_weather(client: HttpClient, latitude: float, longitude: float, timezone: str = "auto") -> dict[str, Any]:
    key = f"weather:{latitude:.3f}:{longitude:.3f}:{timezone}"

    async def load() -> dict[str, Any]:
        data = await client.get_json(
            FORECAST_URL,
            params={
                "latitude": latitude,
                "longitude": longitude,
                "current": ",".join(CURRENT_VARS),
                "hourly": ",".join(HOURLY_VARS),
                "daily": ",".join(DAILY_VARS),
                "timezone": timezone,
                "forecast_days": 8,
                "temperature_unit": "celsius",
                "wind_speed_unit": "kmh",
                "precipitation_unit": "mm",
            },
            service="Open-Meteo Forecast",
        )
        return _parse_forecast(data, latitude, longitude)

    value, stale = await cache.get_or_set(key, settings.weather_cache_ttl, load)
    result = dict(value)
    result["stale"] = stale
    return result


def _parse_forecast(data: dict[str, Any], latitude: float, longitude: float) -> dict[str, Any]:
    current_raw = data.get("current") or {}
    hourly_raw = data.get("hourly") or {}
    daily_raw = data.get("daily") or {}

    current_time = current_raw.get("time") or (hourly_raw.get("time") or [None])[0]
    uv_now = current_raw.get("uv_index")
    if uv_now is None:
        uv_now = nearest_hourly(hourly_raw, current_time or "", "uv_index")

    current = {
        "time": current_time,
        "temperature": current_raw.get("temperature_2m"),
        "apparent_temperature": current_raw.get("apparent_temperature"),
        "humidity": current_raw.get("relative_humidity_2m"),
        "dew_point": current_raw.get("dew_point_2m"),
        "pressure": current_raw.get("pressure_msl"),
        "surface_pressure": current_raw.get("surface_pressure"),
        "precipitation": current_raw.get("precipitation"),
        "rain": current_raw.get("rain"),
        "showers": current_raw.get("showers"),
        "snowfall": current_raw.get("snowfall"),
        "cloud_cover": current_raw.get("cloud_cover"),
        "wind_speed": current_raw.get("wind_speed_10m"),
        "wind_direction": current_raw.get("wind_direction_10m"),
        "wind_compass": wind_compass(current_raw.get("wind_direction_10m")),
        "wind_gusts": current_raw.get("wind_gusts_10m"),
        "uv_index": uv_now,
        "is_day": bool(current_raw.get("is_day", 1)),
        "weather_code": current_raw.get("weather_code"),
        "condition": condition(current_raw.get("weather_code")),
    }

    # Hourly series from the current hour forward (48 entries = 2 days).
    times = _series(hourly_raw, "time")
    start = 0
    if current_time:
        current_hour = current_time[:13]
        for index, value in enumerate(times):
            if value[:13] >= current_hour:
                start = index
                break

    hourly = []
    for index in range(start, min(start + 48, len(times))):
        code = _series(hourly_raw, "weather_code")[index] if index < len(_series(hourly_raw, "weather_code")) else None
        hourly.append(
            {
                "time": times[index],
                "temperature": _at(hourly_raw, "temperature_2m", index),
                "apparent_temperature": _at(hourly_raw, "apparent_temperature", index),
                "humidity": _at(hourly_raw, "relative_humidity_2m", index),
                "dew_point": _at(hourly_raw, "dew_point_2m", index),
                "precipitation_probability": _at(hourly_raw, "precipitation_probability", index),
                "precipitation": _at(hourly_raw, "precipitation", index),
                "weather_code": code,
                "condition": condition(code),
                "cloud_cover": _at(hourly_raw, "cloud_cover", index),
                "visibility": _at(hourly_raw, "visibility", index),
                "wind_speed": _at(hourly_raw, "wind_speed_10m", index),
                "wind_direction": _at(hourly_raw, "wind_direction_10m", index),
                "wind_gusts": _at(hourly_raw, "wind_gusts_10m", index),
                "uv_index": _at(hourly_raw, "uv_index", index),
                "is_day": bool(_at(hourly_raw, "is_day", index) or 0),
            }
        )

    daily = []
    for index, day in enumerate(daily_raw.get("time") or []):
        code = _at(daily_raw, "weather_code", index)
        daily.append(
            {
                "date": day,
                "weather_code": code,
                "condition": condition(code),
                "temp_max": _at(daily_raw, "temperature_2m_max", index),
                "temp_min": _at(daily_raw, "temperature_2m_min", index),
                "apparent_max": _at(daily_raw, "apparent_temperature_max", index),
                "apparent_min": _at(daily_raw, "apparent_temperature_min", index),
                "sunrise": _at(daily_raw, "sunrise", index),
                "sunset": _at(daily_raw, "sunset", index),
                "daylight_seconds": _at(daily_raw, "daylight_duration", index),
                "uv_index_max": _at(daily_raw, "uv_index_max", index),
                "precipitation_sum": _at(daily_raw, "precipitation_sum", index),
                "rain_sum": _at(daily_raw, "rain_sum", index),
                "snowfall_sum": _at(daily_raw, "snowfall_sum", index),
                "precipitation_hours": _at(daily_raw, "precipitation_hours", index),
                "precipitation_probability_max": _at(daily_raw, "precipitation_probability_max", index),
                "wind_speed_max": _at(daily_raw, "wind_speed_10m_max", index),
                "wind_gusts_max": _at(daily_raw, "wind_gusts_10m_max", index),
                "wind_direction_dominant": _at(daily_raw, "wind_direction_10m_dominant", index),
            }
        )

    location = {
        "latitude": data.get("latitude", latitude),
        "longitude": data.get("longitude", longitude),
        "elevation": data.get("elevation"),
        "timezone": data.get("timezone"),
        "timezone_abbreviation": data.get("timezone_abbreviation"),
        "utc_offset_seconds": data.get("utc_offset_seconds"),
    }

    return {
        "location": location,
        "current": current,
        "hourly": hourly,
        "daily": daily[:8],
        "units": UNITS,
        "observation_time": current_time,
        "retrieved_at": iso_now(),
    }


def _at(block: dict[str, Any], key: str, index: int) -> Any:
    series = block.get(key) or []
    return series[index] if index < len(series) else None


async def fetch_air_quality(client: HttpClient, latitude: float, longitude: float, timezone: str = "auto") -> dict[str, Any]:
    key = f"air:{latitude:.3f}:{longitude:.3f}"

    async def load() -> dict[str, Any]:
        data = await client.get_json(
            AIR_URL,
            params={
                "latitude": latitude,
                "longitude": longitude,
                "current": "european_aqi,us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone",
                "hourly": "pm2_5,pm10,european_aqi",
                "timezone": timezone,
                "forecast_days": 2,
            },
            service="Open-Meteo Air Quality",
        )
        current = data.get("current") or {}
        hourly_raw = data.get("hourly") or {}
        times = hourly_raw.get("time") or []
        now = current.get("time")
        start = 0
        if now:
            current_hour = now[:13]
            for index, value in enumerate(times):
                if value[:13] >= current_hour:
                    start = index
                    break
        hourly = []
        for index in range(start, min(start + 24, len(times))):
            hourly.append(
                {
                    "time": times[index],
                    "pm2_5": _at(hourly_raw, "pm2_5", index),
                    "pm10": _at(hourly_raw, "pm10", index),
                    "european_aqi": _at(hourly_raw, "european_aqi", index),
                }
            )
        from ..weather_codes import aqi_category

        return {
            "time": now,
            "european_aqi": current.get("european_aqi"),
            "us_aqi": current.get("us_aqi"),
            "pm2_5": current.get("pm2_5"),
            "pm10": current.get("pm10"),
            "carbon_monoxide": current.get("carbon_monoxide"),
            "nitrogen_dioxide": current.get("nitrogen_dioxide"),
            "sulphur_dioxide": current.get("sulphur_dioxide"),
            "ozone": current.get("ozone"),
            "category": aqi_category(current.get("european_aqi")),
            "us_category": aqi_category(current.get("us_aqi"), scale="us"),
            "hourly": hourly,
        }

    value, stale = await cache.get_or_set(key, settings.air_cache_ttl, load)
    result = dict(value)
    result["stale"] = stale
    return result


# ---------------------------------------------------------------------------
# Global model field for the map (temperature / precipitation / clouds / wind)
# ---------------------------------------------------------------------------

FIELD_LAYERS: dict[str, dict[str, Any]] = {
    "temperature": {"variable": "temperature_2m", "unit": "°C", "label": "Temperature"},
    "precipitation": {"variable": "precipitation", "unit": "mm/h", "label": "Precipitation"},
    "clouds": {"variable": "cloud_cover", "unit": "%", "label": "Cloud cover"},
    "wind": {"variable": "wind_speed_10m", "unit": "km/h", "label": "Wind speed"},
}

LAT_START, LAT_STEP, LAT_COUNT = -75.0, 15.0, 11
LON_START, LON_STEP, LON_COUNT = -180.0, 15.0, 24


def _field_points() -> list[tuple[float, float]]:
    return [
        (LAT_START + row * LAT_STEP, LON_START + col * LON_STEP)
        for row in range(LAT_COUNT)
        for col in range(LON_COUNT)
    ]


async def _fetch_all_fields(client: HttpClient) -> tuple[dict[str, Any], bool]:
    """One multi-location call per grid point feeds every map layer.

    Open-Meteo counts each coordinate as a request, so fetching all variables in
    a single pass (and caching for two hours) keeps the free quota healthy.
    """
    key = "field:all"

    async def load() -> dict[str, Any]:
        points = _field_points()
        chunk_size = 33
        chunks = [points[i : i + chunk_size] for i in range(0, len(points), chunk_size)]
        semaphore = asyncio.Semaphore(4)

        async def fetch_chunk(chunk: list[tuple[float, float]]) -> list[dict[str, Any]]:
            async with semaphore:
                data = await client.get_json(
                    FORECAST_URL,
                    params={
                        "latitude": ",".join(f"{lat:.2f}" for lat, _ in chunk),
                        "longitude": ",".join(f"{lon:.2f}" for _, lon in chunk),
                        "current": "temperature_2m,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m",
                        "timezone": "UTC",
                        "wind_speed_unit": "kmh",
                    },
                    service="Open-Meteo Map Field",
                    timeout=30.0,
                )
                return data if isinstance(data, list) else [data]

        results = await asyncio.gather(*(fetch_chunk(chunk) for chunk in chunks))
        flat = [item for group in results for item in group]

        layers: dict[str, Any] = {}
        for layer, meta in FIELD_LAYERS.items():
            values: list[list[float | None]] = []
            directions: list[list[float | None]] = []
            for row in range(LAT_COUNT):
                value_row: list[float | None] = []
                direction_row: list[float | None] = []
                for col in range(LON_COUNT):
                    index = row * LON_COUNT + col
                    item = flat[index] if index < len(flat) else {}
                    current = item.get("current") or {}
                    value_row.append(current.get(meta["variable"]))
                    direction_row.append(current.get("wind_direction_10m"))
                values.append(value_row)
                directions.append(direction_row)
            numeric = [v for row in values for v in row if isinstance(v, (int, float))]
            layers[layer] = {
                "values": values,
                "direction": directions if layer == "wind" else None,
                "min": min(numeric) if numeric else None,
                "max": max(numeric) if numeric else None,
            }

        return {
            "generated_at": iso_now(),
            "grid": {
                "lat_start": LAT_START,
                "lat_step": LAT_STEP,
                "lat_count": LAT_COUNT,
                "lon_start": LON_START,
                "lon_step": LON_STEP,
                "lon_count": LON_COUNT,
            },
            "layers": layers,
            "source": {
                "name": "Open-Meteo",
                "model": "best_match",
                "kind": "forecast",
                "url": "https://open-meteo.com/",
            },
        }

    return await cache.get_or_set(key, settings.field_cache_ttl, load)


async def fetch_field(client: HttpClient, layer: str) -> dict[str, Any]:
    if layer not in FIELD_LAYERS:
        raise ValueError(f"Unknown layer {layer!r}")
    data, stale = await _fetch_all_fields(client)
    payload = data["layers"][layer]
    return {
        "layer": layer,
        "label": FIELD_LAYERS[layer]["label"],
        "unit": FIELD_LAYERS[layer]["unit"],
        "generated_at": data["generated_at"],
        "grid": data["grid"],
        "values": payload["values"],
        "direction": payload["direction"],
        "min": payload["min"],
        "max": payload["max"],
        "resolution_degrees": LAT_STEP,
        "source": data["source"],
        "stale": stale,
    }


async def fetch_brief(client: HttpClient, points: list[tuple[float, float]]) -> list[dict[str, Any]]:
    """Current conditions for up to a handful of saved locations in one call."""
    key = "brief:" + ";".join(f"{lat:.2f},{lon:.2f}" for lat, lon in points)

    async def load() -> list[dict[str, Any]]:
        data = await client.get_json(
            FORECAST_URL,
            params={
                "latitude": ",".join(f"{lat:.3f}" for lat, _ in points),
                "longitude": ",".join(f"{lon:.3f}" for _, lon in points),
                "current": "temperature_2m,apparent_temperature,weather_code,is_day,precipitation,wind_speed_10m",
                "timezone": "UTC",
                "wind_speed_unit": "kmh",
            },
            service="Open-Meteo Brief",
        )
        items = data if isinstance(data, list) else [data]
        result = []
        for item in items:
            current = item.get("current") or {}
            code = current.get("weather_code")
            result.append(
                {
                    "latitude": item.get("latitude"),
                    "longitude": item.get("longitude"),
                    "temperature": current.get("temperature_2m"),
                    "apparent_temperature": current.get("apparent_temperature"),
                    "weather_code": code,
                    "condition": condition(code),
                    "is_day": bool(current.get("is_day", 1)),
                    "precipitation": current.get("precipitation"),
                    "wind_speed": current.get("wind_speed_10m"),
                    "time": current.get("time"),
                }
            )
        return result

    value, _ = await cache.get_or_set(key, 300, load)
    return value


def wind_uv(speed_kmh: float | None, direction_deg: float | None) -> tuple[float, float]:
    """Convert meteorological wind (from-direction) to u/v components."""
    if speed_kmh is None or direction_deg is None:
        return 0.0, 0.0
    radians = math.radians(direction_deg)
    return -speed_kmh * math.sin(radians), -speed_kmh * math.cos(radians)
