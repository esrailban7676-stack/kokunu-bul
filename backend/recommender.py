"""Koku testi puanlaması: her ölçüt açık bir ağırlıkla toplanır, toplam 100'dür."""

import hashlib
from types import SimpleNamespace
from typing import Any, Dict, List, Literal, Optional, Tuple

from pydantic import BaseModel, ConfigDict, Field, ValidationInfo, field_validator

try:
    from backend.recommend_reason import build_reason
    from backend.taste_profile import MAX_HISTORY_IDS, compute_history_weights, validate_id_list
except ImportError:
    from recommend_reason import build_reason
    from taste_profile import MAX_HISTORY_IDS, compute_history_weights, validate_id_list

ScentFamily = Literal["gül", "yasemin", "lavanta", "vanilya", "narenciye", "odunsu"]
SeasonChoice = Literal["ilkbahar", "yaz", "sonbahar", "kış", "her_mevsim"]
GenderChoice = Literal["fark_etmez", "kadın", "erkek", "unisex"]
OccasionChoice = Literal["günlük", "ofis", "gece", "spor"]
IntensityChoice = Literal["hafif", "dengeli", "yoğun"]
SkinToneChoice = Literal["açık", "buğday", "esmer", "koyu", "belirtmedi"]
SkinTypeChoice = Literal["kuru", "karma", "yağlı", "bilmiyorum"]
BudgetChoice = Literal["fark_etmez", "ekonomik", "orta", "lüks"]

WEIGHTS = {"scent": 42.0, "season": 18.0, "occasion": 12.0, "intensity": 12.0, "skin": 6.0, "budget": 10.0}

RELATED_SCENT_TAGS: Dict[str, Tuple[str, ...]] = {
    "gül": ("pudralı", "meyveli", "yasemin"),
    "yasemin": ("gül", "misk", "narenciye"),
    "lavanta": ("deniz", "odunsu", "narenciye"),
    "vanilya": ("amber", "baharatlı", "pudralı"),
    "narenciye": ("deniz", "lavanta", "meyveli"),
    "odunsu": ("baharatlı", "amber", "misk"),
}

# Unisex kokular kadın ve erkek seçiminde de önerilir
GENDER_STYLES: Dict[str, Tuple[str, ...]] = {
    "kadın": ("kadın", "unisex"),
    "erkek": ("erkek", "unisex"),
    "unisex": ("unisex",),
}

TIER_ORDER = {"ekonomik": 0, "orta": 1, "lüks": 2}
INTENSITY_TARGETS = {"hafif": 2.5, "dengeli": 3.5, "yoğun": 4.6}
# Kadın ya da erkek seçildiğinde o kişi için üretilen koku, unisex olanın önüne geçer
UNISEX_PENALTY = 6.0
# İstenen koku ailesini hiç taşımayan parfüm, taşıyanların arkasında kalır
TWIN_SHARE = 0.6
FAMILY_PENALTY = 8.0
TIE_SPREAD = 5.0
# Ten renginin kokuyu değiştirdiği kanıtlı değildir; yalnızca birbirine çok yakın adaylar arasında küçük bir tercih yapar
SKIN_TONE_TAGS: Dict[str, Tuple[str, ...]] = {
    "açık": ("pudralı", "gül", "narenciye"),
    "buğday": ("amber", "vanilya", "yasemin"),
    "esmer": ("baharatlı", "odunsu", "amber"),
    "koyu": ("meyveli", "odunsu", "vanilya"),
}
SKIN_TONE_BONUS = 1.5
# Birden fazla seçilebilen sorular; tek başına anlam taşıyan cevap diğerlerini geçersiz kılar
MULTI_FIELDS = {"scent_family": None, "season": "her_mevsim", "occasion": None, "budget": "fark_etmez"}
SECOND_FAMILY_BONUS = 0.08
FRESH_TAGS = ("deniz", "narenciye", "lavanta")


class QuizAnswers(BaseModel):
    model_config = ConfigDict(extra="forbid")

    scent_family: List[ScentFamily] = Field(min_length=1, max_length=3)
    season: List[SeasonChoice] = Field(min_length=1, max_length=4)
    occasion: List[OccasionChoice] = Field(min_length=1, max_length=4)
    intensity: IntensityChoice
    skin_type: SkinTypeChoice
    budget: List[BudgetChoice] = Field(min_length=1, max_length=3)
    skin_tone: SkinToneChoice = "belirtmedi"
    gender: GenderChoice = "fark_etmez"
    loved_perfume_ids: List[int] = Field(default_factory=list, max_length=MAX_HISTORY_IDS)
    liked_perfume_ids: List[int] = Field(default_factory=list, max_length=MAX_HISTORY_IDS)
    disliked_perfume_ids: List[int] = Field(default_factory=list, max_length=MAX_HISTORY_IDS)
    # Paylaşılan sonuçta gösterilecek parfümler: ana öneri ve iki alternatif
    pinned_ids: List[int] = Field(default_factory=list, max_length=3)

    @field_validator(*MULTI_FIELDS, mode="before")
    @classmethod
    def _accept_single_choice(cls, value: Any) -> Any:
        """Eski paylaşım bağlantıları ve hediye testi tek cevap gönderir."""
        return [value] if isinstance(value, str) else value

    @field_validator(*MULTI_FIELDS)
    @classmethod
    def _clean_choices(cls, values: List[str], info: ValidationInfo) -> List[str]:
        exclusive = MULTI_FIELDS[info.field_name]
        return [exclusive] if exclusive in values else list(dict.fromkeys(values))

    @field_validator("loved_perfume_ids", "liked_perfume_ids", "disliked_perfume_ids", "pinned_ids")
    @classmethod
    def _check_history_ids(cls, values: List[int]) -> List[int]:
        return validate_id_list(values)


def _power(perfume: Dict[str, Any]) -> float:
    return (perfume["longevity_score"] + perfume["sillage_score"]) / 2.0


def _mean(values: List[float]) -> float:
    return sum(values) / len(values)


def _families_fit(tags: List[str], families: List[str]) -> float:
    """En çok uyan aile esastır; seçilen ikinci bir aileyi de taşıyan koku biraz öne geçer."""
    also = sum(1 for family in families if family in tags) - 1
    return min(1.0, max(_scent_fit(tags, family) for family in families) + SECOND_FAMILY_BONUS * max(0, also))


def _scent_fit(tags: List[str], family: str) -> float:
    if family in tags:
        return (1.0, 0.86, 0.72, 0.62, 0.55)[min(tags.index(family), 4)]
    related = sum(1 for tag in tags if tag in RELATED_SCENT_TAGS[family])
    return min(0.45, 0.22 * related)


def _season_fit(seasons: List[str], season: str) -> float:
    if season == "her_mevsim":
        return {1: 0.2, 2: 0.55, 3: 0.85, 4: 1.0}.get(len(seasons), 0.2)
    if season in seasons:
        # Yalnızca o mevsime ait koku, her mevsime uyandan biraz öne geçer
        return 1.0 - 0.06 * (len(seasons) - 1)
    neighbours = {"ilkbahar": ("yaz",), "yaz": ("ilkbahar",), "sonbahar": ("kış",), "kış": ("sonbahar",)}
    return 0.4 if any(item in neighbours[season] for item in seasons) else 0.05


def _occasion_fit(perfume: Dict[str, Any], occasion: str) -> float:
    occasions = perfume["occasions"]
    if occasion == "spor":
        fresh = sum(1 for tag in perfume["floral_tags"] if tag in FRESH_TAGS)
        light = max(0.0, 1.0 - max(0.0, _power(perfume) - 3.0) * 0.4)
        return min(1.0, 0.25 + 0.35 * fresh) * light
    if occasion in occasions:
        return 1.0 - 0.05 * (len(occasions) - 1)
    return 0.7 if occasion == "gece" and "özel" in occasions else 0.15


def _budget_fit(tier: str, budget: str) -> float:
    if budget == "fark_etmez":
        return 1.0
    return {0: 1.0, 1: 0.35}.get(abs(TIER_ORDER.get(tier, 1) - TIER_ORDER[budget]), 0.0)


def _raw_score(perfume: Dict[str, Any], answers: QuizAnswers, tag_weights: Dict[str, float]) -> float:
    intensity_gap = abs(_power(perfume) - INTENSITY_TARGETS[answers.intensity])
    fits = {
        "scent": _families_fit(perfume["floral_tags"], answers.scent_family),
        "season": _mean([_season_fit(perfume["seasons"], season) for season in answers.season]),
        "occasion": _mean([_occasion_fit(perfume, occasion) for occasion in answers.occasion]),
        "intensity": max(0.0, 1.0 - 0.45 * intensity_gap),
        "skin": 1.0 if answers.skin_type in ("bilmiyorum", *perfume["skin_types"]) else 0.3,
        "budget": max(_budget_fit(perfume["price_tier"], budget) for budget in answers.budget),
    }
    history = sum(tag_weights.get(tag, 0.0) for tag in perfume["floral_tags"]) * 1.6
    return sum(WEIGHTS[key] * fit for key, fit in fits.items()) + max(-14.0, min(8.0, history))


def _focus(perfume: Dict[str, Any], answers: QuizAnswers) -> SimpleNamespace:
    """Açıklama metni için seçilen cevaplardan bu parfüme en çok uyanı alır."""
    return SimpleNamespace(
        scent_family=max(answers.scent_family, key=lambda item: _scent_fit(perfume["floral_tags"], item)),
        season=max(answers.season, key=lambda item: _season_fit(perfume["seasons"], item)),
        occasion=max(answers.occasion, key=lambda item: _occasion_fit(perfume, item)),
        budget=max(answers.budget, key=lambda item: _budget_fit(perfume["price_tier"], item)),
        intensity=answers.intensity,
    )


def _choice_key(values: List[str]) -> Any:
    return values[0] if len(values) == 1 else tuple(sorted(values))


def _tie_breaker(answers: QuizAnswers, perfume_id: int) -> float:
    """Eşit puanlılarda hep aynı parfüm kazanmasın; aynı cevaplar yine aynı sonucu verir."""
    choices = (_choice_key(answers.scent_family), _choice_key(answers.season), _choice_key(answers.occasion),
               answers.intensity, answers.skin_type, _choice_key(answers.budget), answers.gender)
    return hashlib.sha256(f"{choices}:{perfume_id}".encode()).digest()[0] / 255.0


def _has_family(perfume: Dict[str, Any], answers: QuizAnswers) -> bool:
    return any(family in perfume["floral_tags"] for family in answers.scent_family)


def _best_pool(ranked: List[Dict[str, Any]], answers: QuizAnswers) -> List[Dict[str, Any]]:
    """Önce bütçe, sonra mevsim korunur; istenen koku ailesi kayboluyorsa mevsim gevşetilir."""
    in_budget = [item for item in ranked if {"fark_etmez", item["price_tier"]} & set(answers.budget)]
    pool = in_budget if len(in_budget) >= 3 else ranked
    in_season = [item for item in pool if {"her_mevsim", *item["seasons"]} & set(answers.season)]
    has_family = any(_has_family(item, answers) for item in pool)
    keeps_family = any(_has_family(item, answers) for item in in_season)
    return in_season if len(in_season) >= 3 and (keeps_family or not has_family) else pool


def _notes(perfume: Dict[str, Any]) -> set:
    layers = (perfume["top_notes"], perfume["heart_notes"], perfume["base_notes"])
    return {note.strip().lower() for layer in layers for note in layer.split(",")}


def _pick_varied(ordered: List[Dict[str, Any]], pinned_count: int, answers: QuizAnswers) -> List[Dict[str, Any]]:
    """İlk üçü seçer; notalarının çoğu ortak olan ikizler ve açıklaması aynı çıkanlar yan yana önerilmez."""
    chosen, twins = ordered[:max(1, pinned_count)][:3], []
    for item in ordered[len(chosen):]:
        if len(chosen) == 3:
            break
        notes = _notes(item)
        is_twin = any(len(notes & _notes(other)) / min(len(notes), len(_notes(other))) >= TWIN_SHARE for other in chosen)
        reason = build_reason(item, _focus(item, answers), chosen[0])
        is_twin = is_twin or any(reason == build_reason(other, _focus(other, answers), chosen[0]) for other in chosen[1:])
        (twins if is_twin else chosen).append(item)
    return (chosen + twins)[:3]


def recommend_perfumes(perfumes: List[Dict[str, Any]], answers: QuizAnswers) -> Dict[str, Any]:
    """Ana öneriyi, iki alternatifi ve bütçe dostu seçeneği döndürür."""
    weights = compute_history_weights(
        perfumes, answers.loved_perfume_ids, answers.liked_perfume_ids, answers.disliked_perfume_ids
    )
    allowed = GENDER_STYLES.get(answers.gender)
    fitting = [item for item in perfumes if not allowed or item["gender_style"] in allowed]
    fresh = [item for item in fitting if item["id"] not in weights["used_ids"]]
    pool = fresh if len(fresh) >= 3 else fitting

    scored = []
    for item in pool:
        raw = _raw_score(item, answers, weights["tag_weights"])
        order = raw + TIE_SPREAD * _tie_breaker(answers, item["id"])
        if answers.gender in ("kadın", "erkek") and item["gender_style"] == "unisex":
            order -= UNISEX_PENALTY
        if not _has_family(item, answers):
            order -= FAMILY_PENALTY
        if any(tag in item["floral_tags"] for tag in SKIN_TONE_TAGS.get(answers.skin_tone, ())):
            order += SKIN_TONE_BONUS
        scored.append((order, {**item, "match_score": int(max(5, min(99, round(raw))))}))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    ranked = [item for _score, item in scored]

    by_id = {item["id"]: item for item in ranked}
    pinned = [by_id[pid] for pid in answers.pinned_ids if pid in by_id]
    ordered = pinned + [item for item in _best_pool(ranked, answers) if item not in pinned]
    primary, *alternatives = _pick_varied(ordered, len(pinned), answers)

    shown = {primary["id"], *(item["id"] for item in alternatives)}
    affordable = [item for item in ranked if item["price_tier"] == "ekonomik"]
    dupe: Optional[Dict[str, Any]] = next((item for item in affordable if item["id"] not in shown), None)
    dupe = dupe or (affordable[0] if affordable else None)

    def explain(item: Dict[str, Any], reference: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return {**item, "why_it_fits": build_reason(item, _focus(item, answers), reference)}

    return {
        "primary": explain(primary),
        "alternatives": [explain(item, primary) for item in alternatives],
        "dupe_option": explain(dupe, primary) if dupe else None,
        "criteria": answers.model_dump(exclude={"pinned_ids", "skin_tone"}),
    }
