"""Yorumlarım: üyenin kendi yorumlarını görmesi, düzenlemesi ve silmesi."""

from contextlib import closing
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException

try:
    from backend.auth import account_rate_limiter, current_user, no_store, require_same_origin
    from backend.database import get_connection, invalidate_perfume_cache
    from backend.reviews import ReviewContent
except ImportError:
    from auth import account_rate_limiter, current_user, no_store, require_same_origin
    from database import get_connection, invalidate_perfume_cache
    from reviews import ReviewContent

router = APIRouter(
    prefix="/api/me/reviews",
    dependencies=[Depends(require_same_origin), Depends(no_store), Depends(account_rate_limiter)],
)


def list_user_reviews(user_id: int) -> list:
    with closing(get_connection()) as conn:
        rows = conn.execute(
            """
            SELECT r.id, r.perfume_id, r.rating, r.longevity_rating, r.sillage_rating, r.skin_type,
                   r.comment, r.created_at, r.hidden, p.name AS perfume_name, p.brand AS perfume_brand
            FROM reviews r JOIN perfumes p ON p.id = r.perfume_id
            WHERE r.user_id = ? ORDER BY r.created_at DESC, r.id DESC LIMIT 200;
            """,
            (user_id,),
        ).fetchall()
    return [{**dict(row), "hidden": bool(row["hidden"])} for row in rows]


def update_user_review(user_id: int, review_id: int, payload: ReviewContent) -> bool:
    with closing(get_connection()) as conn:
        cursor = conn.execute(
            """
            UPDATE reviews
            SET rating = ?, longevity_rating = ?, sillage_rating = ?, skin_type = ?, comment = ?
            WHERE id = ? AND user_id = ?;
            """,
            (
                payload.rating, payload.longevity_rating, payload.sillage_rating,
                payload.skin_type, payload.comment, review_id, user_id,
            ),
        )
        conn.commit()
    invalidate_perfume_cache()
    return cursor.rowcount > 0


def delete_user_review(user_id: int, review_id: int) -> bool:
    with closing(get_connection()) as conn:
        cursor = conn.execute("DELETE FROM reviews WHERE id = ? AND user_id = ?;", (review_id, user_id))
        conn.commit()
    invalidate_perfume_cache()
    return cursor.rowcount > 0


@router.get("")
def get_my_reviews(user: Dict[str, Any] = Depends(current_user)) -> dict:
    return {"items": list_user_reviews(user["id"])}


@router.put("/{review_id}")
def put_my_review(review_id: int, payload: ReviewContent, user: Dict[str, Any] = Depends(current_user)) -> dict:
    if not update_user_review(user["id"], review_id, payload):
        raise HTTPException(status_code=404, detail="Yorum bulunamadı.")
    return {"items": list_user_reviews(user["id"])}


@router.delete("/{review_id}")
def delete_my_review(review_id: int, user: Dict[str, Any] = Depends(current_user)) -> dict:
    if not delete_user_review(user["id"], review_id):
        raise HTTPException(status_code=404, detail="Yorum bulunamadı.")
    return {"items": list_user_reviews(user["id"])}
