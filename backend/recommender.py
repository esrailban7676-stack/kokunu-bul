from typing import Any, Dict, List, Literal, Optional, Tuple

from pydantic import BaseModel, ConfigDict, Field, field_validator

try:
    from backend.taste_profile import MAX_HISTORY_IDS, compute_history_weights, validate_id_list
except ImportError:
    from taste_profile import MAX_HISTORY_IDS, compute_history_weights, validate_id_list

ScentFamily = Literal["gül", "yasemin", "lavanta", "vanilya", "narenciye", "odunsu"]
SeasonChoice = Literal["ilkbahar", "yaz", "sonbahar", "kış"]
OccasionChoice = Literal["günlük", "ofis", "gece", "spor"]
IntensityChoice = Literal["hafif", "dengeli", "yoğun"]
SkinTypeChoice = Literal["kuru", "karma", "yağlı", "bilmiyorum"]
BudgetChoice = Literal["fark_etmez", "ekonomik", "orta", "lüks"]

RELATED_SCENT_TAGS: Dict[str, Tuple[str, ...]] = {
    "gül": ("pudralı", "meyveli", "yasemin"),
    "yasemin": ("gül", "misk", "narenciye"),
    "lavanta": ("deniz", "odunsu", "narenciye"),
    "vanilya": ("amber", "baharatlı", "pudralı"),
    "narenciye": ("deniz", "lavanta", "meyveli"),
    "odunsu": ("baharatlı", "amber", "misk"),
}

SEASON_LABELS = {
    "ilkbahar": "ilkbahar",
    "yaz": "yaz",
    "sonbahar": "sonbahar",
    "kış": "kış",
}

OCCASION_LABELS = {
    "günlük": "günlük kullanım",
    "ofis": "ofis ve resmi ortamlar",
    "gece": "gece ve özel davetler",
    "spor": "ferah ve aktif günler",
}

TIER_ORDER = {"ekonomik": 0, "orta": 1, "lüks": 2}


class QuizAnswers(BaseModel):
    model_config = ConfigDict(extra="forbid")

    scent_family: ScentFamily
    season: SeasonChoice
    occasion: OccasionChoice
    intensity: IntensityChoice
    skin_type: SkinTypeChoice
    budget: BudgetChoice
    loved_perfume_ids: List[int] = Field(default_factory=list, max_length=MAX_HISTORY_IDS)
    liked_perfume_ids: List[int] = Field(default_factory=list, max_length=MAX_HISTORY_IDS)
    disliked_perfume_ids: List[int] = Field(default_factory=list, max_length=MAX_HISTORY_IDS)

    @field_validator("loved_perfume_ids", "liked_perfume_ids", "disliked_perfume_ids")
    @classmethod
    def _check_history_ids(cls, values: List[int]) -> List[int]:
        return validate_id_list(values)


def _score_scent(tags: List[str], family: ScentFamily) -> Tuple[float, bool]:
    if family in tags:
        idx = tags.index(family)
        return (35.0 if idx == 0 else 32.0), True

    related = RELATED_SCENT_TAGS[family]
    if any(tag in related for tag in tags):
        return 19.0, False

    return 4.0, False


def _score_season(seasons: List[str], season: SeasonChoice) -> Tuple[float, bool]:
    if season in seasons:
        return 25.0, True

    warm_group = {"ilkbahar", "yaz"}
    cool_group = {"sonbahar", "kış"}
    same_climate = (season in warm_group and any(s in warm_group for s in seasons)) or (
        season in cool_group and any(s in cool_group for s in seasons)
    )
    return (11.0 if same_climate else 3.0), False


def _score_occasion_and_intensity(
    perfume: Dict[str, Any], occasion: OccasionChoice, intensity: IntensityChoice
) -> Tuple[float, bool]:
    occasions = perfume["occasions"]
    tags = perfume["floral_tags"]

    if occasion == "spor":
        fresh_hit = any(t in ("deniz", "narenciye", "lavanta") for t in tags)
        occ_score = 12.0 if ("günlük" in occasions and fresh_hit) else (8.0 if fresh_hit else 4.0)
        occ_match = occ_score >= 8.0
    elif occasion in occasions:
        occ_score, occ_match = 12.0, True
    elif occasion == "gece" and "özel" in occasions:
        occ_score, occ_match = 10.0, True
    else:
        occ_score, occ_match = 4.0, False

    power = (perfume["longevity_score"] + perfume["sillage_score"]) / 2.0
    targets = {"hafif": 2.9, "dengeli": 3.7, "yoğun": 4.7}
    diff = abs(power - targets[intensity])
    int_score = 8.0 if diff <= 0.6 else (5.0 if diff <= 1.2 else 2.0)

    return occ_score + int_score, occ_match


def _score_skin(perfume: Dict[str, Any], skin_type: SkinTypeChoice) -> float:
    if skin_type == "bilmiyorum":
        return 8.0
    if skin_type in perfume["skin_types"]:
        bonus = 0.5 if skin_type == "kuru" and perfume["longevity_score"] >= 4 else 0.0
        return min(10.0, 9.5 + bonus)
    return 3.0


def _score_budget(price_tier: str, budget: BudgetChoice) -> float:
    if budget == "fark_etmez":
        return 10.0
    distance = abs(TIER_ORDER.get(price_tier, 1) - TIER_ORDER[budget])
    if distance == 0:
        return 10.0
    if distance == 1:
        return 5.0
    return 1.0


def _build_reason(
    perfume: Dict[str, Any],
    answers: QuizAnswers,
    scent_hit: bool,
    season_hit: bool,
    occ_hit: bool,
) -> str:
    highlights: List[str] = []
    if scent_hit:
        highlights.append(f"sevdiğin {answers.scent_family} notalarını öne çıkarıyor")
    else:
        highlights.append(f"{perfume['heart_notes']} kalp notalarıyla uyumlu bir denge kuruyor")

    if season_hit:
        highlights.append(f"{SEASON_LABELS[answers.season]} havasına çok yakışıyor")
    if occ_hit:
        highlights.append(f"{OCCASION_LABELS[answers.occasion]} için ideal performans sunuyor")

    if answers.skin_type != "bilmiyorum" and answers.skin_type in perfume["skin_types"]:
        highlights.append(f"{answers.skin_type} ciltte kalıcılığını koruyor")

    joined = ", ".join(highlights[:3])
    return f"Bu parfüm {joined}."


def score_perfume(
    perfume: Dict[str, Any],
    answers: QuizAnswers,
    history_weights: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    scent_pts, scent_hit = _score_scent(perfume["floral_tags"], answers.scent_family)
    season_pts, season_hit = _score_season(perfume["seasons"], answers.season)
    occ_int_pts, occ_hit = _score_occasion_and_intensity(
        perfume, answers.occasion, answers.intensity
    )
    skin_pts = _score_skin(perfume, answers.skin_type)
    budget_pts = _score_budget(perfume["price_tier"], answers.budget)

    history_delta = 0.0
    if history_weights:
        tag_weights = history_weights["tag_weights"]
        history_delta = sum(tag_weights.get(t, 0.0) for t in perfume.get("floral_tags", [])) * 2.5
        history_delta = max(-14.0, min(12.0, history_delta))

    total = round(
        min(99.0, max(45.0, scent_pts + season_pts + occ_int_pts + skin_pts + budget_pts + history_delta))
    )
    return {
        **perfume,
        "match_score": int(total),
        "why_it_fits": _build_reason(perfume, answers, scent_hit, season_hit, occ_hit),
    }


def recommend_perfumes(perfumes: List[Dict[str, Any]], answers: QuizAnswers) -> Dict[str, Any]:
    """Rank perfumes by weighted match score and return primary, 2 alternatives, and a dupe option."""
    history_weights = None
    if answers.loved_perfume_ids or answers.liked_perfume_ids or answers.disliked_perfume_ids:
        history_weights = compute_history_weights(
            perfumes,
            answers.loved_perfume_ids,
            answers.liked_perfume_ids,
            answers.disliked_perfume_ids,
        )

    excluded_ids = history_weights["used_ids"] if history_weights else set()
    pool = [item for item in perfumes if item["id"] not in excluded_ids]
    if len(pool) < 3:
        pool = perfumes

    scored = [score_perfume(item, answers, history_weights) for item in pool]
    scored.sort(
        key=lambda item: (item["match_score"], item["longevity_score"], -item["id"]),
        reverse=True,
    )

    primary = scored[0]
    alternatives = scored[1:3]
    used_ids = {primary["id"], *(alt["id"] for alt in alternatives)}

    dupe_candidates = [item for item in scored if item["price_tier"] == "ekonomik" and item["id"] not in used_ids]
    if not dupe_candidates:
        dupe_candidates = [item for item in scored if item["price_tier"] == "ekonomik"]

    dupe_option = dupe_candidates[0] if dupe_candidates else None

    return {
        "primary": primary,
        "alternatives": alternatives,
        "dupe_option": dupe_option,
        "criteria": answers.model_dump(),
    }
