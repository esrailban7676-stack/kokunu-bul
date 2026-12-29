"""Kişisel veri içermeyen kullanım sayaçları ve hata kaydı. Çerez, IP veya kullanıcı kimliği saklanmaz."""

from contextlib import closing
from datetime import datetime, timedelta, timezone
import logging
import re
import sqlite3
import traceback
from typing import Any, Dict, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field

try:
    from backend.auth import require_same_origin
    from backend.daily_scent import turkey_today
    from backend.database import get_connection
    from backend.security import CONTROL_CHAR_RE, InMemoryRateLimiter
except ImportError:
    from auth import require_same_origin
    from daily_scent import turkey_today
    from database import get_connection
    from security import CONTROL_CHAR_RE, InMemoryRateLimiter

MAX_ERROR_ROWS = 300
KEEP_DAYS = 90
logger = logging.getLogger("kokunu_bul")
event_rate_limiter = InMemoryRateLimiter(max_requests=60, window_seconds=60)
client_error_limiter = InMemoryRateLimiter(max_requests=10, window_seconds=60)
router = APIRouter(prefix="/api", dependencies=[Depends(require_same_origin)])

EventName = Literal[
    "sayfa_ana", "sayfa_test", "sayfa_katalog", "sayfa_parfum", "sayfa_magaza", "sayfa_hediye", "sayfa_hesap",
    "test_basladi", "test_bitti", "sonuc_paylasildi", "fiyat_tiklandi",
]


class EventRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: EventName


class ClientErrorRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: str = Field(min_length=1, max_length=300)
    page: str = Field(default="", max_length=120)


def _clean(text: str, limit: int) -> str:
    """Adres sorgularını ve e-posta gibi kişisel parçaları kayda almadan önce siler."""
    text = CONTROL_CHAR_RE.sub("", text)
    text = re.sub(r"[?#][^\s]*", "", text)
    return re.sub(r"[^\s@]+@[^\s@]+", "[e-posta]", text).strip()[:limit]


def count_event(name: str) -> None:
    today = turkey_today()
    with closing(get_connection()) as conn:
        conn.execute(
            """
            INSERT INTO daily_counts (day, event, total) VALUES (?, ?, 1)
            ON CONFLICT(day, event) DO UPDATE SET total = total + 1;
            """,
            (today.isoformat(), name),
        )
        conn.execute("DELETE FROM daily_counts WHERE day < ?;", ((today - timedelta(days=KEEP_DAYS)).isoformat(),))
        conn.commit()


def record_error(source: str, page: str, message: str) -> None:
    """Aynı hata tek satırda sayılır. Kayıt başarısız olursa asıl isteği bozmaz."""
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    try:
        with closing(get_connection()) as conn:
            conn.execute(
                """
                INSERT INTO error_log (source, page, message, last_seen) VALUES (?, ?, ?, ?)
                ON CONFLICT(source, page, message) DO UPDATE SET times = times + 1, last_seen = excluded.last_seen;
                """,
                (source, _clean(page, 120), _clean(message, 300) or "bilinmeyen", now),
            )
            conn.execute(
                "DELETE FROM error_log WHERE id NOT IN (SELECT id FROM error_log ORDER BY last_seen DESC LIMIT ?);",
                (MAX_ERROR_ROWS,),
            )
            conn.commit()
    except sqlite3.Error:
        logger.error("Hata kaydı yazılamadı.")


def record_server_error(path: str, exc: BaseException) -> None:
    """Hatanın türü ve kod satırı saklanır; mesajı kişisel veri içerebileceği için saklanmaz."""
    frames = traceback.extract_tb(exc.__traceback__)
    where = f"{frames[-1].filename.replace(chr(92), '/').rsplit('/', 1)[-1]}:{frames[-1].lineno}" if frames else ""
    record_error("sunucu", path, f"{exc.__class__.__name__} {where}".strip())


def load_stats(days: int = 14) -> Dict[str, Any]:
    start = (turkey_today() - timedelta(days=days - 1)).isoformat()
    with closing(get_connection()) as conn:
        counts = conn.execute(
            "SELECT event, SUM(total) AS total FROM daily_counts WHERE day >= ? GROUP BY event ORDER BY total DESC;",
            (start,),
        ).fetchall()
        errors = conn.execute(
            "SELECT source, page, message, times, last_seen FROM error_log ORDER BY last_seen DESC LIMIT 20;"
        ).fetchall()
        members = conn.execute("SELECT COUNT(*) AS c FROM users;").fetchone()["c"]
        reviews = conn.execute("SELECT COUNT(*) AS c FROM reviews WHERE hidden = 0;").fetchone()["c"]
    return {
        "days": days, "members": members, "reviews": reviews,
        "events": [dict(row) for row in counts], "errors": [dict(row) for row in errors],
    }


@router.post("/olay", status_code=202, dependencies=[Depends(event_rate_limiter)])
def post_event(payload: EventRequest) -> dict:
    count_event(payload.name)
    return {"status": "ok"}


@router.post("/hata", status_code=202, dependencies=[Depends(client_error_limiter)])
def post_client_error(payload: ClientErrorRequest) -> dict:
    record_error("tarayici", payload.page, payload.message)
    return {"status": "ok"}
