"""Saved locations, scoped to an anonymous client id (no account required)."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException

from .. import db
from ..deps import get_client_id
from ..schemas import LocationInput

router = APIRouter(prefix="/saved", tags=["saved"])


def _row(row: db.SavedLocation) -> dict[str, Any]:
    return {
        "id": row.id,
        "name": row.name,
        "country": row.country,
        "country_code": row.country_code,
        "admin1": row.admin1,
        "latitude": row.latitude,
        "longitude": row.longitude,
        "timezone": row.timezone,
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }


@router.get("")
async def list_locations(client_id: str = Depends(get_client_id)) -> dict[str, Any]:
    rows = await db.list_saved(client_id)
    return {"locations": [_row(row) for row in rows], "count": len(rows)}


@router.post("", status_code=201)
async def save_location(payload: LocationInput, client_id: str = Depends(get_client_id)) -> dict[str, Any]:
    row = await db.add_saved(client_id, payload.model_dump())
    return _row(row)


@router.delete("/{location_id}", status_code=204)
async def remove_location(location_id: int, client_id: str = Depends(get_client_id)) -> None:
    deleted = await db.delete_saved(client_id, location_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Saved location not found")
