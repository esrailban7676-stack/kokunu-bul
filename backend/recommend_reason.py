"""“Neden sana yakışır?” metni: parfümün kendi notalarından ve cevaplardan üretilir."""

from typing import Any, Dict, List, Optional

FAMILY_WORDS = {
    "gül": ("gül", "şakayık", "sardunya", "frezya"),
    "yasemin": ("yasemin", "sümbülteber", "portakal çiçeği", "gardenya", "hanımeli", "tiare", "ylang", "neroli"),
    "lavanta": ("lavanta", "adaçayı", "biberiye", "fesleğen", "nane"),
    "vanilya": ("vanilya", "tonka", "pralin", "karamel", "kakao", "çikolata", "bal", "benzoin", "badem"),
    "narenciye": ("bergamot", "limon", "portakal", "mandalina", "greyfurt", "yuzu", "neroli"),
    "odunsu": ("sedir", "sandal", "vetiver", "paçuli", "oud", "ağacı", "meşe", "tütsü", "deri", "guaiac"),
}
FAMILY_NAMES = {"gül": "gül", "yasemin": "beyaz çiçek", "lavanta": "lavanta", "vanilya": "tatlı ve sıcak",
                "narenciye": "narenciye", "odunsu": "odunsu"}
LAYERS = (("top_notes", "Açılışında"), ("heart_notes", "Kalbinde"), ("base_notes", "Dibinde"))
SEASON_WORDS = {"ilkbahar": "ilkbaharda", "yaz": "yazın", "sonbahar": "sonbaharda", "kış": "kışın"}
OCCASION_WORDS = {"günlük": "her gün", "ofis": "ofiste", "gece": "akşam davetlerinde", "spor": "hareketli günlerde"}
TIER_ORDER = {"ekonomik": 0, "orta": 1, "lüks": 2}


def _join(notes: List[str]) -> str:
    return " ve ".join(notes)


def _lower(text: str) -> str:
    return text.replace("İ", "i").replace("I", "ı").lower()


def _capitalize(text: str) -> str:
    return {"i": "İ", "ı": "I"}.get(text[0], text[0].upper()) + text[1:]


def _notes(perfume: Dict[str, Any], key: str) -> List[str]:
    return [part.strip() for part in perfume[key].split(",") if part.strip()]


def _scent_sentence(perfume: Dict[str, Any], family: str) -> str:
    """Aranan karaktere ait notaların en yoğun olduğu katmanı anlatır."""
    best_label, best = "", []
    for key, label in LAYERS:
        found = [note for note in _notes(perfume, key) if any(word in _lower(note) for word in FAMILY_WORDS[family])]
        if len(found) > len(best):
            best_label, best = label, found
    if best and family in perfume["floral_tags"]:
        return f"{best_label} {_join(best[:2])} var; aradığın {FAMILY_NAMES[family]} karakter buradan geliyor."
    if best:
        return f"{best_label} {_join(best[:2])} var ama aradığın {FAMILY_NAMES[family]} karakter geri planda."
    heart = _join(_notes(perfume, "heart_notes")[:2])
    if family in perfume["floral_tags"]:
        return f"{heart} etrafında kurulan {FAMILY_NAMES[family]} karakterli bir koku."
    return f"{_capitalize(FAMILY_NAMES[family])} değil ama {heart} ile yakın bir çizgide."


def _use_sentence(perfume: Dict[str, Any], answers: Any) -> str:
    if answers.season == "her_mevsim":
        season = "yılın büyük bölümünde" if len(perfume["seasons"]) >= 3 else ""
    else:
        season = SEASON_WORDS[answers.season] if answers.season in perfume["seasons"] else ""
    occasions = perfume["occasions"]
    fits = answers.occasion in occasions or (answers.occasion == "gece" and "özel" in occasions)
    if answers.occasion == "spor":
        fits = perfume["sillage_score"] <= 3
    place = OCCASION_WORDS[answers.occasion] if fits else ""
    words = " ".join(part for part in (season, place) if part)
    if not words:
        return ""
    return f"{_capitalize(words)} rahat kullanılır, tahminî kalıcılığı 5 üzerinden {perfume['longevity_score']}."


def _caveat(perfume: Dict[str, Any], answers: Any) -> str:
    """Uymayan bir yön varsa gizlenmez."""
    if answers.budget != "fark_etmez":
        gap = TIER_ORDER[perfume["price_tier"]] - TIER_ORDER[answers.budget]
        if gap > 0:
            return "Seçtiğin bütçenin üzerinde."
    if answers.season != "her_mevsim" and answers.season not in perfume["seasons"]:
        return f"En iyi {_join([SEASON_WORDS[item] for item in perfume['seasons'][:2]])} duyulur."
    if answers.intensity == "hafif" and perfume["sillage_score"] >= 4:
        return "Yayılımı güçlü, bir iki fıs yeter."
    if answers.intensity == "yoğun" and perfume["longevity_score"] <= 3:
        return "İstediğinden daha hafif kalabilir."
    return ""


def _comparison(perfume: Dict[str, Any], reference: Dict[str, Any]) -> str:
    """Alternatifin ana öneriden farkı ve onu ayıran nota."""
    known = {_lower(note) for key, _label in LAYERS for note in _notes(reference, key)}
    own = [note for key in ("heart_notes", "top_notes", "base_notes") for note in _notes(perfume, key)
           if _lower(note) not in known]
    signature = f", onu ayıran nota {own[0]}" if own else ""
    if TIER_ORDER[perfume["price_tier"]] < TIER_ORDER[reference["price_tier"]]:
        return f"İlk önerine göre daha uygun fiyatlı{signature}."
    gap = (perfume["longevity_score"] + perfume["sillage_score"]) - (
        reference["longevity_score"] + reference["sillage_score"])
    if gap >= 1:
        return f"İlk önerinden daha belirgin bir iz bırakır{signature}."
    if gap <= -1:
        return f"İlk önerinden daha hafif ve tene yakın{signature}."
    return f"İlk önerin kadar kalıcı{signature}."


def build_reason(perfume: Dict[str, Any], answers: Any, reference: Optional[Dict[str, Any]] = None) -> str:
    sentences = [_scent_sentence(perfume, answers.scent_family), _use_sentence(perfume, answers)]
    if reference is not None and reference["id"] != perfume["id"]:
        sentences.append(_comparison(perfume, reference))
    sentences.append(_caveat(perfume, answers))
    return " ".join(sentence for sentence in sentences if sentence)
