"""İletişim formu ve sitenin künye bilgileri."""

from contextlib import closing
import logging
import os
import smtplib
from typing import Any, Dict

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator

try:
    from backend.auth import _parse_email, no_store, require_same_origin
    from backend.database import get_connection
    from backend.mailer import is_mail_configured, send_mail
    from backend.security import InMemoryRateLimiter, sanitize_text
except ImportError:
    from auth import _parse_email, no_store, require_same_origin
    from database import get_connection
    from mailer import is_mail_configured, send_mail
    from security import InMemoryRateLimiter, sanitize_text

logger = logging.getLogger("uvicorn.error")
contact_rate_limiter = InMemoryRateLimiter(max_requests=3, window_seconds=10 * 60)
router = APIRouter(prefix="/api", dependencies=[Depends(require_same_origin), Depends(no_store)])


class ContactRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str
    email: str = Field(max_length=254)
    message: str
    website: str = Field(default="", max_length=200)

    @field_validator("name")
    @classmethod
    def _name(cls, value: str) -> str:
        return " ".join(sanitize_text(value, min_length=2, max_length=60).split())

    @field_validator("message")
    @classmethod
    def _message(cls, value: str) -> str:
        return sanitize_text(value, min_length=10, max_length=2000)


def _forward(name: str, email: str, message: str) -> None:
    target = os.getenv("CONTACT_EMAIL", "").strip()
    if not (target and is_mail_configured()):
        return
    try:
        send_mail(target, "Kokunu Bul iletişim formu", f"Ad: {name}\nE-posta: {email}\n\n{message}")
    except (OSError, smtplib.SMTPException) as exc:
        logger.error("İletişim e-postası gönderilemedi: %s", exc.__class__.__name__)


def list_messages() -> list:
    with closing(get_connection()) as conn:
        rows = conn.execute("SELECT * FROM contact_messages ORDER BY id DESC LIMIT 100;").fetchall()
    return [dict(row) for row in rows]


def delete_message(message_id: int) -> bool:
    with closing(get_connection()) as conn:
        cursor = conn.execute("DELETE FROM contact_messages WHERE id = ?;", (message_id,))
        conn.commit()
    return cursor.rowcount > 0


@router.get("/site-bilgisi")
def site_info() -> Dict[str, Any]:
    """Gizlilik ve iletişim sayfalarında gösterilir. Değerler .env dosyasından gelir."""
    return {"owner": os.getenv("SITE_OWNER", "").strip(), "email": os.getenv("CONTACT_EMAIL", "").strip()}


@router.post("/iletisim", status_code=201, dependencies=[Depends(contact_rate_limiter)])
def post_contact(payload: ContactRequest, tasks: BackgroundTasks) -> dict:
    email = _parse_email(payload.email)
    if payload.website.strip():
        return {"status": "ok"}  # Bot tuzağı: sessizce yok sayılır
    if "\n" in payload.name:
        raise HTTPException(status_code=422, detail="Adını tek satırda yaz.")
    with closing(get_connection()) as conn:
        conn.execute(
            "INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?);",
            (payload.name, email, payload.message),
        )
        conn.commit()
    tasks.add_task(_forward, payload.name, email, payload.message)
    return {"status": "ok"}
