"""Yapay zekâ yanıt vermediğinde kullanılan hazır cevaplar: koku bilgisi, site, mağazalar, notalar ve parfümler."""

from functools import lru_cache
from pathlib import Path
import re
from typing import Any, Dict, List, Optional, Tuple

try:
    from backend.catalog_query import tr_lower
    from backend.notes import load_notes
    from backend.pairings import get_perfume_pairings
    from backend.site_knowledge import catalog_facts, links_for, load_guide, load_shops, provinces_in, shop_lines
except ImportError:
    from catalog_query import tr_lower
    from notes import load_notes
    from pairings import get_perfume_pairings
    from site_knowledge import catalog_facts, links_for, load_guide, load_shops, provinces_in, shop_lines

SOURCE = Path(__file__).resolve().parent.parent / "data" / "koku_bilgileri.txt"
ASKS = re.compile(r"nasıl|nedir|kaç|\bne\b|\bmi\b|\bmı\b|\bmu\b|\bmü\b|hangi|neden|niye|kimin|anlat|bilgi|hakkında|fark|\?")
GENERIC_NAMES = {"eau de parfum", "eau de toilette", "intense", "original"}
ASCII = str.maketrans("ığüşöçâîû", "igusocaiu")
ACCENTS = str.maketrans("éèêëàáäóòôìíñ", "eeeeaaaoooiin")
ALIASES = {"patchouli": "paçuli", "rose": "gül", "vanilla": "vanilya", "jasmine": "yasemin", "lavender": "lavanta", "musk": "misk", "sandalwood": "sandal ağacı", "ud ": "oud "}
SHOPPING = re.compile(r"mağaza|parfümcü|şube|nerede|nereden|adres|satın al|telefon num")
RANKINGS = (
    (r"en (kalıcı|uzun süren)", "Kalıcılık puanı en yüksek olanlardan birkaçı", lambda item: -item["longevity_score"] * 10 - item["sillage_score"]),
    (r"en (ucuz|ekonomik|uygun)", "Ekonomik fiyat düzeyinden birkaç seçenek", lambda item: (item["price_tier"] != "ekonomik", -item["longevity_score"])),
    (r"en hafif", "En hafif kokulardan birkaçı", lambda item: item["longevity_score"] + item["sillage_score"]),
    (r"en (güçlü|yoğun|çok yayıl)", "Yayılımı en güçlü olanlardan birkaçı", lambda item: -item["sillage_score"] * 10 - item["longevity_score"]),
    (r"en (beğenilen|iyi puan|yüksek puan)", "Kullanıcı puanı en yüksek olanlar", lambda item: (-item["average_rating"], -item["review_count"])),
)
PRICE_NOTE = "Güncel fiyatı biz göstermiyoruz; parfümün sayfasındaki bağlantılardan bakabilirsin."
PRICE = re.compile(r"fiyat|kaç (tl|lira|para)|ne kadar\??$|pahalı mı|ucuz mu")
SEASON_WORDS = {"ilkbahar": "ilkbaharda", "yaz": "yazın", "sonbahar": "sonbaharda", "kış": "kışın"}
OCCASION_WORDS = {"günlük": "her gün", "ofis": "ofiste", "gece": "akşamları", "özel": "özel günlerde"}
IDEAS = ["EDT ile EDP arasındaki fark ne?", "Parfümüm nasıl daha kalıcı olur?", "Parfümü nereye sıkmalıyım?"]


def _with_reason(perfume: Dict[str, Any]) -> Dict[str, Any]:
    return {**perfume, "why_it_fits": perfume["description"]}


def _has(text: str, name: str) -> bool:
    """Ad, sözcük başında aranır; "Chloe" yazılınca Chloé de bulunur."""
    return re.search(rf"(?<!\w){re.escape(tr_lower(name).translate(ACCENTS))}", text.translate(ACCENTS)) is not None


def _join(words: List[str]) -> str:
    return " ve ".join([", ".join(words[:-1]), words[-1]] if len(words) > 1 else words)


def _seasons(perfume: Dict[str, Any]) -> str:
    return "dört mevsim" if len(perfume["seasons"]) == 4 else _join([SEASON_WORDS[item] for item in perfume["seasons"]])


def _perfume_answer(perfume: Dict[str, Any], text: str) -> str:
    if PRICE.search(text):
        return f'Fiyat düzeyi {perfume["price_tier"]}. {PRICE_NOTE}'
    places = _join([OCCASION_WORDS[item] for item in perfume["occasions"] if item in OCCASION_WORDS])
    return f'{perfume["description"]} En çok {_seasons(perfume)}, {places} yakışır. Tahminî kalıcılığı 5 üzerinden {perfume["longevity_score"]}.'


def _about_perfume(text: str, perfumes: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    named = [item for item in perfumes if len(item["name"]) >= 4 and item["name"].lower() not in GENERIC_NAMES and _has(text, item["name"])]
    # "Bargello 122" gibi numarasıyla sorulanlar
    named = named or [item for item in perfumes if item["name"][0].isdigit() and _has(text, item["brand"]) and _has(text, item["name"].split()[0])]
    if not named:
        return None
    if len({item["name"] for item in named}) > 1 and re.search(r"\bm[ıiuü]\b|fark|\bve\b|ile|hangi|karşılaştır", text):
        pair = list({item["name"]: item for item in named}.values())[:3]
        return {"reply": "Aralarındaki fark notalarında ve kalıcılıklarında.",
                "answer": "\n".join(f'- {item["name"]}: {item["description"]} En çok {_seasons(item)} yakışır, kalıcılığı {item["longevity_score"]}/5.' for item in pair),
                "items": [_with_reason(item) for item in pair]}
    best = max(named, key=lambda item: (len(item["name"]), _has(text, item["brand"])))
    if re.search(r"benze|muadil|yerine|alternatif", text):
        similar = get_perfume_pairings(perfumes, best["id"])["similar"][:3]
        by_id = {item["id"]: item for item in perfumes}
        return {"reply": f'{best["name"]} seviyorsan bunlara da bak.', "answer": "Notaları birbirine yakın ama birebir aynı değiller, önce teninde dene.",
                "items": [_with_reason(by_id[item["id"]]) for item in similar if item["id"] in by_id]}
    return {"reply": f'{best["brand"]} {best["name"]}',
            "answer": _perfume_answer(best, text),
            "items": [_with_reason(best)]}


def notes_in(text: str) -> List[Dict[str, Any]]:
    """Cümlede adı geçen notalar; uzun ad önce gelir."""
    found = [(len(name), note) for note in load_notes().values() for name in note["names"] if _has(text, name)]
    return list({note["slug"]: note for _size, note in sorted(found, key=lambda pair: -pair[0])}.values())


def holders_of(perfumes: List[Dict[str, Any]], note: Dict[str, Any]) -> List[Dict[str, Any]]:
    names = {tr_lower(name) for name in note["names"]}
    return [item for item in perfumes if names & {
        tr_lower(part.strip()) for key in ("top_notes", "heart_notes", "base_notes") for part in item[key].split(",")}]


def _about_pair(text: str, perfumes: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """"Vanilya ve amber uyumlu mu?": cevap katalogda birlikte geçtikleri parfümlere dayanır."""
    notes = notes_in(text)[:2]
    if len(notes) < 2 or not re.search(r"uyum|yakış|birlikte|gider mi|olur mu", text):
        return None
    first, second = notes
    ids = {item["id"] for item in holders_of(perfumes, second)}
    both = [item for item in holders_of(perfumes, first) if item["id"] in ids]
    names = f'{first["name"]} ve {second["name"]}'
    return {"reply": f"Evet, {names} güzel gider." if len(both) >= 3 else f"{names} pek sık yan yana gelmez.",
            "answer": f"Katalogda ikisini birlikte taşıyan {len(both)} parfüm var." if both else "Katalogda ikisini birlikte taşıyan parfüm yok; denemek istersen az sık.",
            "items": [_with_reason(item) for item in both[:3]], "links": links_for(["notalar"])}


def _about_note(text: str, perfumes: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    distinct = notes_in(text)
    if not distinct:
        return None
    if len(distinct) > 1 and re.search(r"fark|\bile\b|\bve\b|\bm[ıiuü]\b", text):
        return {"reply": " ve ".join(note["name"] for note in distinct[:2]), "items": [], "links": links_for(["notalar"]),
                "answer": "\n".join(f'- {note["name"]}: {note["text"]}' for note in distinct[:2])}
    note = distinct[0]
    holders = holders_of(perfumes, note)
    answer = note["text"] + (" Bu notayı taşıyan birkaç parfümü aşağıya bıraktım." if holders else "")
    return {"reply": f'{note["name"]} nasıl kokar?', "answer": answer, "items": [_with_reason(item) for item in holders[:3]],
            "links": links_for(["notalar"])}


@lru_cache(maxsize=1)
def load_faq() -> List[Tuple[str, str, str]]:
    """(soru kalıbı, kısa cevap, ayrıntı) üçlüleri."""
    blocks = SOURCE.read_text(encoding="utf-8").split("\n## ")[1:]
    rows = []
    for block in blocks:
        pattern, short, detail = block.strip().split("\n", 2)
        # Sözcük başında aranır: "mum" sözcüğü "konumum" içinde bulunmaz
        rows.append((rf"(?<!\w)(?:{pattern})", short.removeprefix("> "), detail))
    return rows


def _about_shops(message: str) -> Optional[Dict[str, Any]]:
    provinces = provinces_in(message)
    text = tr_lower(message)
    brands = {shop[0] for shops in load_shops().values() for shop in shops}
    alone = provinces and len(text.split()) == 1
    if not provinces or not (alone or SHOPPING.search(text) or any(_has(text, brand.split()[0]) for brand in brands)):
        return None
    asked = [brand for brand in sorted(brands) if _has(text, brand.split()[0])]
    rows = [line for line in shop_lines(provinces[0]) if not asked or line.startswith(tuple(asked))]
    note = ""
    if not rows:
        note = f"Listemizde {provinces[0]} için {_join(asked)} yok, ama şunlar var:\n"
        rows = shop_lines(provinces[0])
    lines = note + "\n".join(f"- {line}" for line in rows)
    return {"reply": f"{provinces[0]} için sitedeki mağazalar", "items": [], "links": links_for(["magaza"]),
            "answer": f"{lines}\nGitmeden önce bir arayıp sorman iyi olur."}


def _about_catalog(text: str, perfumes: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    facts = catalog_facts(perfumes)
    links = links_for(["katalog"])
    if re.search(r"ne zaman|marka\w* (iyi|nasıl|kaliteli)|iyi marka", text):
        return None
    brand = max((name for name in facts["brands"] if _has(text, name)), key=len, default=None)
    if brand and re.search(r"var m|hangi|kaç|neler|parfümleri\s*$|parfümleri ne|^\S+( \S+)?( parfüm\w*)? (nasıl|öner\w*)", text) and not re.search(r"türk|nereli|hangi ülke|iyi mi|kaliteli", text):
        items = [item for item in perfumes if item["brand"] == brand]
        return {"reply": f"Katalogda {len(items)} {brand} parfümü var.", "links": links, "items": [_with_reason(item) for item in items[:3]],
                "answer": ", ".join(item["name"] for item in items) + "."}
    note = re.search(r"içinde|içeren|notalı|bulunan|geçen|(hangi )?parfüm\w* .*\bvar\b", text) and _about_note(text, perfumes)
    if note and note["items"]:
        return {**note, "reply": "Bu notayı taşıyanlardan birkaçı"}
    if re.search(r"(hangi|kaç|ne) marka|markalar", text):
        return {"reply": f'Katalogda {len(facts["brands"])} marka var.', "links": links, "items": [],
                "answer": ", ".join(name for name, _count in facts["brands"].most_common()) + "."}
    if re.search(r"kaç (tane )?(parfüm|koku)\w* (var|bulun)|kaç çeşit parfüm", text):
        genders, tiers = facts["genders"], facts["tiers"]
        return {"reply": f'Katalogda {facts["count"]} gerçek parfüm var.', "links": links, "items": [],
                "answer": f'{genders["kadın"]} kadın, {genders["erkek"]} erkek, {genders["unisex"]} unisex. Uygun fiyatlı arıyorsan {tiers["ekonomik"]} seçenek var.'}
    for pattern, title, order in RANKINGS:
        if re.search(pattern, text):
            pool = [item for item in perfumes if not re.search(r"kadın|erkek", text)
                    or item["gender_style"] in ("unisex", "kadın" if "kadın" in text else "erkek")]
            if title.startswith("Kullanıcı"):
                pool = [item for item in pool if item["review_count"]]
            if pool:
                return {"reply": title, "links": links, "items": [_with_reason(item) for item in sorted(pool, key=order)[:3]],
                        "answer": PRICE_NOTE if title.startswith("Ekonomik") else "Bunlar tahminî, teninde biraz farklı çıkabilir."}
    return None


def _about_site(text: str, fold: bool = False) -> Optional[Dict[str, Any]]:
    for code, item in load_guide().items():
        if re.search(item["pattern"].translate(ASCII) if fold else item["pattern"], text):
            return {"reply": item["title"] if code != "genel" else "Kokunu Bul'da neler var?", "answer": item["short"],
                    "items": [], "links": links_for([code] if code != "genel" else ["test", "katalog", "magaza"])}
    return None


def _ready(text: str, rows: List[Tuple[str, str, str]]) -> Optional[Dict[str, Any]]:
    return next(({"reply": short, "answer": detail, "items": []} for pattern, short, detail in rows if re.search(pattern, text)), None)


def _without_turkish_letters(text: str, perfumes: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """"parfum nereye sikilir" gibi Türkçe harfsiz yazımlar."""
    folded = text.translate(ASCII)
    if folded != text:
        return None
    found = _ready(folded, [(pattern.translate(ASCII), short, detail) for pattern, short, detail in load_faq()])
    return found or _about_site(folded, fold=True)


def is_wish(text: str) -> bool:
    """"Annem için gül kokulu hediye" bir istektir; kime ve ne istendiği belliyse öneri yapılır."""
    return bool(notes_in(text)) or re.search(r"anne|baba|kadın|erkek|kız|ferah|tatlı|çiçek|odun|hafif|temiz|teyze|hala\b|abla|abi", text) is not None


def faq_answer(perfumes: List[Dict[str, Any]], message: str, history: Optional[List[str]] = None) -> Optional[Dict[str, Any]]:
    """Soruya hazır bir bilgi uyuyorsa onu döndürür; cümle bir parfüm isteğiyse None."""
    text = tr_lower(message).strip()
    for alias, turkish in ALIASES.items():
        if re.search(rf"(?<!\w){alias}", f"{text} ") and ASKS.search(text):
            text = f"{text} ".replace(alias, turkish).strip()
    asks = ASKS.search(text)
    found = _about_shops(message) or _about_pair(text, perfumes)
    if found is None and (asks or PRICE.search(text)):
        found = _about_perfume(text, perfumes)
    if found is None and history and re.search(r"^peki|hangisi|^(o|bu|bunun|onun)\b", text):
        # Devam sorusu: parfümün adı bir önceki soruda kalmış olabilir
        found = _about_perfume(f"{tr_lower(history[-1])} {text}", perfumes)
    if found is None and "hediye" in text and is_wish(text) and not re.search(r"hediye (seç|test|bölüm)", text):
        return None
    found = found or _about_catalog(text, perfumes) or _ready(text, load_faq()) or _about_site(text)
    if found is None and asks and re.search(r"nasıl|nedir|\bne\b|anlat|hakkında|fark", text):
        found = _about_note(text, perfumes)
    found = found or _without_turkish_letters(text, perfumes)
    if found is None and re.search(r"(?<!\w)var m[ıi]", text) and not re.search(r"öner|tavsiye", text):
        found = {"reply": "Katalogda böyle bir şey bulamadım.", "items": [], "links": links_for(["katalog", "iletisim"]),
                 "answer": "Adını farklı yazıp katalogda da arayabilirsin. Eklenmesini istersen İletişim sayfasından bize yaz."}
    return {"mode": "basic", "links": [], **found, "followups": [item for item in IDEAS if item != message][:3]} if found else None
