"""Şifremi unuttum: tek kullanımlık, 30 dakika geçerli bağlantı."""

from contextlib import closing
import hashlib
import logging
import os
import secrets
import smtplib
import time
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

try:
    from backend import auth_store as store
    from backend.auth import (
        PASSWORD_MAX, _check_new_password, _parse_email, auth_rate_limiter, no_store, require_same_origin,
    )
    from backend.database import get_connection
    from backend.mailer import is_mail_configured, send_mail
    from backend.security import InMemoryRateLimiter, is_production
    from backend.verification import mark_verified
except ImportError:
    import auth_store as store
    from auth import (
        PASSWORD_MAX, _check_new_password, _parse_email, auth_rate_limiter, no_store, require_same_origin,
    )
    from database import get_connection
    from mailer import is_mail_configured, send_mail
    from security import InMemoryRateLimiter, is_production
    from verification import mark_verified

RESET_SECONDS = 30 * 60
logger = logging.getLogger("uvicorn.error")
reset_email_limiter = InMemoryRateLimiter(max_requests=3, window_seconds=15 * 60)
router = APIRouter(
    prefix="/api/auth",
    dependencies=[Depends(require_same_origin), Depends(no_store), Depends(auth_rate_limiter)],
)


class ForgotRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(max_length=254)


class ResetRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    token: str = Field(min_length=20, max_length=128)
    new_password: str = Field(max_length=PASSWORD_MAX)


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_reset_token(email: str) -> Optional[str]:
    """Hesap varsa yeni bağlantı anahtarı üretir; önceki bağlantılar geçersiz olur."""
    now = int(time.time())
    with closing(get_connection()) as conn:
        row = conn.execute("SELECT id FROM users WHERE email = ?;", (email,)).fetchone()
        if row is None:
            return None
        token = secrets.token_urlsafe(32)
        conn.execute("DELETE FROM password_resets WHERE user_id = ? OR expires_at <= ?;", (row["id"], now))
        conn.execute(
            "INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?);",
            (_hash(token), row["id"], now + RESET_SECONDS),
        )
        conn.commit()
    return token


def consume_reset_token(token: str) -> Optional[int]:
    """Geçerli anahtarı siler ve hesabın kimliğini döndürür; ikinci kullanımda None verir."""
    with closing(get_connection()) as conn:
        row = conn.execute(
            "SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > ?;",
            (_hash(token), int(time.time())),
        ).fetchone()
        if row is None:
            return None
        deleted = conn.execute("DELETE FROM password_resets WHERE token_hash = ?;", (_hash(token),)).rowcount
        conn.commit()
    return row["user_id"] if deleted else None


def _site_url() -> str:
    # İstek başlığındaki adrese güvenilmez; bağlantı başka siteye yönlendirilebilir
    return os.getenv("SITE_URL", "").strip().rstrip("/") or ("" if is_production() else "http://127.0.0.1:8000")


def _deliver(email: str) -> None:
    token = create_reset_token(email)
    if token is None:
        return
    link = f"{_site_url()}/account.html#sifirla={token}"
    if not is_mail_configured():
        logger.warning("E-posta ayarlı değil (yalnızca geliştirme). Şifre bağlantısı: %s", link)
        return
    try:
        send_mail(
            email,
            "Kokunu Bul şifreni yenile",
            f"Merhaba,\n\nŞifreni yenilemek için 30 dakika içinde şu bağlantıyı aç:\n{link}\n\n"
            "Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin, şifren değişmez.\n\nKokunu Bul",
        )
    except (OSError, smtplib.SMTPException) as exc:
        logger.error("Şifre e-postası gönderilemedi: %s", exc.__class__.__name__)


@router.post("/forgot")
def forgot_password(payload: ForgotRequest, tasks: BackgroundTasks) -> dict:
    email = _parse_email(payload.email)
    if is_production() and not (is_mail_configured() and _site_url()):
        raise HTTPException(status_code=503, detail="Şifre yenileme şu an kullanılamıyor.")
    reset_email_limiter.check(email)
    # Yanıt, hesap olsa da olmasa da aynıdır ve aynı sürede döner
    tasks.add_task(_deliver, email)
    return {"status": "ok"}


@router.post("/reset")
def reset_password(payload: ResetRequest) -> dict:
    _check_new_password(payload.new_password)
    user_id = consume_reset_token(payload.token)
    if user_id is None:
        raise HTTPException(status_code=400, detail="Bağlantının süresi dolmuş veya kullanılmış. Yeni bir bağlantı iste.")
    store.change_password(user_id, payload.new_password)
    mark_verified(user_id)
    return {"status": "ok"}
