"""Lightweight in-memory perfume catalog cache and static asset Cache-Control headers."""

import copy
import mimetypes
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.responses import Response

IMMUTABLE_EXTS = {".webp", ".png", ".jpg", ".jpeg", ".svg", ".ico", ".woff2"}
STATIC_CODE_EXTS = {".css", ".js"}
HTML_EXTS = {".html", ".htm"}
mimetypes.add_type("application/vnd.android.package-archive", ".apk")  # Android telefonda doğrudan inip açılır


def get_static_cache_control(path: str) -> str:
    """Return an appropriate Cache-Control header value for static frontend assets."""
    normalized = path.strip().lower()
    suffix = Path(normalized).suffix
    if suffix in IMMUTABLE_EXTS:
        return "public, max-age=604800, immutable"
    if suffix in STATIC_CODE_EXTS:
        return "public, max-age=86400"
    if not suffix or suffix in HTML_EXTS or normalized.endswith("robots.txt"):
        return "public, max-age=300, must-revalidate"
    return "public, max-age=3600"


class PerfumeCatalogCache:
    """Bounded in-memory TTL cache for frequently queried perfume catalog listings."""

    def __init__(self, ttl_seconds: int = 120, max_entries: int = 64) -> None:
        self.ttl_seconds = ttl_seconds
        self.max_entries = max_entries
        self._store: Dict[Tuple[Any, ...], Tuple[float, List[Dict[str, Any]]]] = {}
        self.hits = 0
        self.misses = 0

    def get(self, key: Tuple[Any, ...]) -> Optional[List[Dict[str, Any]]]:
        entry = self._store.get(key)
        if not entry:
            self.misses += 1
            return None
        expires_at, items = entry
        if time.monotonic() >= expires_at:
            self._store.pop(key, None)
            self.misses += 1
            return None
        self.hits += 1
        return copy.deepcopy(items)

    def set(self, key: Tuple[Any, ...], items: List[Dict[str, Any]]) -> None:
        now = time.monotonic()
        if len(self._store) >= self.max_entries:
            for expired_key in [k for k, v in self._store.items() if now >= v[0]]:
                self._store.pop(expired_key, None)
            if len(self._store) >= self.max_entries:
                self._store.pop(next(iter(self._store)), None)
        self._store[key] = (now + self.ttl_seconds, copy.deepcopy(items))

    def invalidate(self) -> None:
        self._store.clear()

    def reset_stats(self) -> None:
        self.hits = 0
        self.misses = 0


perfume_cache = PerfumeCatalogCache()


class CachedStaticFiles(StaticFiles):
    """StaticFiles mount with Cache-Control headers and custom Turkish 404 responses."""

    async def get_response(self, path: str, scope: Dict[str, Any]) -> Response:
        clean_path = path.replace("\\", "/").lstrip("/")
        if clean_path == "api" or clean_path.startswith("api/"):
            return JSONResponse(
                status_code=404,
                content={"detail": "İstenen API kaynağı bulunamadı."},
                headers={"Cache-Control": "no-store"},
            )
        try:
            response = await super().get_response(path, scope)
            if response.status_code == 200 and "cache-control" not in response.headers:
                response.headers["Cache-Control"] = get_static_cache_control(path)
            elif response.status_code == 404:
                response.headers["Cache-Control"] = "no-store"
            return response
        except StarletteHTTPException as exc:
            if exc.status_code != 404:
                raise
            not_found_file = Path(self.directory) / "404.html" if self.directory else None
            if not_found_file and not_found_file.is_file():
                return FileResponse(
                    not_found_file,
                    status_code=404,
                    headers={"Cache-Control": "no-store"},
                )
            raise
