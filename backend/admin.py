"""Yönetici paneli: yorum denetimi, parfüm ekleme ve düzenleme."""

from contextlib import closing
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

try:
    from backend.admin_photos import read_webp, store_photo
    from backend.auth import account_rate_limiter, current_user, no_store, require_same_origin
    from backend.contact import delete_message, list_messages
    from backend.database import get_connection, invalidate_perfume_cache
    from backend.security import CONTROL_CHAR_RE
    from backend.telemetry import load_stats
except ImportError:
    from admin_photos import read_webp, store_photo
    from auth import account_rate_limiter, current_user, no_store, require_same_origin
    from contact import delete_message, list_messages
    from database import get_connection, invalidate_perfume_cache
    from security import CONTROL_CHAR_RE
    from telemetry import load_stats

IMAGE_DIR = Path(__file__).resolve().parent.parent / "frontend" / "assets" / "perfumes"
IMAGE_PREFIX = "/assets/perfumes/"
PAGE_SIZE = 20

Tag = Literal["gül", "yasemin", "lavanta", "vanilya", "narenciye", "odunsu",
              "pudralı", "amber", "deniz", "misk", "baharatlı", "meyveli"]
Season = Literal["ilkbahar", "yaz", "sonbahar", "kış"]
Occasion = Literal["günlük", "ofis", "özel", "gece"]
Skin = Literal["kuru", "karma", "yağlı"]
LIST_FIELDS = ("floral_tags", "seasons", "occasions", "skin_types")


def require_admin(user: Dict[str, Any] = Depends(current_user)) -> Dict[str, Any]:
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Bu sayfa yalnızca yöneticiye açık.")
    return user


router = APIRouter(
    prefix="/api/admin",
    dependencies=[
        Depends(require_same_origin), Depends(no_store),
        Depends(account_rate_limiter), Depends(require_admin),
    ],
)


def list_images() -> List[str]:
    return sorted(f"{IMAGE_PREFIX}{path.relative_to(IMAGE_DIR).as_posix()}" for path in IMAGE_DIR.rglob("*.webp"))


class PerfumeInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(max_length=80)
    brand: str = Field(max_length=80)
    gender_style: Literal["kadın", "erkek", "unisex"]
    top_notes: str = Field(max_length=200)
    heart_notes: str = Field(max_length=200)
    base_notes: str = Field(max_length=200)
    floral_tags: List[Tag] = Field(min_length=1, max_length=5)
    seasons: List[Season] = Field(min_length=1, max_length=4)
    occasions: List[Occasion] = Field(min_length=1, max_length=4)
    skin_types: List[Skin] = Field(min_length=1, max_length=3)
    price_tier: Literal["ekonomik", "orta", "lüks"]
    longevity_score: int = Field(ge=1, le=5)
    sillage_score: int = Field(ge=1, le=5)
    top_pct: int = Field(ge=5, le=80)
    heart_pct: int = Field(ge=5, le=80)
    base_pct: int = Field(ge=5, le=80)
    concentration: Literal["EDT", "EDP", "Extrait"]
    description: str = Field(max_length=400)
    image_url: str = Field(max_length=120)
    known_as: str = Field(default="", max_length=120)

    @field_validator("name", "brand", "top_notes", "heart_notes", "base_notes", "description")
    @classmethod
    def _required_text(cls, value: str) -> str:
        cleaned = CONTROL_CHAR_RE.sub("", value).strip()
        if len(cleaned) < 2:
            raise ValueError("Bu alan boş bırakılamaz.")
        return cleaned

    @field_validator("known_as")
    @classmethod
    def _optional_text(cls, value: str) -> str:
        return CONTROL_CHAR_RE.sub("", value).strip()

    @field_validator("floral_tags", "seasons", "occasions", "skin_types")
    @classmethod
    def _unique(cls, values: list) -> list:
        return list(dict.fromkeys(values))

    @field_validator("image_url")
    @classmethod
    def _known_image(cls, value: str) -> str:
        if value not in list_images():
            raise ValueError("Görsel listeden seçilmelidir.")
        return value

    @model_validator(mode="after")
    def _percentages(self) -> "PerfumeInput":
        if self.top_pct + self.heart_pct + self.base_pct != 100:
            raise ValueError("Nota yüzdelerinin toplamı 100 olmalıdır.")
        return self


class HiddenInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    hidden: bool


def save_perfume(values: Dict[str, Any], perfume_id: Optional[int] = None) -> Optional[int]:
    """Parfümü ekler ya da günceller. Güncellenecek kayıt yoksa None döner."""
    row = {key: ",".join(val) if key in LIST_FIELDS else val for key, val in values.items()}
    columns = list(row)  # Adlar PerfumeInput alanlarından gelir, kullanıcı girdisi değildir
    with closing(get_connection()) as conn:
        if perfume_id is None:
            marks = ", ".join("?" for _ in columns)
            cursor = conn.execute(
                f"INSERT INTO perfumes ({', '.join(columns)}, locked) VALUES ({marks}, 1);", list(row.values())
            )
            saved_id = cursor.lastrowid
        else:
            assignments = ", ".join(f"{column} = ?" for column in columns)
            cursor = conn.execute(
                f"""
                UPDATE perfumes
                SET seed_key = COALESCE(seed_key, name || '|' || brand), locked = 1, {assignments}
                WHERE id = ?;
                """,
                [*row.values(), perfume_id],
            )
            saved_id = perfume_id if cursor.rowcount else None
        conn.commit()
    invalidate_perfume_cache()
    return saved_id


def list_all_reviews(page: int) -> Dict[str, Any]:
    with closing(get_connection()) as conn:
        total = conn.execute("SELECT COUNT(*) AS c FROM reviews;").fetchone()["c"]
        rows = conn.execute(
            """
            SELECT r.id, r.author_name, r.rating, r.comment, r.created_at, r.hidden, p.name AS perfume_name
            FROM reviews r JOIN perfumes p ON p.id = r.perfume_id
            ORDER BY r.created_at DESC, r.id DESC LIMIT ? OFFSET ?;
            """,
            (PAGE_SIZE, (page - 1) * PAGE_SIZE),
        ).fetchall()
    items = [
        {**dict(row), "hidden": bool(row["hidden"])} for row in rows
    ]
    return {"items": items, "page": page, "has_next": page * PAGE_SIZE < total, "total": total}


def set_review_hidden(review_id: int, hidden: bool) -> bool:
    """Yorumu silmez, gizler: yanlışlıkla kaldırılan geri alınabilir ve örnek yorum yeniden eklenmez."""
    with closing(get_connection()) as conn:
        cursor = conn.execute("UPDATE reviews SET hidden = ? WHERE id = ?;", (int(hidden), review_id))
        conn.commit()
    invalidate_perfume_cache()
    return cursor.rowcount > 0


def _save(payload: PerfumeInput, perfume_id: Optional[int] = None) -> dict:
    try:
        saved_id = save_perfume(payload.model_dump(), perfume_id)
    except sqlite3.IntegrityError as exc:
        raise HTTPException(status_code=409, detail="Bu marka ve isimde bir parfüm zaten var.") from exc
    if saved_id is None:
        raise HTTPException(status_code=404, detail="Parfüm bulunamadı.")
    return {"id": saved_id}


@router.get("/images")
def get_images() -> dict:
    return {"items": list_images()}


@router.post("/perfumes", status_code=201)
def post_perfume(payload: PerfumeInput) -> dict:
    return _save(payload)


@router.put("/perfumes/{perfume_id}")
def put_perfume(perfume_id: int, payload: PerfumeInput) -> dict:
    return _save(payload, perfume_id)


@router.post("/perfumes/{perfume_id}/photo")
async def post_photo(perfume_id: int, request: Request) -> dict:
    image_url = store_photo(perfume_id, await read_webp(request))
    if image_url is None:
        raise HTTPException(status_code=404, detail="Parfüm bulunamadı.")
    return {"image_url": image_url}


@router.get("/reviews")
def get_reviews(page: int = Query(default=1, ge=1, le=5000)) -> dict:
    return list_all_reviews(page)


@router.put("/reviews/{review_id}")
def put_review_hidden(review_id: int, payload: HiddenInput) -> dict:
    if not set_review_hidden(review_id, payload.hidden):
        raise HTTPException(status_code=404, detail="Yorum bulunamadı.")
    return {"hidden": payload.hidden}


@router.get("/stats")
def get_stats() -> dict:
    return load_stats()


@router.get("/messages")
def get_messages() -> dict:
    return {"items": list_messages()}


@router.delete("/messages/{message_id}")
def remove_message(message_id: int) -> dict:
    if not delete_message(message_id):
        raise HTTPException(status_code=404, detail="Mesaj bulunamadı.")
    return {"items": list_messages()}
