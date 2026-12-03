"""Weather Intelligence API — FastAPI application factory."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

from . import db
from .config import get_settings
from .http_client import HttpClient, UpstreamError
from .middleware import RateLimitMiddleware
from .routers import map as map_router
from .routers import meta, saved, search, weather
from .weather_codes import iso_now

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("weather.api")
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = HttpClient(timeout=settings.http_timeout)
    try:
        await db.init_db()
        log.info("Database ready (%s)", db.DATABASE_URL.split("://")[0])
    except Exception:
        log.exception("Database initialisation failed — saved locations will be unavailable")
    log.info("Weather Intelligence API ready | OpenWeather=%s | LLM=%s", settings.has_openweather, settings.has_llm)
    yield
    await app.state.http.close()
    await db.engine.dispose()


app = FastAPI(
    title="Weather Intelligence API",
    description=(
        "Worldwide weather intelligence: live current analysis, hourly and 7-day forecasts, "
        "air quality, official alerts, global map fields and data-grounded AI briefings."
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(RateLimitMiddleware)
app.add_middleware(GZipMiddleware, minimum_size=1024)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins,
    allow_origin_regex=r"https://([a-z0-9-]+\.)*vercel\.app",
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["X-RateLimit-Limit", "X-RateLimit-Remaining"],
    max_age=86400,
)


@app.exception_handler(UpstreamError)
async def upstream_error_handler(request: Request, exc: UpstreamError) -> JSONResponse:
    return JSONResponse(
        status_code=502,
        content={
            "error": {
                "code": "upstream_unavailable",
                "message": exc.message,
                "service": exc.service,
                "time": iso_now(),
            }
        },
    )


for router in (weather.router, search.router, map_router.router, saved.router, meta.router):
    app.include_router(router, prefix=settings.api_prefix)


@app.get("/", tags=["meta"])
async def root() -> dict:
    return {
        "name": settings.app_name,
        "version": "1.0.0",
        "docs": "/docs",
        "api": settings.api_prefix,
        "health": "/health",
        "providers": ["Open-Meteo", "OpenWeather", "OpenStreetMap Nominatim"],
        "time": iso_now(),
    }


@app.get("/health", tags=["meta"])
async def health_root():
    from .routers.meta import health

    return await health()
