import os
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional

BASE_DIR = Path(__file__).resolve().parent.parent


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
    with get_connection() as conn:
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
        conn.commit()


def _row_to_perfume(row: sqlite3.Row) -> Dict[str, Any]:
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
    }


def get_perfume_count() -> int:
    with get_connection() as conn:
        row = conn.execute("SELECT COUNT(*) AS total FROM perfumes;").fetchone()
        return int(row["total"]) if row else 0


def list_perfumes(
    limit: Optional[int] = None,
    gender_style: Optional[str] = None,
    price_tier: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """List perfumes using strictly parameterized SQL queries."""
    query = "SELECT * FROM perfumes WHERE 1 = 1"
    params: List[Any] = []

    if gender_style:
        query += " AND gender_style = ?"
        params.append(gender_style)

    if price_tier:
        query += " AND price_tier = ?"
        params.append(price_tier)

    query += " ORDER BY id ASC"

    if limit is not None:
        query += " LIMIT ?"
        params.append(limit)

    with get_connection() as conn:
        rows = conn.execute(query, params).fetchall()
        return [_row_to_perfume(row) for row in rows]
