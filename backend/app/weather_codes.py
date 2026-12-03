"""WMO weather-code semantics, AQI categories and small formatting helpers."""

from __future__ import annotations

from datetime import datetime
from typing import Any

# WMO 4677 codes as returned by Open-Meteo.
WMO: dict[int, tuple[str, str, str]] = {
    0: ("Clear sky", "clear", "clear"),
    1: ("Mainly clear", "mostly-clear", "clear"),
    2: ("Partly cloudy", "partly-cloudy", "cloud"),
    3: ("Overcast", "overcast", "cloud"),
    45: ("Fog", "fog", "fog"),
    48: ("Depositing rime fog", "fog", "fog"),
    51: ("Light drizzle", "drizzle", "rain"),
    53: ("Moderate drizzle", "drizzle", "rain"),
    55: ("Dense drizzle", "drizzle", "rain"),
    56: ("Light freezing drizzle", "freezing-drizzle", "snow"),
    57: ("Dense freezing drizzle", "freezing-drizzle", "snow"),
    61: ("Slight rain", "rain", "rain"),
    63: ("Moderate rain", "rain", "rain"),
    65: ("Heavy rain", "rain", "rain"),
    66: ("Light freezing rain", "freezing-rain", "snow"),
    67: ("Heavy freezing rain", "freezing-rain", "snow"),
    71: ("Slight snowfall", "snow", "snow"),
    73: ("Moderate snowfall", "snow", "snow"),
    75: ("Heavy snowfall", "snow", "snow"),
    77: ("Snow grains", "snow-grains", "snow"),
    80: ("Slight rain showers", "rain-showers", "rain"),
    81: ("Moderate rain showers", "rain-showers", "rain"),
    82: ("Violent rain showers", "rain-showers", "rain"),
    85: ("Slight snow showers", "snow-showers", "snow"),
    86: ("Heavy snow showers", "snow-showers", "snow"),
    95: ("Thunderstorm", "thunderstorm", "storm"),
    96: ("Thunderstorm with slight hail", "thunderstorm-hail", "storm"),
    99: ("Thunderstorm with heavy hail", "thunderstorm-hail", "storm"),
}


def condition(code: int | None) -> dict[str, Any]:
    label, icon, group = WMO.get(code if code is not None else -1, ("Unknown", "unknown", "cloud"))
    return {"code": code, "label": label, "icon": icon, "group": group}


def aqi_category(value: float | None, scale: str = "european") -> dict[str, Any]:
    if value is None:
        return {"label": "Unavailable", "level": 0, "color": "#64748b"}
    if scale == "us":
        bands = [
            (50, "Good", 1, "#22c55e"),
            (100, "Moderate", 2, "#eab308"),
            (150, "Unhealthy for sensitive groups", 3, "#f97316"),
            (200, "Unhealthy", 4, "#ef4444"),
            (300, "Very unhealthy", 5, "#a855f7"),
            (10_000, "Hazardous", 6, "#7f1d1d"),
        ]
    else:
        bands = [
            (20, "Good", 1, "#22c55e"),
            (40, "Fair", 2, "#eab308"),
            (60, "Moderate", 3, "#f97316"),
            (80, "Poor", 4, "#ef4444"),
            (100, "Very poor", 5, "#a855f7"),
            (10_000, "Extremely poor", 6, "#7f1d1d"),
        ]
    for limit, label, level, color in bands:
        if value <= limit:
            return {"label": label, "level": level, "color": color}
    return {"label": "Hazardous", "level": 6, "color": "#7f1d1d"}


def uv_category(value: float | None) -> dict[str, Any]:
    if value is None:
        return {"label": "Unavailable", "level": 0}
    if value < 3:
        return {"label": "Low", "level": 1}
    if value < 6:
        return {"label": "Moderate", "level": 2}
    if value < 8:
        return {"label": "High", "level": 3}
    if value < 11:
        return {"label": "Very high", "level": 4}
    return {"label": "Extreme", "level": 5}


def wind_compass(degrees: float | None) -> str | None:
    if degrees is None:
        return None
    dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
    return dirs[round(degrees / 22.5) % 16]


def iso_now() -> str:
    return datetime.now().astimezone().isoformat(timespec="seconds")


def nearest_hourly(hourly: dict[str, list[Any]], current_time: str, variable: str) -> Any:
    """Pick the hourly value for the hour containing ``current_time``."""
    times = hourly.get("time") or []
    if not times or current_time is None:
        return None
    current_hour = current_time[:13]
    for index, value in enumerate(times):
        if value[:13] == current_hour:
            series = hourly.get(variable) or []
            return series[index] if index < len(series) else None
    return None
