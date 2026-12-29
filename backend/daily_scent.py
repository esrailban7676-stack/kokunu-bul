"""Günün Kokusu: hava durumuna ve koku geçmişine göre günlük parfüm seçimi."""

import hashlib
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, Iterable, List, Optional, Set

MAX_PICKS = 3
TURKEY_TIME = timezone(timedelta(hours=3))
SEASON_BY_MONTH = {12: "kış", 1: "kış", 2: "kış", 3: "ilkbahar", 4: "ilkbahar", 5: "ilkbahar",
                   6: "yaz", 7: "yaz", 8: "yaz", 9: "sonbahar", 10: "sonbahar", 11: "sonbahar"}

# Her hava türü için: mevsim puanı, ideal güç (kalıcılık + yayılım ortalaması), yakışan notalar
BANDS: Dict[str, Dict[str, Any]] = {
    "hot": {"seasons": {"yaz": 3.0, "ilkbahar": 1.0}, "power": 2.8,
            "tags": {"narenciye", "deniz"}, "phrase": "sıcak havaya"},
    "mild": {"seasons": {"ilkbahar": 3.0, "sonbahar": 1.5, "yaz": 1.5}, "power": 3.3,
             "tags": {"gül", "yasemin", "lavanta", "meyveli"}, "phrase": "ılık havaya"},
    "cool": {"seasons": {"sonbahar": 3.0, "kış": 2.0, "ilkbahar": 1.0}, "power": 3.8,
             "tags": {"odunsu", "misk", "pudralı", "amber"}, "phrase": "serin havaya"},
    "cold": {"seasons": {"kış": 3.0, "sonbahar": 1.5}, "power": 4.4,
             "tags": {"vanilya", "amber", "baharatlı", "odunsu"}, "phrase": "soğuk havaya"},
}
BAND_BY_SEASON = {"yaz": "hot", "ilkbahar": "mild", "sonbahar": "cool", "kış": "cold"}
WET_TAGS = {"odunsu", "misk"}


def turkey_today() -> date:
    return datetime.now(TURKEY_TIME).date()


def season_for(day: date) -> str:
    return SEASON_BY_MONTH[day.month]


def band_for_temperature(temperature: float) -> str:
    if temperature >= 24:
        return "hot"
    if temperature >= 16:
        return "mild"
    if temperature >= 9:
        return "cool"
    return "cold"


def _power(perfume: Dict[str, Any]) -> float:
    return (perfume["longevity_score"] + perfume["sillage_score"]) / 2.0


def _daily_shuffle(day: date, perfume_id: int) -> float:
    """Aynı gün sabit, ertesi gün değişen 0-1 arası değer; öneri her gün aynı kalmaz."""
    digest = hashlib.sha256(f"{day.isoformat()}:{perfume_id}".encode()).digest()
    return digest[0] / 255.0


def _build_reason(perfume: Dict[str, Any], band_key: str, phrase: str, wet: bool, season_fits: bool) -> str:
    band = BANDS[band_key]
    matched = [tag for tag in perfume["floral_tags"] if tag in band["tags"]][:2]
    if matched:
        notes = " ve ".join(matched)
        return f"{notes[0].upper()}{notes[1:]} karakteri {phrase} yakışıyor."
    if wet and any(tag in WET_TAGS for tag in perfume["floral_tags"]):
        return "Yağışlı günde güzel duyulan bir karakteri var."
    if season_fits:
        return f"Genel karakteri {phrase} uygun."
    if band_key == "hot" and _power(perfume) >= 4:
        return "Bugünkü havaya göre yoğun bir koku, az sıkman yeterli."
    return f"Elindekiler arasında {phrase} en yakın olanlardan."


def pick_daily_scents(
    perfumes: List[Dict[str, Any]],
    owned_ids: Iterable[int],
    disliked_ids: Iterable[int],
    day: date,
    weather: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Önce kullanıcının kokularından, hiç yoksa katalogdan günün en uygun üç kokusunu seçer."""
    disliked: Set[int] = set(disliked_ids)
    owned: Set[int] = set(owned_ids) - disliked
    allowed = [item for item in perfumes if item["id"] not in disliked]
    mine = [item for item in allowed if item["id"] in owned]
    candidates = mine or allowed

    season = season_for(day)
    if weather:
        band_key = band_for_temperature(weather["temperature"])
        phrase, wet = BANDS[band_key]["phrase"], weather["is_wet"]
    else:
        band_key, phrase, wet = BAND_BY_SEASON[season], f"{season} günlerine", False
    band = BANDS[band_key]

    scored = []
    for item in candidates:
        season_score = max((band["seasons"].get(s, 0.0) for s in item["seasons"]), default=0.0)
        score = season_score - abs(_power(item) - band["power"])
        score += sum(0.8 for tag in item["floral_tags"] if tag in band["tags"])
        if wet:
            score += sum(0.4 for tag in item["floral_tags"] if tag in WET_TAGS)
        score += 1.5 * _daily_shuffle(day, item["id"])
        reason = _build_reason(item, band_key, phrase, wet, season_score >= 2.0)
        scored.append((score, -item["id"], {**item, "daily_reason": reason}))
    scored.sort(key=lambda row: row[:2], reverse=True)

    return {
        "date": day.isoformat(),
        "season": season,
        "source": "wardrobe" if mine else "catalog",
        "items": [row[2] for row in scored[:MAX_PICKS]],
    }
