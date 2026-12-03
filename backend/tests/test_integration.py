"""Live integration tests: real Open-Meteo, CAMS, Nominatim and the real database.

Nothing here is mocked. The assertions check structure, ranges and honest
labelling rather than exact values (the weather changes).
"""

from __future__ import annotations

import re

import pytest

pytestmark = pytest.mark.integration

ISO = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}")


def test_health_reports_real_database_and_providers(client):
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["database"]["ok"] is True
    assert body["database"]["engine"] in {"sqlite", "postgresql"}
    assert body["providers"]["open_meteo"]["configured"] is True


def test_openapi_and_docs_are_served(client):
    assert client.get("/docs").status_code == 200
    schema = client.get("/openapi.json").json()
    assert schema["info"]["title"] == "Weather Intelligence API"
    assert "/api/v1/weather" in schema["paths"]
    assert "/api/v1/map/field" in schema["paths"]


def test_worldwide_geocoding_returns_real_cities_and_countries(client, api):
    response = client.get(f"{api}/search", params={"q": "London", "limit": 5})
    assert response.status_code == 200
    results = response.json()["results"]
    assert results and results[0]["name"] == "London"
    assert results[0]["country"] == "United Kingdom"
    assert -90 <= results[0]["latitude"] <= 90
    assert results[0]["timezone"]

    country = client.get(f"{api}/search", params={"q": "Japan", "limit": 5}).json()["results"]
    assert any(item["kind"] == "country" for item in country)


def test_weather_payload_is_live_and_clearly_split(client, api):
    response = client.get(
        f"{api}/weather",
        params={
            "lat": 69.6489,
            "lon": 18.9551,
            "name": "Tromsø",
            "country": "Norway",
            "country_code": "NO",
            "timezone": "Europe/Oslo",
        },
    )
    assert response.status_code == 200, response.text
    data = response.json()

    current = data["current"]
    assert current["temperature"] is not None
    assert -60 <= current["temperature"] <= 60
    assert 0 <= current["humidity"] <= 100
    assert 850 <= current["pressure"] <= 1100
    assert current["wind_speed"] is not None and current["wind_speed"] >= 0
    assert current["uv_index"] is not None and current["uv_index"] >= 0
    assert ISO.match(current["time"])
    assert current["condition"]["label"]

    # 24-hour and 7-day forecast series.
    assert len(data["hourly"]) >= 24
    assert len(data["daily"]) >= 7
    assert all(ISO.match(hour["time"]) for hour in data["hourly"])
    assert all(day["date"] for day in data["daily"])

    # Air quality is real CAMS data (or explicitly absent, never invented).
    if data["air_quality"]:
        assert data["air_quality"]["european_aqi"] is not None
        assert 0 <= data["air_quality"]["european_aqi"] <= 500

    # Alerts are either real OpenWeather bulletins or an explicit status.
    assert data["alerts"]["status"] in {
        "ok",
        "none",
        "not_configured",
        "unavailable",
        "subscription_required",
        "rate_limited",
    }
    assert isinstance(data["alerts"]["alerts"], list)

    # Provenance and observation-vs-forecast policy.
    source_names = {source["name"] for source in data["sources"]}
    assert "Open-Meteo" in source_names
    assert data["data_policy"]["forecast"].lower().startswith("hourly and daily values are forecasts")
    assert ISO.match(data["retrieved_at"])
    assert data["summary"] and data["summary"]["text"]
    assert data["summary"]["generator"] in {"llm", "data-narrative", "data-narrative-fallback"}


def test_invalid_coordinates_are_rejected(client, api):
    assert client.get(f"{api}/weather", params={"lat": 91, "lon": 0}).status_code == 422
    assert client.get(f"{api}/weather", params={"lat": 0, "lon": 181}).status_code == 422
    assert client.get(f"{api}/search", params={"q": "a"}).status_code == 422


def test_global_map_fields_cover_all_four_layers(client, api):
    overlays = client.get(f"{api}/map/overlays").json()
    ids = {item["id"] for item in overlays["vector_fields"]}
    assert ids == {"temperature", "precipitation", "clouds", "wind"}

    for layer in ("temperature", "precipitation", "clouds", "wind"):
        response = client.get(f"{api}/map/field", params={"layer": layer})
        assert response.status_code == 200, response.text
        field = response.json()
        assert field["layer"] == layer
        assert len(field["values"]) == field["grid"]["lat_count"]
        assert len(field["values"][0]) == field["grid"]["lon_count"]
        numeric = [value for row in field["values"] for value in row if value is not None]
        assert len(numeric) > 100, f"{layer} grid has no real values"
        assert field["min"] is not None and field["max"] is not None
        assert field["min"] <= field["max"]
        assert ISO.match(field["generated_at"])


def test_saved_locations_round_trip_in_the_database(client, api):
    client_id = "e2e-saved-client"
    payload = {
        "name": "Reykjavík",
        "country": "Iceland",
        "country_code": "IS",
        "admin1": "Capital Region",
        "latitude": 64.1466,
        "longitude": -21.9426,
        "timezone": "Atlantic/Reykjavik",
    }
    created = client.post(f"{api}/saved", json=payload, headers={"X-Client-Id": client_id})
    assert created.status_code == 201, created.text
    row = created.json()
    assert row["id"] > 0

    listed = client.get(f"{api}/saved", headers={"X-Client-Id": client_id}).json()
    assert any(item["id"] == row["id"] for item in listed["locations"])

    # Saved locations are scoped per client.
    other = client.get(f"{api}/saved", headers={"X-Client-Id": "someone-else"}).json()
    assert all(item["id"] != row["id"] for item in other["locations"])

    assert client.delete(f"{api}/saved/{row['id']}", headers={"X-Client-Id": client_id}).status_code == 204
    after = client.get(f"{api}/saved", headers={"X-Client-Id": client_id}).json()
    assert all(item["id"] != row["id"] for item in after["locations"])


def test_reverse_geocoding_from_map_coordinates(client, api):
    response = client.get(f"{api}/reverse", params={"lat": 48.8566, "lon": 2.3522})
    assert response.status_code == 200
    place = response.json()
    assert place["name"]
    assert place["source"] in {"OpenStreetMap Nominatim", "coordinates"}
    assert place["country_code"] in {None, "FR"}
