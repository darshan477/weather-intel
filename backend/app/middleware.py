"""Request rate limiting and security headers (single-instance, in-memory)."""

from __future__ import annotations

import time
from collections import defaultdict, deque

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

from .config import get_settings

settings = get_settings()


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, limit_per_minute: int | None = None) -> None:
        super().__init__(app)
        self.limit = limit_per_minute or settings.rate_limit_per_minute
        self.hits: dict[str, deque[float]] = defaultdict(deque)
        self._last_cleanup = time.time()

    async def dispatch(self, request: Request, call_next):
        if request.method == "OPTIONS" or request.url.path in {"/health", "/"}:
            return await call_next(request)

        forwarded = request.headers.get("x-forwarded-for", "")
        client = forwarded.split(",")[0].strip() or (request.client.host if request.client else "unknown")
        now = time.time()
        window = self.hits[client]
        while window and window[0] < now - 60:
            window.popleft()

        if len(window) >= self.limit:
            retry = max(1, int(60 - (now - window[0])))
            return JSONResponse(
                status_code=429,
                content={
                    "error": {
                        "code": "rate_limited",
                        "message": f"Too many requests. Retry in {retry}s.",
                    }
                },
                headers={"Retry-After": str(retry)},
            )
        window.append(now)

        if now - self._last_cleanup > 300:
            for key in [k for k, v in self.hits.items() if not v or v[-1] < now - 120]:
                self.hits.pop(key, None)
            self._last_cleanup = now

        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(self.limit)
        response.headers["X-RateLimit-Remaining"] = str(max(0, self.limit - len(window)))
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response
