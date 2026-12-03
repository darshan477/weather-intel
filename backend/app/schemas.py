"""Request/response models shared by the routers."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator


class LocationInput(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    country: str | None = Field(default=None, max_length=120)
    country_code: str | None = Field(default=None, max_length=8)
    admin1: str | None = Field(default=None, max_length=160)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    timezone: str | None = Field(default=None, max_length=80)


class SavedLocationOut(LocationInput):
    id: int
    created_at: str | None = None

    @field_validator("created_at", mode="before")
    @classmethod
    def stringify(cls, value: Any) -> Any:
        return value.isoformat() if hasattr(value, "isoformat") else value


class AlertOut(BaseModel):
    id: str
    event: str
    sender: str | None = None
    start: int | None = None
    end: int | None = None
    description: str | None = None
    tags: list[str] = []
    severity: str = "unknown"


class SourceOut(BaseModel):
    name: str
    kind: Literal["observation", "forecast", "air-quality", "alert", "map", "geocoding"]
    url: str
    retrieved_at: str
    detail: str | None = None
