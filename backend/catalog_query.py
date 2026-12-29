from typing import Any, List, Optional, Tuple

_TR_LOWER_MAP = str.maketrans("İIŞĞÜÖÇ", "iışğüöç")

SORT_SQL_MAP = {
    "default": "p.id ASC",
    "popular": "review_count DESC, average_rating DESC, p.id ASC",
    "highest_rated": "average_rating DESC, review_count DESC, p.id ASC",
    "newest": "p.id DESC",
}

# Dünyada çok satan ve gerçek şişe fotoğrafı bulunanlar; katalog bunlarla açılır
BESTSELLERS = (
    "N°5", "Sauvage", "J'adore", "Libre", "Bleu de Chanel", "Miss Dior", "Acqua di Giò", "Light Blue",
    "Black Opium", "1 Million", "Flowerbomb", "Eros", "Sì", "Terre d'Hermès", "Bright Crystal", "Le Male",
)


def recommended_order(items: List[dict]) -> List[dict]:
    """Önce çok satanlar, sonra gerçek fotoğrafı olanlar, sonra diğerleri; eşitlerde sıra bozulmaz."""
    rank = {name: index for index, name in enumerate(BESTSELLERS)}
    return sorted(
        items, key=lambda item: ("/gercek/" not in item["image_url"], rank.get(item["name"], len(rank)))
    )


_BASE_SELECT = """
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
        WHERE hidden = 0
        GROUP BY perfume_id
    ) r ON r.perfume_id = p.id
    WHERE 1 = 1
"""


def tr_lower(value: Optional[str]) -> str:
    """Turkish-aware lowercase normalization for deterministic SQLite search."""
    if value is None:
        return ""
    return value.translate(_TR_LOWER_MAP).lower()


def escape_like(term: str) -> str:
    """Escape LIKE wildcard characters safely for parameterized SQL queries."""
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def build_perfumes_query(
    *,
    limit: Optional[int] = None,
    gender_style: Optional[str] = None,
    price_tier: Optional[str] = None,
    q: Optional[str] = None,
    season: Optional[str] = None,
    note: Optional[str] = None,
    min_rating: Optional[float] = None,
    sort: str = "default",
) -> Tuple[str, List[Any]]:
    """Build parameterized SQL query and bindings for catalog search and filtering."""
    query = _BASE_SELECT
    params: List[Any] = []

    if gender_style:
        query += " AND p.gender_style = ?"
        params.append(gender_style)

    if price_tier:
        query += " AND p.price_tier = ?"
        params.append(price_tier)

    if season:
        cleaned_season = escape_like(tr_lower(season.strip()))
        query += " AND (',' || TR_LOWER(p.seasons) || ',') LIKE ? ESCAPE '\\'"
        params.append(f"%,{cleaned_season},%")

    if note:
        cleaned_note = escape_like(tr_lower(note.strip()))
        if cleaned_note:
            pattern = f"%{cleaned_note}%"
            query += (
                " AND ("
                "(',' || TR_LOWER(p.floral_tags) || ',') LIKE ? ESCAPE '\\'"
                " OR TR_LOWER(p.top_notes) LIKE ? ESCAPE '\\'"
                " OR TR_LOWER(p.heart_notes) LIKE ? ESCAPE '\\'"
                " OR TR_LOWER(p.base_notes) LIKE ? ESCAPE '\\'"
                ")"
            )
            params.extend([f"%,{cleaned_note},%", pattern, pattern, pattern])

    if q:
        cleaned_q = escape_like(tr_lower(q.strip()))
        if cleaned_q:
            pattern = f"%{cleaned_q}%"
            query += (
                " AND ("
                "TR_LOWER(p.name) LIKE ? ESCAPE '\\'"
                " OR TR_LOWER(p.known_as) LIKE ? ESCAPE '\\'"
                " OR TR_LOWER(p.brand || ' ' || p.name) LIKE ? ESCAPE '\\'"
                " OR TR_LOWER(p.top_notes) LIKE ? ESCAPE '\\'"
                " OR TR_LOWER(p.heart_notes) LIKE ? ESCAPE '\\'"
                " OR TR_LOWER(p.base_notes) LIKE ? ESCAPE '\\'"
                " OR TR_LOWER(p.floral_tags) LIKE ? ESCAPE '\\'"
                " OR TR_LOWER(p.description) LIKE ? ESCAPE '\\'"
                ")"
            )
            params.extend([pattern] * 8)

    if min_rating is not None and min_rating > 0:
        query += " AND COALESCE(r.average_rating, 0.0) >= ?"
        params.append(float(min_rating))

    order_clause = SORT_SQL_MAP.get(sort, SORT_SQL_MAP["default"])
    query += f" ORDER BY {order_clause}"

    if limit is not None:
        query += " LIMIT ?"
        params.append(limit)

    return query, params
