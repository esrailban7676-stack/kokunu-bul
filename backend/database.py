from contextlib import closing
import os
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional

try:
    from backend.cache import perfume_cache
except ImportError:
    from cache import perfume_cache

BASE_DIR = Path(__file__).resolve().parent.parent


def invalidate_perfume_cache() -> None:
    """Clear cached perfume catalog responses after data or review mutations."""
    perfume_cache.invalidate()


def resolve_db_path() -> Path:
    """Resolve SQLite database path from DATABASE_URL safely."""
    raw_url = os.getenv("DATABASE_URL", "sqlite:///./kokunu_bul.db").strip()
    if raw_url.startswith("sqlite:///"):
        raw_path = raw_url[len("sqlite:///") :]
    else:
        raw_path = raw_url

    db_path = Path(raw_path)
    if not db_path.is_absolute():
        db_path = (BASE_DIR / db_path).resolve()

    db_path.parent.mkdir(parents=True, exist_ok=True)
    return db_path


def get_connection() -> sqlite3.Connection:
    """Create a parameterized-query ready SQLite connection."""
    conn = sqlite3.connect(resolve_db_path())
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    """Initialize core database tables and performance indexes."""
    with closing(get_connection()) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS perfumes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                brand TEXT NOT NULL,
                gender_style TEXT NOT NULL,
                top_notes TEXT NOT NULL,
                heart_notes TEXT NOT NULL,
                base_notes TEXT NOT NULL,
                floral_tags TEXT NOT NULL,
                seasons TEXT NOT NULL,
                occasions TEXT NOT NULL,
                skin_types TEXT NOT NULL,
                price_tier TEXT NOT NULL,
                longevity_score INTEGER NOT NULL CHECK (longevity_score BETWEEN 1 AND 5),
                sillage_score INTEGER NOT NULL CHECK (sillage_score BETWEEN 1 AND 5),
                description TEXT NOT NULL,
                image_url TEXT NOT NULL,
                UNIQUE (name, brand)
            );
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_perfumes_gender_style ON perfumes(gender_style);"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_perfumes_seasons ON perfumes(seasons);"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_perfumes_floral_tags ON perfumes(floral_tags);"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_perfumes_price_tier ON perfumes(price_tier);"
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS reviews (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                perfume_id INTEGER NOT NULL,
                author_name TEXT NOT NULL,
                rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
                longevity_rating INTEGER NOT NULL CHECK (longevity_rating BETWEEN 1 AND 5),
                sillage_rating INTEGER NOT NULL CHECK (sillage_rating BETWEEN 1 AND 5),
                skin_type TEXT NOT NULL CHECK (skin_type IN ('kuru', 'karma', 'yağlı')),
                comment TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
                FOREIGN KEY (perfume_id) REFERENCES perfumes(id) ON DELETE CASCADE
            );
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_reviews_perfume_id ON reviews(perfume_id);"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_reviews_perfume_skin ON reviews(perfume_id, skin_type);"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_reviews_perfume_created ON reviews(perfume_id, created_at DESC);"
        )
        conn.commit()


def _row_to_perfume(row: sqlite3.Row) -> Dict[str, Any]:
    keys = set(row.keys())
    return {
        "id": row["id"],
        "name": row["name"],
        "brand": row["brand"],
        "gender_style": row["gender_style"],
        "top_notes": row["top_notes"],
        "heart_notes": row["heart_notes"],
        "base_notes": row["base_notes"],
        "floral_tags": [tag.strip() for tag in row["floral_tags"].split(",") if tag.strip()],
        "seasons": [s.strip() for s in row["seasons"].split(",") if s.strip()],
        "occasions": [o.strip() for o in row["occasions"].split(",") if o.strip()],
        "skin_types": [st.strip() for st in row["skin_types"].split(",") if st.strip()],
        "price_tier": row["price_tier"],
        "longevity_score": row["longevity_score"],
        "sillage_score": row["sillage_score"],
        "description": row["description"],
        "image_url": row["image_url"],
        "review_count": int(row["review_count"]) if "review_count" in keys else 0,
        "average_rating": round(float(row["average_rating"]), 1) if "average_rating" in keys else 0.0,
        "average_longevity": round(float(row["average_longevity"]), 1) if "average_longevity" in keys else 0.0,
        "average_sillage": round(float(row["average_sillage"]), 1) if "average_sillage" in keys else 0.0,
    }


def get_perfume_count() -> int:
    with closing(get_connection()) as conn:
        row = conn.execute("SELECT COUNT(*) AS total FROM perfumes;").fetchone()
        return int(row["total"]) if row else 0


def perfume_exists(perfume_id: int) -> bool:
    with closing(get_connection()) as conn:
        row = conn.execute(
            "SELECT 1 FROM perfumes WHERE id = ? LIMIT 1;",
            (perfume_id,),
        ).fetchone()
        return row is not None


def list_perfumes(
    limit: Optional[int] = None,
    gender_style: Optional[str] = None,
    price_tier: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """List perfumes with dynamic review averages using cache and parameterized SQL."""
    cache_key = (str(resolve_db_path()), limit, gender_style, price_tier)
    cached = perfume_cache.get(cache_key)
    if cached is not None:
        return cached

    query = """
        SELECT
            p.*,
            COALESCE(r.review_count, 0) AS review_count,
            COALESCE(r.average_rating, 0.0) AS average_rating,
            COALESCE(r.average_longevity, 0.0) AS average_longevity,
            COALESCE(r.average_sillage, 0.0) AS average_sillage
        FROM perfumes p
        LEFT JOIN (
            SELECT
                perfume_id,
                COUNT(*) AS review_count,
                AVG(rating) AS average_rating,
                AVG(longevity_rating) AS average_longevity,
                AVG(sillage_rating) AS average_sillage
            FROM reviews
            GROUP BY perfume_id
        ) r ON r.perfume_id = p.id
        WHERE 1 = 1
    """
    params: List[Any] = []

    if gender_style:
        query += " AND p.gender_style = ?"
        params.append(gender_style)

    if price_tier:
        query += " AND p.price_tier = ?"
        params.append(price_tier)

    query += " ORDER BY p.id ASC"

    if limit is not None:
        query += " LIMIT ?"
        params.append(limit)

    with closing(get_connection()) as conn:
        rows = conn.execute(query, params).fetchall()
        items = [_row_to_perfume(row) for row in rows]
        perfume_cache.set(cache_key, items)
        return items
