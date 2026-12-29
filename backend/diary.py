"""Koku Günlüğü: üyenin hangi gün ne sıktığı, kaç saat kaldığı ve kısa notu."""

from contextlib import closing
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

try:
    from backend.auth import account_rate_limiter, current_user, no_store, require_same_origin
    from backend.daily_scent import turkey_today
    from backend.database import get_connection, perfume_exists
    from backend.security import CONTROL_CHAR_RE
except ImportError:
    from auth import account_rate_limiter, current_user, no_store, require_same_origin
    from daily_scent import turkey_today
    from database import get_connection, perfume_exists
    from security import CONTROL_CHAR_RE

MAX_ENTRIES_SHOWN = 60
router = APIRouter(
    prefix="/api/me/diary",
    dependencies=[Depends(require_same_origin), Depends(no_store), Depends(account_rate_limiter)],
)


class DiaryCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    perfume_id: int = Field(ge=1)


class DiaryUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    hours: Optional[int] = Field(default=None, ge=0, le=24)
    note: str = Field(default="", max_length=200)


def load_diary(user_id: int) -> Dict[str, Any]:
    with closing(get_connection()) as conn:
        entries = conn.execute(
            """
            SELECT d.id, d.perfume_id, d.day, d.hours, d.note, p.name, p.brand, p.image_url
            FROM diary d JOIN perfumes p ON p.id = d.perfume_id
            WHERE d.user_id = ? ORDER BY d.day DESC, d.id DESC LIMIT ?;
            """,
            (user_id, MAX_ENTRIES_SHOWN),
        ).fetchall()
        favorites = conn.execute(
            """
            SELECT p.name, COUNT(*) AS times, ROUND(AVG(d.hours), 1) AS average_hours
            FROM diary d JOIN perfumes p ON p.id = d.perfume_id
            WHERE d.user_id = ? GROUP BY d.perfume_id
            ORDER BY times DESC, MAX(d.day) DESC LIMIT 3;
            """,
            (user_id,),
        ).fetchall()
    return {"items": [dict(row) for row in entries], "most_used": [dict(row) for row in favorites]}


def add_entry(user_id: int, perfume_id: int, day: str) -> bool:
    """Aynı parfüm aynı güne ikinci kez eklenmez; eklendiyse True döner."""
    with closing(get_connection()) as conn:
        cursor = conn.execute(
            "INSERT OR IGNORE INTO diary (user_id, perfume_id, day) VALUES (?, ?, ?);",
            (user_id, perfume_id, day),
        )
        conn.commit()
    return cursor.rowcount > 0


def update_entry(user_id: int, entry_id: int, hours: Optional[int], note: str) -> bool:
    with closing(get_connection()) as conn:
        cursor = conn.execute(
            "UPDATE diary SET hours = ?, note = ? WHERE id = ? AND user_id = ?;",
            (hours, note, entry_id, user_id),
        )
        conn.commit()
    return cursor.rowcount > 0


def delete_entry(user_id: int, entry_id: int) -> bool:
    with closing(get_connection()) as conn:
        cursor = conn.execute("DELETE FROM diary WHERE id = ? AND user_id = ?;", (entry_id, user_id))
        conn.commit()
    return cursor.rowcount > 0


@router.get("")
def get_diary(user: Dict[str, Any] = Depends(current_user)) -> dict:
    return load_diary(user["id"])


@router.post("")
def post_diary(payload: DiaryCreate, user: Dict[str, Any] = Depends(current_user)) -> dict:
    if not perfume_exists(payload.perfume_id):
        raise HTTPException(status_code=404, detail="Parfüm bulunamadı.")
    return {"created": add_entry(user["id"], payload.perfume_id, turkey_today().isoformat())}


@router.put("/{entry_id}")
def put_diary(entry_id: int, payload: DiaryUpdate, user: Dict[str, Any] = Depends(current_user)) -> dict:
    note = CONTROL_CHAR_RE.sub("", payload.note).strip()
    if not update_entry(user["id"], entry_id, payload.hours, note):
        raise HTTPException(status_code=404, detail="Günlük kaydı bulunamadı.")
    return load_diary(user["id"])


@router.delete("/{entry_id}")
def remove_diary(entry_id: int, user: Dict[str, Any] = Depends(current_user)) -> dict:
    if not delete_entry(user["id"], entry_id):
        raise HTTPException(status_code=404, detail="Günlük kaydı bulunamadı.")
    return load_diary(user["id"])
