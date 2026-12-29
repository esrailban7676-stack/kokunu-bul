import ipaddress
import os
import re
import time
from collections import defaultdict, deque
from typing import Deque, Dict, List

from fastapi import HTTPException, Request
from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

MAX_TRACKED_CLIENTS = 5000
CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")

def is_production() -> bool:
    """Return True when APP_ENV is configured for production."""
    return os.getenv("APP_ENV", "development").strip().lower() == "production"


def build_csp() -> str:
    """Build Content-Security-Policy appropriate for current runtime environment."""
    leaflet = "https://unpkg.com/leaflet@1.9.4/dist/"  # unpkg'nin tamamına değil, yalnızca harita kitaplığına izin
    connect_src = "'self'" if is_production() else "'self' http://127.0.0.1:8000 http://localhost:8000"
    return (
        "default-src 'self'; "
        f"script-src 'self' {leaflet}; "
        f"style-src 'self' https://fonts.googleapis.com {leaflet}; "
        "font-src 'self' https://fonts.gstatic.com; "
        f"img-src 'self' data: blob: https://tile.openstreetmap.org {leaflet}; "
        f"connect-src {connect_src}; "
        "object-src 'none'; "
        "base-uri 'self'; "
        "form-action 'self'; "
        "frame-ancestors 'none'"
        + ("; upgrade-insecure-requests" if is_production() else "")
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
                headers["Cross-Origin-Opener-Policy"] = "same-origin"
                headers["Cross-Origin-Resource-Policy"] = "same-origin"
                headers["Content-Security-Policy"] = build_csp()
                if is_production():
                    headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
            await send(message)

        await self.app(scope, receive, send_with_headers)


def get_client_ip(request: Request) -> str:
    """İsteği gönderenin adresi. Vekil başlıklarına yalnızca TRUST_PROXY_HEADERS açıkken bakılır.

    X-Forwarded-For'un solundaki adresleri istemci kendisi yazabilir; bu yüzden vekilin eklediği
    sağdaki adres kullanılır. CLIENT_IP_HEADER verilirse (Render'da CF-Connecting-IP) önce o okunur.
    """
    if os.getenv("TRUST_PROXY_HEADERS", "false").strip().lower() == "true":
        header = os.getenv("CLIENT_IP_HEADER", "").strip()
        if header and request.headers.get(header, "").strip():
            return request.headers[header].strip()
        hops = [part.strip() for part in request.headers.get("x-forwarded-for", "").split(",") if part.strip()]
        try:
            proxies = max(1, int(os.getenv("TRUSTED_PROXY_COUNT", "1")))
        except ValueError:
            proxies = 1
        if hops:
            return hops[-min(proxies, len(hops))]
    return request.client.host if request.client else "unknown"


def rate_limit_key(address: str) -> str:
    """IPv6'da tek bağlantının milyarlarca adresi olabilir; sınır adrese değil /64 ağına uygulanır."""
    try:
        parsed = ipaddress.ip_address(address)
    except ValueError:
        return address
    if parsed.version == 6:
        if parsed.ipv4_mapped:
            return str(parsed.ipv4_mapped)
        return str(ipaddress.ip_network(f"{parsed}/64", strict=False)) if not parsed.scope_id else address
    return address


class InMemoryRateLimiter:
    """Simple sliding-window rate limiter keyed by client IP."""

    def __init__(self, max_requests: int = 60, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)

    def check(self, client_key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        if len(self._hits) > MAX_TRACKED_CLIENTS:
            # Süresi dolan kayıtlar bellekte birikmesin
            self._hits = defaultdict(deque, {k: v for k, v in self._hits.items() if v and v[-1] >= cutoff})
        timestamps = self._hits[client_key]

        while timestamps and timestamps[0] < cutoff:
            timestamps.popleft()

        if len(timestamps) >= self.max_requests:
            raise HTTPException(
                status_code=429,
                detail="Çok fazla istek gönderdin. Kısa süre sonra tekrar dene.",
            )

        timestamps.append(now)

    def reset(self) -> None:
        self._hits.clear()

    def __call__(self, request: Request) -> None:
        self.check(rate_limit_key(get_client_ip(request)))


def sanitize_text(
    value: str,
    min_length: int = 1,
    max_length: int = 500,
) -> str:
    """Boşlukları ve denetim karakterlerini temizler, uzunluğu denetler.

    Metin yazıldığı gibi saklanır. XSS koruması gösterimdedir: arayüz yalnızca textContent kullanır,
    sunucuda üretilen sayfalar html.escape uygular.
    """
    if not isinstance(value, str):
        raise ValueError("Metin değeri geçersiz.")

    cleaned = CONTROL_CHAR_RE.sub("", value).strip()
    if len(cleaned) < min_length:
        raise ValueError(f"Metin en az {min_length} karakter olmalıdır.")
    if len(cleaned) > max_length:
        raise ValueError(f"Metin en fazla {max_length} karakter olabilir.")

    return cleaned


def validate_rating(score: int, min_value: int = 1, max_value: int = 5) -> int:
    """Ensure rating scores stay within the allowed integer range."""
    if not isinstance(score, int) or isinstance(score, bool):
        raise ValueError("Puan tam sayı olmalıdır.")
    if score < min_value or score > max_value:
        raise ValueError(f"Puan {min_value} ile {max_value} arasında olmalıdır.")
    return score
