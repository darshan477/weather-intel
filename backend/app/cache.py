"""Small in-process TTL cache with per-key stampede protection.

A single Render instance serves the API, so a process-local cache is enough.
When a refresh fails we keep serving the last good value for a short grace
window and report it as stale — never invent data.
"""

from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass
from typing import Any, Awaitable, Callable, Generic, TypeVar

T = TypeVar("T")


@dataclass
class _Entry(Generic[T]):
    value: T
    expires_at: float
    stored_at: float


class TTLCache:
    def __init__(self) -> None:
        self._entries: dict[str, _Entry[Any]] = {}
        self._locks: dict[str, asyncio.Lock] = {}

    def get(self, key: str, *, allow_stale: bool = False) -> tuple[Any, bool] | None:
        entry = self._entries.get(key)
        if entry is None:
            return None
        now = time.time()
        if entry.expires_at > now:
            return entry.value, False
        if allow_stale and now - entry.expires_at < 3600:
            return entry.value, True
        return None

    def set(self, key: str, value: Any, ttl: int) -> None:
        now = time.time()
        self._entries[key] = _Entry(value=value, expires_at=now + ttl, stored_at=now)

    async def get_or_set(
        self,
        key: str,
        ttl: int,
        factory: Callable[[], Awaitable[T]],
        *,
        allow_stale: bool = True,
    ) -> tuple[T, bool]:
        hit = self.get(key)
        if hit is not None:
            return hit[0], False  # type: ignore[return-value]

        lock = self._locks.setdefault(key, asyncio.Lock())
        async with lock:
            hit = self.get(key)
            if hit is not None:
                return hit[0], False  # type: ignore[return-value]
            try:
                value = await factory()
            except Exception:
                stale = self.get(key, allow_stale=allow_stale)
                if stale is not None:
                    return stale[0], True  # type: ignore[return-value]
                raise
            self.set(key, value, ttl)
            return value, False

    def delete(self, key: str) -> None:
        self._entries.pop(key, None)

    def clear(self) -> None:
        self._entries.clear()


cache = TTLCache()
