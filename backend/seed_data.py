from contextlib import closing
import json
from pathlib import Path
from typing import Any, Dict, List

try:
    from backend.database import get_connection, init_db, invalidate_perfume_cache
except ImportError:
    from database import get_connection, init_db, invalidate_perfume_cache

DATA_FILE = Path(__file__).resolve().parent.parent / "data" / "perfumes.json"


def load_seed_perfumes() -> List[Dict[str, Any]]:
    """Load initial perfume catalog from data/perfumes.json."""
    with DATA_FILE.open("r", encoding="utf-8") as file:
        return json.load(file)


def seed_perfumes() -> int:
    """Insert new perfumes and sync curated image URLs idempotently using parameterized SQL."""
    perfumes = load_seed_perfumes()
    inserted = 0
    updated_images = 0

    with closing(get_connection()) as conn:
        for item in perfumes:
            existing = conn.execute(
                "SELECT id, image_url FROM perfumes WHERE name = ? AND brand = ? LIMIT 1;",
                (item["name"], item["brand"]),
            ).fetchone()
            if existing is not None:
                if existing["image_url"] != item["image_url"]:
                    conn.execute(
                        "UPDATE perfumes SET image_url = ? WHERE id = ?;",
                        (item["image_url"], existing["id"]),
                    )
                    updated_images += 1
                continue

            cursor = conn.execute(
                """
                INSERT INTO perfumes (
                    name, brand, gender_style,
                    top_notes, heart_notes, base_notes,
                    floral_tags, seasons, occasions, skin_types,
                    price_tier, longevity_score, sillage_score,
                    description, image_url
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
                """,
                (
                    item["name"],
                    item["brand"],
                    item["gender_style"],
                    item["top_notes"],
                    item["heart_notes"],
                    item["base_notes"],
                    item["floral_tags"],
                    item["seasons"],
                    item["occasions"],
                    item["skin_types"],
                    item["price_tier"],
                    int(item["longevity_score"]),
                    int(item["sillage_score"]),
                    item["description"],
                    item["image_url"],
                ),
            )
            if cursor.rowcount > 0:
                inserted += 1
        conn.commit()

    if inserted > 0 or updated_images > 0:
        invalidate_perfume_cache()
    return inserted


if __name__ == "__main__":
    init_db()
    added = seed_perfumes()
    print(f"Veritabanı hazır. Eklenen yeni parfüm sayısı: {added}")
