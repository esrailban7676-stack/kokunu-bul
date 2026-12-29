"""Testlerin ortak yardımcıları."""

from contextlib import closing

from backend.database import get_connection, invalidate_perfume_cache


SAMPLE = (
    ("Ayşe", 5, 4, 4, "kuru", "Deneme yorumu, yalnızca test veritabanında."),
    ("Mert", 4, 3, 3, "karma", "Deneme yorumu, yalnızca test veritabanında."),
    ("Derya", 3, 3, 2, "yağlı", "Deneme yorumu, yalnızca test veritabanında."),
)


def add_test_reviews(perfume_ids=range(1, 7)) -> None:
    """Testlerin ihtiyaç duyduğu yorumları geçici veritabanına ekler."""
    with closing(get_connection()) as conn:
        for perfume_id in perfume_ids:
            for name, *scores, skin, comment in SAMPLE:
                conn.execute(
                    "INSERT INTO reviews (perfume_id, author_name, rating, longevity_rating, sillage_rating,"
                    " skin_type, comment) VALUES (?, ?, ?, ?, ?, ?, ?);",
                    (perfume_id, name, *scores, skin, comment),
                )
        conn.commit()
    invalidate_perfume_cache()
