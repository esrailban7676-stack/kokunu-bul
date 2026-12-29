"""Centralized Turkish error handlers that never leak stack traces or internal details."""

import logging
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

try:
    from backend.telemetry import record_server_error
except ImportError:
    from telemetry import record_server_error

logger = logging.getLogger("kokunu_bul")


def register_error_handlers(app: FastAPI, frontend_dir: Path) -> None:
    """Attach safe, user-friendly Turkish handlers for HTTP, validation, and 500 errors."""

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request: Request, exc: StarletteHTTPException):
        if exc.status_code == 404 and not request.url.path.startswith("/api/"):
            not_found_page = frontend_dir / "404.html"
            if not_found_page.is_file():
                return FileResponse(
                    not_found_page,
                    status_code=404,
                    headers={"Cache-Control": "no-store"},
                )

        detail = exc.detail if isinstance(exc.detail, str) else "İstek işlenemedi."
        if exc.status_code == 404 and detail == "Not Found":
            detail = "İstenen kaynak bulunamadı."
        elif exc.status_code == 405:
            detail = "Bu uç nokta için kullanılan istek yöntemi desteklenmiyor."

        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": detail},
            headers={"Cache-Control": "no-store"},
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(_request: Request, _exc: RequestValidationError):
        return JSONResponse(
            status_code=422,
            content={
                "detail": "Gönderilen bilgiler geçersiz veya eksik. Alanları kontrol edip tekrar dene."
            },
            headers={"Cache-Control": "no-store"},
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception):
        logger.error("Unhandled error on %s: %s", request.url.path, exc.__class__.__name__)
        record_server_error(request.url.path, exc)
        return JSONResponse(
            status_code=500,
            content={
                "detail": "Beklenmeyen bir sunucu hatası oluştu. Kısa süre sonra tekrar dene."
            },
            headers={"Cache-Control": "no-store"},
        )
