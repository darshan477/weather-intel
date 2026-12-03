"""Test fixtures.

The suite runs against the real upstream providers (Open-Meteo / OpenStreetMap
Nominatim). Nothing is mocked: a passing run proves the live integration, and a
network failure is reported as a skip rather than a fake success.

A temporary SQLite file is used so the developer's saved locations are never
touched.
"""

from __future__ import annotations

import os
import tempfile
from pathlib import Path

import pytest

_TMP = Path(tempfile.mkdtemp(prefix="weather-intel-tests-"))
os.environ.setdefault("DATABASE_URL", f"sqlite+aiosqlite:///{(_TMP / 'test.db').as_posix()}")
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("RATE_LIMIT_PER_MINUTE", "1000")
os.environ.setdefault("LLM_API_KEY", "")

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="session")
def api(client):
    return "/api/v1"


def pytest_configure(config):
    config.addinivalue_line("markers", "integration: calls live upstream weather providers")
