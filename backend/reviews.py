from contextlib import closing
import math
import sqlite3
from typing import Any, Dict, List, Literal, Optional

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, field_validator

try:
    from backend.database import get_connection, invalidate_perfume_cache, perfume_exists
    from backend.perfume_links import page_url
    from backend.security import sanitize_text, validate_rating
except ImportError:
    from database import get_connection, invalidate_perfume_cache, perfume_exists
    from perfume_links import page_url
    from security import sanitize_text, validate_rating

SORT_CLAUSES = {
    "newest": "created_at DESC, id DESC",
    "highest": "rating DESC, created_at DESC, id DESC",
}


class ReviewContent(BaseModel):
    """Validated scores and comment shared by new and edited reviews."""

    model_config = ConfigDict(extra="ignore")

    rating: int
    longevity_rating: int
    sillage_rating: int
    skin_type: Literal["kuru", "karma", "yağlı"]
    comment: str

    @field_validator("comment")
    @classmethod
    def validate_comment(cls, value: str) -> str:
        return sanitize_text(value, min_length=10, max_length=500)

    @field_validator("rating", "longevity_rating", "sillage_rating", mode="before")
    @classmethod
    def validate_scores(cls, value: Any) -> int:
        return validate_rating(value, min_value=1, max_value=5)


class ReviewCreate(ReviewContent):
    """Review submission payload with author name and honeypot support."""

    author_name: str
    website: Optional[str] = ""

    @field_validator("author_name")
    @classmethod
    def validate_author(cls, value: str) -> str:
        return sanitize_text(value, min_length=2, max_length=40)


def _row_to_review(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "perfume_id": row["perfume_id"],
        "author_name": row["author_name"],
        "rating": int(row["rating"]),
        "longevity_rating": int(row["longevity_rating"]),
        "sillage_rating": int(row["sillage_rating"]),
        "skin_type": row["skin_type"],
        "comment": row["comment"],
        "created_at": row["created_at"],
    }


def get_review_summary(perfume_id: int) -> Dict[str, Any]:
    """Compute aggregate review metrics for a perfume."""
    with closing(get_connection()) as conn:
        row = conn.execute(
            """
            SELECT
                COUNT(*) AS review_count,
                COALESCE(AVG(rating), 0.0) AS average_rating,
                COALESCE(AVG(longevity_rating), 0.0) AS average_longevity,
                COALESCE(AVG(sillage_rating), 0.0) AS average_sillage
            FROM reviews
            WHERE perfume_id = ? AND hidden = 0;
            """,
            (perfume_id,),
        ).fetchone()

    count = int(row["review_count"]) if row else 0
    return {
        "review_count": count,
        "average_rating": round(float(row["average_rating"]), 1) if count else 0.0,
        "average_longevity": round(float(row["average_longevity"]), 1) if count else 0.0,
        "average_sillage": round(float(row["average_sillage"]), 1) if count else 0.0,
    }


def list_latest_reviews(limit: int) -> List[Dict[str, Any]]:
    """En yeni yayındaki yorumlar; her parfümden yalnızca sonuncusu."""
    with closing(get_connection()) as conn:
        rows = conn.execute(
            """
            SELECT r.*, p.name, p.brand, p.image_url
            FROM reviews r JOIN perfumes p ON p.id = r.perfume_id
            WHERE r.hidden = 0 AND r.id IN (SELECT MAX(id) FROM reviews WHERE hidden = 0 GROUP BY perfume_id)
            ORDER BY r.created_at DESC, r.id DESC LIMIT ?;
            """,
            (limit,),
        ).fetchall()
    return [
        {
            **_row_to_review(row),
            "perfume": {
                "name": row["name"], "brand": row["brand"], "image_url": row["image_url"],
                "page_url": page_url({"id": row["perfume_id"], "name": row["name"], "brand": row["brand"]}),
            },
        }
        for row in rows
    ]


def list_perfume_reviews(
    perfume_id: int,
    page: int = 1,
    limit: int = 10,
    sort: str = "newest",
    skin_type: Optional[str] = None,
) -> Dict[str, Any]:
    """Return paginated, sorted, and optionally skin-filtered reviews with summary."""
    if not perfume_exists(perfume_id):
        raise HTTPException(status_code=404, detail="Parfüm bulunamadı.")

    order_clause = SORT_CLAUSES.get(sort, SORT_CLAUSES["newest"])
    where_sql = "WHERE perfume_id = ? AND hidden = 0"
    filter_params: List[Any] = [perfume_id]

    if skin_type in ("kuru", "karma", "yağlı"):
        where_sql += " AND skin_type = ?"
        filter_params.append(skin_type)

    offset = (page - 1) * limit

    with closing(get_connection()) as conn:
        total_row = conn.execute(
            f"SELECT COUNT(*) AS total FROM reviews {where_sql};",
            filter_params,
        ).fetchone()
        total_items = int(total_row["total"]) if total_row else 0

        rows = conn.execute(
            f"""
            SELECT id, perfume_id, author_name, rating, longevity_rating,
                   sillage_rating, skin_type, comment, created_at
            FROM reviews
            {where_sql}
            ORDER BY {order_clause}
            LIMIT ? OFFSET ?;
            """,
            [*filter_params, limit, offset],
        ).fetchall()

    total_pages = max(1, math.ceil(total_items / limit)) if total_items else 1
    return {
        "perfume_id": perfume_id,
        "summary": get_review_summary(perfume_id),
        "items": [_row_to_review(row) for row in rows],
        "pagination": {
            "page": page,
            "limit": limit,
            "total_items": total_items,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1,
        },
    }


def create_perfume_review(
    perfume_id: int, payload: ReviewCreate, user_id: Optional[int] = None
) -> Dict[str, Any]:
    """Validate honeypot, insert a sanitized review, and return updated summary."""
    if not perfume_exists(perfume_id):
        raise HTTPException(status_code=404, detail="Parfüm bulunamadı.")

    if payload.website and payload.website.strip():
        return {
            "status": "accepted",
            "review": None,
            "summary": get_review_summary(perfume_id),
        }

    with closing(get_connection()) as conn:
        cursor = conn.execute(
            """
            INSERT INTO reviews (
                perfume_id, author_name, rating,
                longevity_rating, sillage_rating, skin_type, comment, user_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);
            """,
            (
                perfume_id,
                payload.author_name,
                payload.rating,
                payload.longevity_rating,
                payload.sillage_rating,
                payload.skin_type,
                payload.comment,
                user_id,
            ),
        )
        review_id = cursor.lastrowid
        row = conn.execute(
            """
            SELECT id, perfume_id, author_name, rating, longevity_rating,
                   sillage_rating, skin_type, comment, created_at
            FROM reviews
            WHERE id = ?;
            """,
            (review_id,),
        ).fetchone()
        conn.commit()

    invalidate_perfume_cache()
    return {
        "status": "created",
        "review": _row_to_review(row),
        "summary": get_review_summary(perfume_id),
    }
