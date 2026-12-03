"""AI weather briefing grounded in the exact observation/forecast payload.

Two generators:
  * ``llm``              – an OpenAI-compatible chat model, prompted to use only
                           the supplied facts (requires LLM_API_KEY).
  * ``data-narrative``   – a deterministic meteorologist-style composition from
                           the same facts, used when no model key is configured.

Both are labelled in the API so the UI can be honest about provenance.
"""

from __future__ import annotations

import json
from typing import Any

import httpx

from ..cache import cache
from ..config import get_settings
from ..weather_codes import iso_now, uv_category

settings = get_settings()

SYSTEM_PROMPT = """You are a concise meteorologist writing a briefing for a weather app.
Use ONLY the facts in the JSON payload. Never invent, round beyond one decimal, or add
data that is not present. Clearly distinguish current conditions from forecast values.
Write 2-3 sentences (max 70 words), plain text, no markdown, no greeting.
If an alert is present, mention it first. Mention rain probability, wind or UV only when
they are notable. Always use the provided units."""


def build_facts(weather: dict[str, Any], air: dict[str, Any] | None, alerts: dict[str, Any] | None) -> dict[str, Any]:
    current = weather.get("current") or {}
    hourly = weather.get("hourly") or []
    daily = weather.get("daily") or []
    next12 = hourly[:12]
    next24 = hourly[:24]

    rain_probs = [h.get("precipitation_probability") for h in next12 if h.get("precipitation_probability") is not None]
    rain_total = sum(h.get("precipitation") or 0 for h in next12)
    max_wind = max((h.get("wind_speed") or 0 for h in next24), default=0)
    max_uv = max((h.get("uv_index") or 0 for h in next24), default=0)

    facts: dict[str, Any] = {
        "location": {
            "name": weather.get("location_name"),
            "country": weather.get("location_country"),
            "timezone": (weather.get("location") or {}).get("timezone"),
        },
        "current_observation": {
            "time_local": current.get("time"),
            "condition": (current.get("condition") or {}).get("label"),
            "temperature_c": current.get("temperature"),
            "feels_like_c": current.get("apparent_temperature"),
            "humidity_pct": current.get("humidity"),
            "wind_kmh": current.get("wind_speed"),
            "wind_gusts_kmh": current.get("wind_gusts"),
            "wind_direction": current.get("wind_compass"),
            "pressure_hpa": current.get("pressure"),
            "uv_index": current.get("uv_index"),
            "cloud_cover_pct": current.get("cloud_cover"),
            "is_day": current.get("is_day"),
        },
        "next_12h_forecast": {
            "max_precipitation_probability_pct": max(rain_probs) if rain_probs else None,
            "total_precipitation_mm": round(rain_total, 1),
            "max_wind_kmh": round(max_wind, 1),
        },
        "next_24h_forecast": {
            "max_uv_index": round(max_uv, 1),
            "uv_category": uv_category(max_uv)["label"],
        },
        "daily_forecast": [
            {
                "date": d.get("date"),
                "condition": (d.get("condition") or {}).get("label"),
                "max_c": d.get("temp_max"),
                "min_c": d.get("temp_min"),
                "precipitation_probability_max_pct": d.get("precipitation_probability_max"),
                "precipitation_sum_mm": d.get("precipitation_sum"),
            }
            for d in daily[:3]
        ],
    }

    if air and air.get("european_aqi") is not None:
        facts["air_quality"] = {
            "european_aqi": air.get("european_aqi"),
            "category": (air.get("category") or {}).get("label"),
            "pm2_5_ug_m3": air.get("pm2_5"),
        }

    if alerts and alerts.get("alerts"):
        facts["active_alerts"] = [
            {"event": a.get("event"), "severity": a.get("severity"), "sender": a.get("sender")}
            for a in alerts["alerts"][:3]
        ]

    return facts


def narrative(facts: dict[str, Any]) -> str:
    current = facts["current_observation"]
    location = facts.get("location") or {}
    next12 = facts["next_12h_forecast"]
    next24 = facts["next_24h_forecast"]
    daily = facts.get("daily_forecast") or []
    parts: list[str] = []

    alerts = facts.get("active_alerts") or []
    if alerts:
        parts.append(
            f"An official {alerts[0].get('severity', '')} alert is active: {alerts[0].get('event')}.".replace("  ", " ")
        )

    temp = current.get("temperature_c")
    feels = current.get("feels_like_c")
    label = (current.get("condition") or "current conditions").lower()
    if temp is not None:
        sentence = f"Currently {round(temp)}°C and {label}"
        if feels is not None and abs(feels - temp) >= 2:
            sentence += f", feeling closer to {round(feels)}°C"
        sentence += f" in {location.get('name') or 'this location'}."
        parts.append(sentence)

    probability = next12.get("max_precipitation_probability_pct")
    total = next12.get("total_precipitation_mm") or 0
    if probability is not None and probability >= 30:
        parts.append(f"Rain chances reach {round(probability)}% over the next 12 hours with about {total} mm expected.")
    elif total > 0.2:
        parts.append(f"About {total} mm of precipitation is expected in the next 12 hours.")
    else:
        parts.append("Dry conditions are likely for the next 12 hours.")

    if daily:
        today = daily[0]
        if today.get("max_c") is not None and today.get("min_c") is not None:
            parts.append(f"Today ranges from {round(today['min_c'])}°C to {round(today['max_c'])}°C.")

    wind = current.get("wind_kmh")
    if wind is not None and wind >= 30:
        parts.append(f"Winds are brisk at {round(wind)} km/h from the {current.get('wind_direction')}.")
    uv = next24.get("max_uv_index")
    if uv is not None and uv >= 6:
        parts.append(f"UV peaks near {uv} ({next24.get('uv_category')}), so sun protection matters.")
    air = facts.get("air_quality")
    if air and air.get("european_aqi") is not None and air["european_aqi"] > 40:
        parts.append(f"Air quality is {air.get('category')} (European AQI {air.get('european_aqi')}).")

    return " ".join(parts)


async def generate_summary(
    facts: dict[str, Any],
    cache_key: str,
    *,
    force: bool = False,
) -> dict[str, Any]:
    if force:
        cache.delete(cache_key)

    async def load() -> dict[str, Any]:
        fallback = narrative(facts)
        if not settings.has_llm:
            return {
                "text": fallback,
                "generator": "data-narrative",
                "model": None,
                "generated_at": iso_now(),
                "note": "Set LLM_API_KEY for a model-written briefing. This text is composed deterministically from live data.",
            }
        try:
            async with httpx.AsyncClient(timeout=25.0) as client:
                response = await client.post(
                    f"{settings.llm_base_url.rstrip('/')}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {settings.llm_api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": settings.llm_model,
                        "temperature": 0.3,
                        "max_tokens": 220,
                        "messages": [
                            {"role": "system", "content": SYSTEM_PROMPT},
                            {
                                "role": "user",
                                "content": "Write the briefing from these verified facts:\n"
                                + json.dumps(facts, ensure_ascii=False),
                            },
                        ],
                    },
                )
                if response.status_code != 200:
                    raise RuntimeError(f"LLM HTTP {response.status_code}")
                body = response.json()
                text = (body["choices"][0]["message"]["content"] or "").strip()
                if not text:
                    raise RuntimeError("LLM returned an empty briefing")
                return {
                    "text": text,
                    "generator": "llm",
                    "model": settings.llm_model,
                    "generated_at": iso_now(),
                    "note": "Model-written from live observation and forecast values.",
                }
        except Exception:
            return {
                "text": fallback,
                "generator": "data-narrative-fallback",
                "model": None,
                "generated_at": iso_now(),
                "note": "The language model was unavailable; this briefing was composed from the same live data.",
            }

    value, stale = await cache.get_or_set(cache_key, settings.summary_cache_ttl, load)
    result = dict(value)
    result["stale"] = stale
    return result
