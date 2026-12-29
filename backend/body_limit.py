"""İstek gövdesi sınırı: dev isteklerin belleği doldurmasını önler."""

from fastapi import HTTPException
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

JSON_LIMIT = 64 * 1024
PHOTO_LIMIT = 2_100_000
TOO_LARGE = "Gönderilen veri çok büyük."


def body_limit_for(path: str) -> int:
    is_photo = path.startswith("/api/admin/perfumes/") and path.endswith("/photo")
    return PHOTO_LIMIT if is_photo else JSON_LIMIT


class BodyLimitMiddleware:
    """Önce bildirilen boyuta, sonra gerçekten gelen bayta bakar; boyutunu gizleyen istek de sınırı aşamaz."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        limit = body_limit_for(scope["path"])
        declared = dict(scope["headers"]).get(b"content-length", b"0")
        if not declared.isdigit() or int(declared) > limit:
            response = JSONResponse({"detail": TOO_LARGE}, status_code=413, headers={"Cache-Control": "no-store"})
            await response(scope, receive, send)
            return
        received = 0

        async def limited_receive() -> Message:
            nonlocal received
            message = await receive()
            received += len(message.get("body", b""))
            if received > limit:
                raise HTTPException(status_code=413, detail=TOO_LARGE)
            return message

        await self.app(scope, limited_receive, send)
