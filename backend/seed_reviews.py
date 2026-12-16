from contextlib import closing
import json
from pathlib import Path
from typing import Any, Dict, List

try:
    from backend.database import get_connection, init_db, invalidate_perfume_cache
except ImportError:
    from database import get_connection, init_db, invalidate_perfume_cache

REVIEWS_DATA_FILE = Path(__file__).resolve().parent.parent / "data" / "reviews_seed.json"


def load_seed_reviews() -> List[Dict[str, Any]]:
    """Load initial sample reviews from data/reviews_seed.json."""
    with REVIEWS_DATA_FILE.open("r", encoding="utf-8") as file:
        return json.load(file)


def seed_reviews() -> int:
    """Seed realistic starter reviews idempotently without duplicating existing entries."""
    with closing(get_connection()) as conn:
        perfume_rows = conn.execute("SELECT id, name FROM perfumes;").fetchall()
        id_by_name = {row["name"]: row["id"] for row in perfume_rows}

        existing_rows = conn.execute(
            "SELECT perfume_id, author_name, created_at FROM reviews;"
        ).fetchall()
        existing_keys = {
            (row["perfume_id"], row["author_name"], row["created_at"])
            for row in existing_rows
        }

        inserted = 0
        for item in load_seed_reviews():
            perfume_id = id_by_name.get(item["perfume_name"])
            if not perfume_id:
                continue

            key = (perfume_id, item["author_name"], item["created_at"])
            if key in existing_keys:
                continue

            conn.execute(
                """
                INSERT INTO reviews (
                    perfume_id, author_name, rating,
                    longevity_rating, sillage_rating, skin_type,
                    comment, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);
                """,
                (
                    perfume_id,
                    item["author_name"],
                    int(item["rating"]),
                    int(item["longevity_rating"]),
                    int(item["sillage_rating"]),
                    item["skin_type"],
                    item["comment"],
                    item["created_at"],
                ),
            )
            existing_keys.add(key)
            inserted += 1

        conn.commit()
        if inserted > 0:
            invalidate_perfume_cache()
        return inserted


if __name__ == "__main__":
    init_db()
    added = seed_reviews()
    print(f"Başlangıç yorumları hazır. Eklenen yorum sayısı: {added}")
