"""Unit tests for the pure helpers (no network, no database)."""

from __future__ import annotations

from app.cache import TTLCache
from app.config import normalize_database_url
from app.services.summary import build_facts, narrative
from app.weather_codes import aqi_category, condition, uv_category, wind_compass


def test_condition_codes_are_wmo_codes():
    assert condition(0)["label"] == "Clear sky"
    assert condition(63)["icon"] == "rain"
    assert condition(95)["group"] == "storm"
    assert condition(None)["label"] == "Unknown"


def test_wind_compass_boundaries():
    assert wind_compass(0) == "N"
    assert wind_compass(359) == "N"
    assert wind_compass(90) == "E"
    assert wind_compass(225) == "SW"
    assert wind_compass(None) is None


def test_uv_and_aqi_categories():
    assert uv_category(0)["label"] == "Low"
    assert uv_category(11)["label"] == "Extreme"
    assert aqi_category(10)["label"] == "Good"
    assert aqi_category(160)["label"] == "Extremely poor"
    assert aqi_category(55)["label"] == "Moderate"
    assert aqi_category(75, scale="us")["label"] == "Moderate"


def test_database_url_normalisation():
    assert normalize_database_url("postgres://u:p@h:5432/db?sslmode=require").startswith(
        "postgresql+asyncpg://"
    )
    assert "ssl=require" in normalize_database_url("postgresql://u:p@h/db?sslmode=require")
    assert normalize_database_url("sqlite+aiosqlite:///./x.db") == "sqlite+aiosqlite:///./x.db"


async def test_ttl_cache_returns_cached_value_and_marks_stale():
    cache = TTLCache()
    calls = 0

    async def factory():
        nonlocal calls
        calls += 1
        return {"n": calls}

    value, stale = await cache.get_or_set("k", 60, factory)
    assert value == {"n": 1} and stale is False

    value, stale = await cache.get_or_set("k", 60, factory)
    assert value == {"n": 1} and stale is False
    assert calls == 1

    # Expire it, then force the upstream to fail: the last good value is served.
    cache.set("k", {"n": 1}, -1)

    async def boom():
        raise RuntimeError("upstream down")

    value, stale = await cache.get_or_set("k", 60, boom)
    assert value == {"n": 1} and stale is True


def test_narrative_uses_only_supplied_facts_and_states_forecast_split():
    facts = build_facts(
        {
            "location_name": "Testville",
            "location_country": "Testland",
            "location": {"timezone": "UTC"},
            "current": {
                "time": "2026-01-01T12:00",
                "temperature": 12.4,
                "apparent_temperature": 10.1,
                "wind_speed": 41,
                "wind_compass": "NE",
                "uv_index": 1,
                "condition": {"label": "Light rain"},
            },
            "hourly": [
                {"precipitation_probability": 80, "precipitation": 1.0, "wind_speed": 41, "uv_index": 7},
            ],
            "daily": [{"date": "2026-01-01", "temp_max": 14, "temp_min": 8, "condition": {"label": "Rain"}}],
        },
        {"european_aqi": 55, "category": {"label": "Moderate"}, "pm2_5": 21.0},
        {"alerts": []},
    )
    text = narrative(facts)
    assert "Testville" in text
    assert "12" in text
    assert "41" in text or "brisk" in text
    assert "forecast" not in text.lower()
