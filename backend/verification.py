"""E-posta doğrulama: tek kullanımlık, 48 saat geçerli bağlantı."""

from contextlib import closing
import hashlib
import logging
import os
import secrets
import smtplib
import time
from typing import Any, Dict, Optional

try:
    from backend.database import get_connection
    from backend.mailer import is_mail_configured, send_mail
    from backend.security import is_production
except ImportError:
    from database import get_connection
    from mailer import is_mail_configured, send_mail
    from security import is_production

VERIFY_SECONDS = 48 * 60 * 60
logger = logging.getLogger("uvicorn.error")


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def get_site_url() -> str:
    # İstek başlığındaki adrese güvenilmez; bağlantı başka siteye yönlendirilebilir
    return os.getenv("SITE_URL", "").strip().rstrip("/") or ("" if is_production() else "http://127.0.0.1:8000")


def is_verification_available() -> bool:
    return not is_production() or bool(is_mail_configured() and get_site_url())


def create_verify_token(user_id: int) -> str:
    now = int(time.time())
    token = secrets.token_urlsafe(32)
    with closing(get_connection()) as conn:
        conn.execute("DELETE FROM email_verifications WHERE user_id = ? OR expires_at <= ?;", (user_id, now))
        conn.execute(
            "INSERT INTO email_verifications (token_hash, user_id, expires_at) VALUES (?, ?, ?);",
            (_hash(token), user_id, now + VERIFY_SECONDS),
        )
        conn.commit()
    return token


def consume_verify_token(token: str) -> bool:
    with closing(get_connection()) as conn:
        row = conn.execute(
            "SELECT user_id FROM email_verifications WHERE token_hash = ? AND expires_at > ?;",
            (_hash(token), int(time.time())),
        ).fetchone()
        if row is None:
            return False
        conn.execute("DELETE FROM email_verifications WHERE token_hash = ?;", (_hash(token),))
        conn.execute("UPDATE users SET email_verified = 1 WHERE id = ?;", (row["user_id"],))
        conn.commit()
    return True


def mark_verified(user_id: Optional[int]) -> None:
    """Şifre yenileme bağlantısı da e-postanın sahibine gittiği için adresi doğrular."""
    with closing(get_connection()) as conn:
        conn.execute("UPDATE users SET email_verified = 1 WHERE id = ?;", (user_id,))
        conn.commit()


def send_verification(user: Dict[str, Any]) -> None:
    if not is_verification_available():
        return
    link = f"{get_site_url()}/account.html#dogrula={create_verify_token(user['id'])}"
    if not is_mail_configured():
        logger.warning("E-posta ayarlı değil (yalnızca geliştirme). Doğrulama bağlantısı: %s", link)
        return
    try:
        send_mail(
            user["email"],
            "Kokunu Bul e-posta adresini doğrula",
            f"Merhaba,\n\nE-posta adresini doğrulamak için 48 saat içinde şu bağlantıyı aç:\n{link}\n\n"
            "Bu hesabı sen açmadıysan bu e-postayı yok sayabilirsin.\n\nKokunu Bul",
        )
    except (OSError, smtplib.SMTPException) as exc:
        logger.error("Doğrulama e-postası gönderilemedi: %s", exc.__class__.__name__)
