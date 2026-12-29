"""Yönetici panelinden yüklenen gerçek şişe fotoğrafları."""

from contextlib import closing
import time
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, Request

try:
    from backend.database import get_connection, invalidate_perfume_cache
    from backend.perfume_links import slugify
except ImportError:
    from database import get_connection, invalidate_perfume_cache
    from perfume_links import slugify

PHOTO_DIR = Path(__file__).resolve().parent.parent / "frontend" / "assets" / "perfumes" / "gercek"
PHOTO_PREFIX = "/assets/perfumes/gercek/"
MAX_BYTES = 2_000_000


async def read_webp(request: Request) -> bytes:
    """Gövdeyi sınırı aşmadan okur; içerik gerçekten WebP değilse reddeder."""
    data = bytearray()
    async for chunk in request.stream():
        data.extend(chunk)
        if len(data) > MAX_BYTES:
            raise HTTPException(status_code=413, detail="Fotoğraf çok büyük. En fazla 2 MB olabilir.")
    if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        raise HTTPException(status_code=415, detail="Bu dosya fotoğraf olarak okunamadı.")
    return bytes(data)


def store_photo(perfume_id: int, data: bytes) -> Optional[str]:
    """Fotoğrafı kaydeder ve parfüme bağlar. Dosya adı her seferinde değişir; tarayıcı eskisini göstermez."""
    with closing(get_connection()) as conn:
        row = conn.execute("SELECT name, brand FROM perfumes WHERE id = ?;", (perfume_id,)).fetchone()
        if row is None:
            return None
        slug = slugify(row["brand"] + " " + row["name"])
        filename = f"{slug}-{int(time.time())}.webp"
        PHOTO_DIR.mkdir(parents=True, exist_ok=True)
        (PHOTO_DIR / filename).write_bytes(data)
        image_url = f"{PHOTO_PREFIX}{filename}"
        conn.execute(
            "UPDATE perfumes SET seed_key = COALESCE(seed_key, name || '|' || brand), locked = 1, image_url = ? WHERE id = ?;",
            (image_url, perfume_id),
        )
        conn.commit()
    invalidate_perfume_cache()
    return image_url
