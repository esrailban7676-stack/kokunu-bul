"""Perfumer recipe builder with strict whitelist validation (KVKK compliant)."""

from typing import Any, Dict, List, Optional

from fastapi import HTTPException

try:
    from backend.pairings import get_perfume_pairings
except ImportError:
    from pairings import get_perfume_pairings

VALID_SKINS = ("kuru", "karma", "yağlı")
VALID_INTENSITIES = ("hafif", "dengeli", "yoğun")

_SKIN_ADVICE: Dict[str, str] = {
    "kuru": "Kuru cilt — Esans uçuculuğunu azaltmak için EDP/Extrait yoğunluğu önerilir; nemlendirici sonrası nabız noktalarına 2–3 fıs idealdir.",
    "karma": "Karma cilt — Dengeli kalıcılık için EDP veya seçili bölgede Extrait uygundur; bilek ve boyun bölgesinde doğal yayılım gösterir.",
    "yağlı": "Yağlı cilt — Cilt yağı notaları güçlendirdiği için EDT veya hafif dozajlı EDP tercih edilmelidir; aşırı sıkmadan 1–2 fıs yeterlidir.",
}

_INTENSITY_ADVICE: Dict[str, str] = {
    "hafif": "Hafif yayılım tercihi: Tene yakın, ofis ve günlük ortamlara uyumlu ferah dozaj.",
    "dengeli": "Dengeli yayılım tercihi: Gün boyu hissedilen ama çevreyi yormayan klasik imza dozaj.",
    "yoğun": "Yoğun yayılım tercihi: Kalp ve dip notaları öne çıkaran, akşam/özel günlere uygun güçlü esans oranı.",
}


def build_perfume_recipe(
    catalog: List[Dict[str, Any]],
    perfume_id: int,
    skin: Optional[str] = None,
    intensity: Optional[str] = None,
) -> Dict[str, Any]:
    """Build a structured perfumer recipe card without persisting personal parameters."""
    target = next((item for item in catalog if item["id"] == perfume_id), None)
    if target is None:
        raise HTTPException(status_code=404, detail="Parfüm bulunamadı.")

    if skin is not None and skin not in VALID_SKINS:
        raise HTTPException(status_code=422, detail="Geçersiz cilt tipi parametresi.")
    if intensity is not None and intensity not in VALID_INTENSITIES:
        raise HTTPException(status_code=422, detail="Geçersiz yoğunluk parametresi.")

    pairings = get_perfume_pairings(catalog, perfume_id)
    top_pct = int(target.get("top_pct", 25))
    heart_pct = int(target.get("heart_pct", 40))
    base_pct = int(target.get("base_pct", 35))
    concentration = target.get("concentration", "EDP")

    if intensity == "yoğun" and concentration == "EDT":
        recommended_conc = "EDP / Extrait"
    elif intensity == "hafif" and concentration == "Extrait":
        recommended_conc = "EDT / EDP"
    elif skin == "kuru" and concentration == "EDT":
        recommended_conc = "EDP"
    else:
        recommended_conc = concentration

    tags_text = ", ".join(target.get("floral_tags", [])[:3])
    perfumer_summary = (
        f"{target['brand']} {target['name']} ({concentration}): {tags_text} karakterinde. "
        f"Tahmini denge: %{top_pct} üst, %{heart_pct} kalp, %{base_pct} dip nota."
    )

    advice_parts = []
    if skin:
        advice_parts.append(_SKIN_ADVICE[skin])
    else:
        advice_parts.append(
            f"Önerilen konsantrasyon: {recommended_conc}. Cilt tipine göre nabız noktalarına 2–3 fıs uygulanabilir."
        )
    if intensity:
        advice_parts.append(_INTENSITY_ADVICE[intensity])

    return {
        "perfume_id": target["id"],
        "name": target["name"],
        "brand": target["brand"],
        "known_as": target.get("known_as", ""),
        "gender_style": target["gender_style"],
        "price_tier": target["price_tier"],
        "image_url": target["image_url"],
        "page_url": target["page_url"],
        "concentration": concentration,
        "recommended_concentration": recommended_conc,
        "longevity_score": target["longevity_score"],
        "sillage_score": target["sillage_score"],
        "notes": {
            "top": target["top_notes"],
            "heart": target["heart_notes"],
            "base": target["base_notes"],
            "top_pct": top_pct,
            "heart_pct": heart_pct,
            "base_pct": base_pct,
        },
        "preferences": {
            "skin": skin,
            "intensity": intensity,
        },
        "perfumer_summary": perfumer_summary,
        "concentration_advice": " ".join(advice_parts),
        "alternatives": pairings["similar"][:3],
    }
