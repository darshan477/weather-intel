"""Shared FastAPI dependencies."""

from __future__ import annotations

import re

from fastapi import Header, HTTPException, Request

from .http_client import HttpClient

CLIENT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{8,64}$")


def get_http(request: Request) -> HttpClient:
    return request.app.state.http


async def get_client_id(x_client_id: str | None = Header(default=None, alias="X-Client-Id")) -> str:
    if not x_client_id or not CLIENT_ID_RE.match(x_client_id):
        raise HTTPException(
            status_code=400,
            detail={
                "code": "invalid_client_id",
                "message": "Provide an X-Client-Id header with 8-64 letters, digits, dashes or underscores.",
            },
        )
    return x_client_id
