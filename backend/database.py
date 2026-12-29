from contextlib import closing
import os
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional

try:
    from backend.auth_schema import AUTH_SCHEMA
    from backend.cache import perfume_cache
    from backend.catalog_query import build_perfumes_query, tr_lower
    from backend.perfume_links import page_url
    from backend.schema_updates import apply_schema_updates
except ImportError:
    from auth_schema import AUTH_SCHEMA
    from cache import perfume_cache
    from catalog_query import build_perfumes_query, tr_lower
    from perfume_links import page_url
    from schema_updates import apply_schema_updates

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
    conn.create_function("TR_LOWER", 1, tr_lower)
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
                top_pct INTEGER NOT NULL DEFAULT 25 CHECK (top_pct BETWEEN 5 AND 80),
                heart_pct INTEGER NOT NULL DEFAULT 40 CHECK (heart_pct BETWEEN 5 AND 80),
                base_pct INTEGER NOT NULL DEFAULT 35 CHECK (base_pct BETWEEN 5 AND 80),
                concentration TEXT NOT NULL DEFAULT 'EDP' CHECK (concentration IN ('EDT', 'EDP', 'Extrait')),
                description TEXT NOT NULL,
                image_url TEXT NOT NULL,
                known_as TEXT NOT NULL DEFAULT '',
                UNIQUE (name, brand)
            );
            """
        )
        existing_cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(perfumes);").fetchall()
        }
        migrations = {
            "top_pct": "ALTER TABLE perfumes ADD COLUMN top_pct INTEGER NOT NULL DEFAULT 25;",
            "heart_pct": "ALTER TABLE perfumes ADD COLUMN heart_pct INTEGER NOT NULL DEFAULT 40;",
            "base_pct": "ALTER TABLE perfumes ADD COLUMN base_pct INTEGER NOT NULL DEFAULT 35;",
            "concentration": "ALTER TABLE perfumes ADD COLUMN concentration TEXT NOT NULL DEFAULT 'EDP';",
            "known_as": "ALTER TABLE perfumes ADD COLUMN known_as TEXT NOT NULL DEFAULT '';",
        }
        for col_name, alter_sql in migrations.items():
            if col_name not in existing_cols:
                conn.execute(alter_sql)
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
        for statement in AUTH_SCHEMA:
            conn.execute(statement)
        apply_schema_updates(conn)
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
        "top_pct": int(row["top_pct"]) if "top_pct" in keys and row["top_pct"] is not None else 25,
        "heart_pct": int(row["heart_pct"]) if "heart_pct" in keys and row["heart_pct"] is not None else 40,
        "base_pct": int(row["base_pct"]) if "base_pct" in keys and row["base_pct"] is not None else 35,
        "concentration": row["concentration"] if "concentration" in keys and row["concentration"] else "EDP",
        "description": row["description"],
        "image_url": row["image_url"],
        "page_url": page_url(row),
        "known_as": row["known_as"],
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
    q: Optional[str] = None,
    season: Optional[str] = None,
    note: Optional[str] = None,
    min_rating: Optional[float] = None,
    sort: str = "default",
) -> List[Dict[str, Any]]:
    """List perfumes with search, filters, sorting, cache, and parameterized SQL."""
    normalized_q = q.strip() if isinstance(q, str) and q.strip() else None
    normalized_note = note.strip() if isinstance(note, str) and note.strip() else None
    cache_key = (
        str(resolve_db_path()),
        limit,
        gender_style,
        price_tier,
        normalized_q,
        season,
        normalized_note,
        min_rating,
        sort,
    )
    cached = perfume_cache.get(cache_key)
    if cached is not None:
        return cached

    query, params = build_perfumes_query(
        limit=limit,
        gender_style=gender_style,
        price_tier=price_tier,
        q=normalized_q,
        season=season,
        note=normalized_note,
        min_rating=min_rating,
        sort=sort,
    )

    with closing(get_connection()) as conn:
        rows = conn.execute(query, params).fetchall()
        items = [_row_to_perfume(row) for row in rows]
        perfume_cache.set(cache_key, items)
        return items
