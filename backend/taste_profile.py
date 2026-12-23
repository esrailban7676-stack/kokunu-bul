from collections import Counter
from typing import Any, Dict, Iterable, List, Optional, Set, Tuple

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_HISTORY_IDS = 20


def validate_id_list(values: Iterable[int]) -> List[int]:
    """Validate and deduplicate positive integer perfume IDs (max 20)."""
    seen: Set[int] = set()
    cleaned: List[int] = []
    for raw in values:
        if isinstance(raw, bool) or not isinstance(raw, int) or raw < 1:
            raise ValueError("Parfüm kimlikleri 1 veya daha büyük tam sayı olmalıdır.")
        if raw not in seen:
            seen.add(raw)
            cleaned.append(raw)
    if len(cleaned) > MAX_HISTORY_IDS:
        raise ValueError(f"En fazla {MAX_HISTORY_IDS} parfüm seçilebilir.")
    return cleaned


class TasteProfileRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    loved_perfume_ids: List[int] = Field(default_factory=list, max_length=MAX_HISTORY_IDS)
    liked_perfume_ids: List[int] = Field(default_factory=list, max_length=MAX_HISTORY_IDS)
    disliked_perfume_ids: List[int] = Field(default_factory=list, max_length=MAX_HISTORY_IDS)

    @field_validator("loved_perfume_ids", "liked_perfume_ids", "disliked_perfume_ids")
    @classmethod
    def _check_ids(cls, values: List[int]) -> List[int]:
        return validate_id_list(values)


def compute_history_weights(
    perfumes: List[Dict[str, Any]],
    loved_ids: List[int],
    liked_ids: List[int],
    disliked_ids: List[int],
) -> Dict[str, Any]:
    """Derive note tag weights, intensity preference, and used IDs from scent history."""
    by_id = {item["id"]: item for item in perfumes}
    loved_set = {pid for pid in loved_ids if pid in by_id}
    liked_set = {pid for pid in liked_ids if pid in by_id and pid not in loved_set}
    disliked_set = {
        pid for pid in disliked_ids if pid in by_id and pid not in loved_set and pid not in liked_set
    }
    used_ids = loved_set | liked_set | disliked_set

    tag_weights: Counter[str] = Counter()
    liked_powers: List[float] = []
    disliked_powers: List[float] = []

    for pid in loved_set:
        item = by_id[pid]
        for idx, tag in enumerate(item.get("floral_tags", [])):
            tag_weights[tag] += 2.4 if idx == 0 else 1.6
        liked_powers.append((item["longevity_score"] + item["sillage_score"]) / 2.0)

    for pid in liked_set:
        item = by_id[pid]
        for idx, tag in enumerate(item.get("floral_tags", [])):
            tag_weights[tag] += 1.4 if idx == 0 else 0.9
        liked_powers.append((item["longevity_score"] + item["sillage_score"]) / 2.0)

    for pid in disliked_set:
        item = by_id[pid]
        for idx, tag in enumerate(item.get("floral_tags", [])):
            tag_weights[tag] -= 2.2 if idx == 0 else 1.4
        disliked_powers.append((item["longevity_score"] + item["sillage_score"]) / 2.0)

    preferred_power: Optional[float] = (
        sum(liked_powers) / len(liked_powers) if liked_powers else None
    )
    avoided_power: Optional[float] = (
        sum(disliked_powers) / len(disliked_powers) if disliked_powers else None
    )

    preferred_notes = [tag for tag, weight in tag_weights.most_common() if weight > 0][:4]
    avoided_notes = [
        tag for tag, weight in sorted(tag_weights.items(), key=lambda kv: kv[1]) if weight < 0
    ][:3]

    return {
        "tag_weights": dict(tag_weights),
        "preferred_power": preferred_power,
        "avoided_power": avoided_power,
        "used_ids": used_ids,
        "preferred_notes": preferred_notes,
        "avoided_notes": avoided_notes,
        "has_positive": bool(loved_set or liked_set),
    }


def _score_candidate(
    perfume: Dict[str, Any], weights: Dict[str, Any]
) -> Tuple[int, str]:
    tag_weights: Dict[str, float] = weights["tag_weights"]
    tags = perfume.get("floral_tags", [])
    raw_tag_score = sum(tag_weights.get(tag, 0.0) for tag in tags)

    power = (perfume["longevity_score"] + perfume["sillage_score"]) / 2.0
    power_adj = 0.0
    if weights["preferred_power"] is not None:
        diff = abs(power - weights["preferred_power"])
        power_adj += 4.0 if diff <= 0.7 else (1.5 if diff <= 1.3 else -2.0)
    if weights["avoided_power"] is not None:
        diff_bad = abs(power - weights["avoided_power"])
        if diff_bad <= 0.5:
            power_adj -= 3.0

    rating_bonus = (perfume.get("average_rating") or 4.0) * 1.2
    score = round(min(99.0, max(48.0, 66.0 + raw_tag_score * 5.2 + power_adj + rating_bonus)))

    matched_good = [t for t in tags if tag_weights.get(t, 0.0) > 0]
    if matched_good:
        reason = f"Sevdiğin {', '.join(matched_good[:2])} dokularıyla yüksek uyum yakalıyor."
    elif weights["avoided_notes"]:
        reason = f"Sana ağır gelen {', '.join(weights['avoided_notes'][:2])} notalarından uzak, dengeli bir profil sunuyor."
    else:
        reason = f"{perfume['heart_notes']} kalp notalarıyla yeni bir imza alternatifi sunuyor."

    return int(score), reason


def build_taste_profile(
    perfumes: List[Dict[str, Any]], payload: TasteProfileRequest
) -> Dict[str, Any]:
    """Return 3 new perfume discoveries calibrated by liked and disliked scent history."""
    weights = compute_history_weights(
        perfumes,
        payload.loved_perfume_ids,
        payload.liked_perfume_ids,
        payload.disliked_perfume_ids,
    )
    used_ids: Set[int] = weights["used_ids"]
    if not used_ids:
        return {
            "recommendations": [],
            "preferred_notes": [],
            "avoided_notes": [],
            "used_count": 0,
            "summary": "Koku profilini oluşturmak için daha önce kullandığın en az bir parfümü işaretle.",
        }

    candidates = [item for item in perfumes if item["id"] not in used_ids]
    scored = []
    for item in candidates:
        match_score, why = _score_candidate(item, weights)
        scored.append({**item, "match_score": match_score, "why_it_fits": why})

    scored.sort(
        key=lambda item: (item["match_score"], item.get("average_rating", 0), -item["id"]),
        reverse=True,
    )

    preferred_notes = weights["preferred_notes"]
    avoided_notes = weights["avoided_notes"]
    if preferred_notes:
        summary = f"Öne çıkan sevdiğin notalar: {', '.join(preferred_notes)}."
    elif avoided_notes:
        summary = f"Uzak durulan notalar filtrelendi: {', '.join(avoided_notes)}."
    else:
        summary = "Koku geçmişine göre dengeli yeni keşifler hazırlandı."

    return {
        "recommendations": scored[:3],
        "preferred_notes": preferred_notes,
        "avoided_notes": avoided_notes,
        "used_count": len(used_ids),
        "summary": summary,
    }
