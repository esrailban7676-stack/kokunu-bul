"""Eski sürümde eklenen örnek yorumları veritabanından temizler. Yeni örnek yorum eklenmez."""

from contextlib import closing
import json
from pathlib import Path
from typing import Any, Dict, List

try:
    from backend.database import get_connection, invalidate_perfume_cache
except ImportError:
    from database import get_connection, invalidate_perfume_cache

SAMPLE_FILE = Path(__file__).resolve().parent.parent / "data" / "reviews_seed.json"


def load_sample_reviews() -> List[Dict[str, Any]]:
    with SAMPLE_FILE.open("r", encoding="utf-8") as file:
        return json.load(file)


def remove_sample_reviews() -> int:
    """Yalnızca üyesiz ve adı, tarihi ve metni örnekle birebir aynı olan yorumları siler."""
    removed = 0
    with closing(get_connection()) as conn:
        for item in load_sample_reviews():
            cursor = conn.execute(
                """
                DELETE FROM reviews
                WHERE user_id IS NULL AND author_name = ? AND created_at = ? AND comment = ?;
                """,
                (item["author_name"], item["created_at"], item["comment"]),
            )
            removed += cursor.rowcount
        conn.commit()
    if removed:
        invalidate_perfume_cache()
    return removed
