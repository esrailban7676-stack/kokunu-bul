import html
import os
import re
import time
from collections import defaultdict, deque
from typing import Deque, Dict, List

from fastapi import HTTPException, Request
from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")

def is_production() -> bool:
    """Return True when APP_ENV is configured for production."""
    return os.getenv("APP_ENV", "development").strip().lower() == "production"


def build_csp() -> str:
    """Build Content-Security-Policy appropriate for current runtime environment."""
    connect_src = "'self'" if is_production() else "'self' http://127.0.0.1:8000 http://localhost:8000"
    return (
        "default-src 'self'; "
        "script-src 'self' https://unpkg.com; "
        "style-src 'self' https://fonts.googleapis.com https://unpkg.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        "img-src 'self' data: https:; "
        f"connect-src {connect_src}; "
        "base-uri 'self'; "
        "form-action 'self'; "
        "frame-ancestors 'none'"
    )


DEFAULT_CSP = build_csp()


def get_allowed_origins() -> List[str]:
    """Read and sanitize CORS allowed origins from ALLOWED_ORIGINS env var."""
    raw = os.getenv("ALLOWED_ORIGINS", "http://127.0.0.1:8000")
    origins = [
        origin.strip().rstrip("/")
        for origin in raw.split(",")
        if origin.strip() and (not is_production() or origin.strip() != "*")
    ]
    return origins or ["http://127.0.0.1:8000"]


class SecurityHeadersMiddleware:
    """Pure ASGI middleware attaching baseline HTTP security headers."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                headers["X-Content-Type-Options"] = "nosniff"
                headers["X-Frame-Options"] = "DENY"
                headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
                headers["Permissions-Policy"] = "geolocation=(self), camera=(), microphone=()"
                headers["Content-Security-Policy"] = build_csp()
                if is_production():
                    headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
            await send(message)

        await self.app(scope, receive, send_with_headers)


class InMemoryRateLimiter:
    """Simple sliding-window rate limiter keyed by client IP."""

    def __init__(self, max_requests: int = 60, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)

    def check(self, client_key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        timestamps = self._hits[client_key]

        while timestamps and timestamps[0] < cutoff:
            timestamps.popleft()

        if len(timestamps) >= self.max_requests:
            raise HTTPException(
                status_code=429,
                detail="Çok fazla istek gönderdiniz. Lütfen kısa süre sonra tekrar deneyin.",
            )

        timestamps.append(now)

    def reset(self) -> None:
        self._hits.clear()

    def __call__(self, request: Request) -> None:
        trust_proxy = os.getenv("TRUST_PROXY_HEADERS", "false").strip().lower() == "true"
        forwarded_for = request.headers.get("x-forwarded-for", "") if trust_proxy else ""
        if forwarded_for:
            client_ip = forwarded_for.split(",")[0].strip() or "unknown"
        else:
            client_ip = request.client.host if request.client else "unknown"
        self.check(client_ip)


def sanitize_text(
    value: str,
    min_length: int = 1,
    max_length: int = 500,
    quote: bool = True,
) -> str:
    """Trim, remove control characters, enforce length limits, and escape HTML."""
    if not isinstance(value, str):
        raise ValueError("Metin değeri geçersiz.")

    cleaned = CONTROL_CHAR_RE.sub("", value).strip()
    if len(cleaned) < min_length:
        raise ValueError(f"Metin en az {min_length} karakter olmalıdır.")
    if len(cleaned) > max_length:
        raise ValueError(f"Metin en fazla {max_length} karakter olabilir.")

    return html.escape(cleaned, quote=quote)


def validate_rating(score: int, min_value: int = 1, max_value: int = 5) -> int:
    """Ensure rating scores stay within the allowed integer range."""
    if not isinstance(score, int) or isinstance(score, bool):
        raise ValueError("Puan tam sayı olmalıdır.")
    if score < min_value or score > max_value:
        raise ValueError(f"Puan {min_value} ile {max_value} arasında olmalıdır.")
    return score
