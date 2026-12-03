"""Upstream HTTP helpers with bounded retries and typed errors."""

from __future__ import annotations

import asyncio
import logging
from typing import Any

import httpx

log = logging.getLogger(__name__)

USER_AGENT = "WeatherIntelligence/1.0 (+https://github.com/; open-source weather dashboard)"


class UpstreamError(Exception):
    def __init__(self, service: str, message: str, status_code: int | None = None) -> None:
        super().__init__(message)
        self.service = service
        self.message = message
        self.status_code = status_code


class HttpClient:
    def __init__(self, timeout: float = 20.0) -> None:
        self._client = httpx.AsyncClient(
            timeout=httpx.Timeout(timeout),
            headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
            limits=httpx.Limits(max_connections=30, max_keepalive_connections=15),
            follow_redirects=True,
        )

    async def close(self) -> None:
        await self._client.aclose()

    async def get_json(
        self,
        url: str,
        *,
        params: dict[str, Any] | None = None,
        service: str,
        retries: int = 2,
        timeout: float | None = None,
    ) -> Any:
        last_error: Exception | None = None
        for attempt in range(retries + 1):
            try:
                response = await self._client.get(
                    url,
                    params=params,
                    timeout=httpx.Timeout(timeout) if timeout else httpx.USE_CLIENT_DEFAULT,
                )
                if response.status_code == 200:
                    return response.json()
                if response.status_code == 429 or response.status_code >= 500:
                    last_error = UpstreamError(
                        service,
                        f"{service} returned HTTP {response.status_code}",
                        response.status_code,
                    )
                    await asyncio.sleep(0.4 * (attempt + 1))
                    continue
                raise UpstreamError(
                    service,
                    f"{service} returned HTTP {response.status_code}",
                    response.status_code,
                )
            except (httpx.TimeoutException, httpx.TransportError) as exc:
                last_error = exc
                await asyncio.sleep(0.3 * (attempt + 1))
        if isinstance(last_error, UpstreamError):
            raise last_error
        raise UpstreamError(service, f"{service} is unreachable: {last_error}")

    async def get_bytes(
        self,
        url: str,
        *,
        params: dict[str, Any] | None = None,
        service: str,
    ) -> tuple[bytes, str]:
        try:
            response = await self._client.get(url, params=params)
        except (httpx.TimeoutException, httpx.TransportError) as exc:
            raise UpstreamError(service, f"{service} is unreachable: {exc}") from exc
        if response.status_code != 200:
            raise UpstreamError(service, f"{service} returned HTTP {response.status_code}", response.status_code)
        return response.content, response.headers.get("content-type", "image/png")
