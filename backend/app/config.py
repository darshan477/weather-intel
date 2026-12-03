"""Application settings, loaded from environment variables / .env.

Secrets are never hard-coded and never shipped to the browser: the frontend only
talks to this API, and OpenWeather / LLM credentials stay server-side.
"""

from __future__ import annotations

from functools import lru_cache
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "Weather Intelligence API"
    environment: str = "development"
    api_prefix: str = "/api/v1"

    # Comma-separated list of allowed browser origins.
    frontend_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    # Optional: OpenWeather One Call 3.0 alerts + high-resolution map tiles.
    openweather_api_key: str | None = None

    # Optional: OpenAI-compatible endpoint used for data-grounded AI briefings.
    llm_api_key: str | None = None
    llm_base_url: str = "https://api.openai.com/v1"
    llm_model: str = "gpt-4o-mini"
    enable_llm_summary: bool = True

    # PostgreSQL in production (Supabase), SQLite fallback for local development.
    database_url: str = "sqlite+aiosqlite:///./weather_intel.db"

    http_timeout: float = 20.0
    weather_cache_ttl: int = 300
    air_cache_ttl: int = 900
    geo_cache_ttl: int = 86_400
    field_cache_ttl: int = 7200
    summary_cache_ttl: int = 1_800

    rate_limit_per_minute: int = 180

    @property
    def origins(self) -> list[str]:
        return [o.strip() for o in self.frontend_origins.split(",") if o.strip()]

    @property
    def has_openweather(self) -> bool:
        return bool(self.openweather_api_key)

    @property
    def has_llm(self) -> bool:
        return bool(self.llm_api_key) and self.enable_llm_summary


def normalize_database_url(url: str) -> str:
    """Make a Supabase/Render URL usable by SQLAlchemy's asyncpg driver."""
    if url.startswith("postgres://"):
        url = "postgresql+asyncpg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+asyncpg://" + url[len("postgresql://") :]

    if not url.startswith("postgresql+asyncpg://"):
        return url

    parts = urlsplit(url)
    query = dict(parse_qsl(parts.query, keep_blank_values=True))
    # asyncpg rejects libpq's sslmode; it expects ssl=require/prefer/...
    sslmode = query.pop("sslmode", None)
    if sslmode and "ssl" not in query:
        query["ssl"] = "require" if sslmode in {"require", "verify-ca", "verify-full"} else sslmode
    query.pop("pgbouncer", None)
    return urlunsplit(parts._replace(query=urlencode(query)))


@lru_cache
def get_settings() -> Settings:
    return Settings()
