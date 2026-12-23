from typing import Any, Dict, List, Set, Tuple

from fastapi import HTTPException

LAYERING_COMPLEMENTS: Dict[str, Tuple[str, ...]] = {
    "narenciye": ("odunsu", "misk", "vanilya", "amber"),
    "deniz": ("odunsu", "narenciye", "misk", "lavanta"),
    "gül": ("odunsu", "vanilya", "amber", "misk", "pudralı"),
    "yasemin": ("vanilya", "amber", "odunsu", "misk"),
    "lavanta": ("vanilya", "amber", "odunsu", "narenciye"),
    "vanilya": ("narenciye", "gül", "baharatlı", "odunsu"),
    "amber": ("narenciye", "gül", "yasemin", "lavanta"),
    "odunsu": ("narenciye", "gül", "vanilya", "lavanta"),
    "baharatlı": ("vanilya", "narenciye", "amber", "gül"),
    "meyveli": ("vanilya", "misk", "odunsu", "amber"),
    "pudralı": ("gül", "vanilya", "misk", "narenciye"),
    "misk": ("narenciye", "gül", "yasemin", "meyveli"),
}


def _extract_note_tokens(perfume: Dict[str, Any]) -> Set[str]:
    raw = ",".join(
        [
            perfume.get("top_notes", ""),
            perfume.get("heart_notes", ""),
            perfume.get("base_notes", ""),
        ]
    )
    return {part.strip().lower() for part in raw.split(",") if part.strip()}


def _compact_perfume(
    perfume: Dict[str, Any], reason: str, relation_label: str
) -> Dict[str, Any]:
    return {
        "id": perfume["id"],
        "name": perfume["name"],
        "brand": perfume["brand"],
        "gender_style": perfume["gender_style"],
        "price_tier": perfume["price_tier"],
        "image_url": perfume["image_url"],
        "top_notes": perfume["top_notes"],
        "heart_notes": perfume["heart_notes"],
        "base_notes": perfume["base_notes"],
        "seasons": perfume["seasons"],
        "longevity_score": perfume["longevity_score"],
        "sillage_score": perfume["sillage_score"],
        "average_rating": perfume.get("average_rating"),
        "review_count": perfume.get("review_count", 0),
        "relation_label": relation_label,
        "pairing_reason": reason,
    }


def _score_layering(target: Dict[str, Any], candidate: Dict[str, Any]) -> Tuple[float, str]:
    target_tags = target.get("floral_tags", [])
    cand_tags = candidate.get("floral_tags", [])
    complement_hits: List[str] = []

    for t_tag in target_tags:
        complements = LAYERING_COMPLEMENTS.get(t_tag, ())
        for c_tag in cand_tags:
            if c_tag in complements and c_tag != t_tag:
                complement_hits.append(f"{t_tag} + {c_tag}")

    season_overlap = len(set(target.get("seasons", [])) & set(candidate.get("seasons", [])))
    distinct_primary = (
        target_tags[0] != cand_tags[0] if target_tags and cand_tags else True
    )
    longevity_diff = abs(target["longevity_score"] - candidate["longevity_score"])

    score = len(complement_hits) * 4.0 + season_overlap * 1.5
    if distinct_primary:
        score += 2.0
    if longevity_diff >= 1:
        score += 1.5
    if set(target_tags) == set(cand_tags):
        score -= 3.0

    if complement_hits:
        pair_label = complement_hits[0]
        reason = f"{pair_label} kontrastıyla katmanlamada derinlik ve kalıcılık sağlar."
    else:
        reason = f"{candidate['top_notes']} açılışıyla {target['base_notes']} tabanını dengeler."
    return score, reason


def _score_similar(target: Dict[str, Any], candidate: Dict[str, Any]) -> Tuple[float, str]:
    target_tags = set(target.get("floral_tags", []))
    cand_tags = set(candidate.get("floral_tags", []))
    shared_tags = sorted(target_tags & cand_tags)

    target_notes = _extract_note_tokens(target)
    cand_notes = _extract_note_tokens(candidate)
    shared_notes = sorted(target_notes & cand_notes)

    season_overlap = len(set(target.get("seasons", [])) & set(candidate.get("seasons", [])))
    power_diff = abs(
        (target["longevity_score"] + target["sillage_score"])
        - (candidate["longevity_score"] + candidate["sillage_score"])
    )

    score = (
        len(shared_tags) * 5.0
        + len(shared_notes) * 3.0
        + season_overlap * 1.5
        - power_diff * 0.6
    )

    if shared_notes:
        notes_preview = ", ".join(shared_notes[:2])
        reason = f"Ortak {notes_preview} notalarıyla çok yakın bir koku imzası sunar."
    elif shared_tags:
        tags_preview = ", ".join(shared_tags[:2])
        reason = f"Benzer {tags_preview} karakteri ve mevsim uyumuyla güçlü bir alternatiftir."
    else:
        reason = "Benzer kalıcılık ve atmosfer çizgisinde sevilebilecek bir seçenektir."

    return score, reason


def get_perfume_pairings(perfumes: List[Dict[str, Any]], perfume_id: int) -> Dict[str, Any]:
    """Compute layering partners and similar/dupe alternatives for a given perfume."""
    target = next((item for item in perfumes if item["id"] == perfume_id), None)
    if target is None:
        raise HTTPException(status_code=404, detail="Parfüm bulunamadı.")

    candidates = [item for item in perfumes if item["id"] != perfume_id]

    layering_ranked = []
    for cand in candidates:
        score, reason = _score_layering(target, cand)
        layering_ranked.append((score, cand, reason))
    layering_ranked.sort(key=lambda x: (x[0], x[1]["longevity_score"], -x[1]["id"]), reverse=True)

    layering = [
        _compact_perfume(cand, reason, "Katmanlama Partneri")
        for _score, cand, reason in layering_ranked[:2]
    ]

    similar_ranked = []
    for cand in candidates:
        score, reason = _score_similar(target, cand)
        similar_ranked.append((score, cand, reason))
    similar_ranked.sort(key=lambda x: (x[0], x[1].get("average_rating") or 0, -x[1]["id"]), reverse=True)

    chosen_similar: List[Tuple[Dict[str, Any], str, str]] = []
    used_ids: Set[int] = set()

    for _score, cand, reason in similar_ranked:
        if len(chosen_similar) >= 2:
            break
        label = (
            "Ekonomik Muadil"
            if cand["price_tier"] == "ekonomik" and target["price_tier"] != "ekonomik"
            else "Benzer Koku"
        )
        chosen_similar.append((cand, reason, label))
        used_ids.add(cand["id"])

    if target["price_tier"] != "ekonomik" and not any(
        c["price_tier"] == "ekonomik" for c, _, _ in chosen_similar
    ):
        dupe_match = next(
            ((cand, reason) for _s, cand, reason in similar_ranked if cand["price_tier"] == "ekonomik"),
            None,
        )
        if dupe_match:
            chosen_similar.append((dupe_match[0], dupe_match[1], "Ekonomik Muadil"))
            used_ids.add(dupe_match[0]["id"])

    for _score, cand, reason in similar_ranked:
        if len(chosen_similar) >= 3:
            break
        if cand["id"] in used_ids:
            continue
        label = "Niş Alternatif" if cand["price_tier"] == "lüks" else "Benzer Koku"
        chosen_similar.append((cand, reason, label))
        used_ids.add(cand["id"])

    similar = [_compact_perfume(cand, reason, label) for cand, reason, label in chosen_similar[:3]]

    return {
        "perfume_id": perfume_id,
        "layering": layering,
        "similar": similar,
    }
