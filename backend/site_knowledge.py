"""Sitenin kendisi hakkında bilgi: bölümler, katalog özeti ve 81 ilin mağazaları. Yapay zekâ ve hazır cevaplar kullanır."""

from collections import Counter
from functools import lru_cache
from pathlib import Path
import re
from typing import Any, Dict, List, Tuple

try:
    from backend.catalog_query import tr_lower
    from backend.notes import load_notes
except ImportError:
    from catalog_query import tr_lower
    from notes import load_notes

ROOT = Path(__file__).resolve().parent.parent
GUIDE = ROOT / "data" / "site_rehberi.txt"
SHOPS = (ROOT / "frontend" / "js" / "province-shops.js", ROOT / "frontend" / "js" / "original-shops.js")
PROVINCE_LINE = re.compile(r'^\s*(?:\{ name: )?"([^"]+)"(?:, lat|: \[)')
SHOP_LINE = re.compile(r'^\s*\["([^"]*)", "([^"]*)", "([^"]*)", "([^"]*)"\]')
# İl adının ardından yalnızca ek gelebilir; "Van" adı "vanilya" içinde aranmaz
SUFFIX = r"(?:['’]?(?:y?[ıiuüae]|n[ıiuü]n|[dt][ae](?:ki(?:ler)?)?|[dt][ae]n|l[ıiuü]))?(?!\w)"


@lru_cache(maxsize=1)
def load_guide() -> Dict[str, Dict[str, str]]:
    guide = {}
    for line in GUIDE.read_text(encoding="utf-8").splitlines():
        if line and not line.startswith("#"):
            code, title, path, words, short, text = line.split("|")
            guide[code] = {"title": title, "path": path, "short": short, "text": text,
                           "pattern": "|".join(rf"(?<!\w)(?:{word})" for word in words.replace("/", "|").split(";"))}
    return guide


@lru_cache(maxsize=1)
def load_shops() -> Dict[str, List[Tuple[str, str, str, str]]]:
    """Mağazalar tek yerde, arayüz dosyalarında durur; burada yalnızca okunur."""
    shops: Dict[str, List[Tuple[str, str, str, str]]] = {}
    for source in SHOPS:
        province = ""
        for line in source.read_text(encoding="utf-8").splitlines():
            heading, shop = PROVINCE_LINE.match(line), SHOP_LINE.match(line)
            if heading:
                province = heading[1]
                shops.setdefault(province, [])
            elif shop and province:
                shops[province].append(shop.groups())
    return shops


def provinces_in(text: str) -> List[str]:
    lowered = tr_lower(text).replace("baş ağrı", "")
    return [name for name in load_shops() if re.search(rf"(?<!\w){re.escape(tr_lower(name))}{SUFFIX}", lowered)]


def shop_lines(province: str) -> List[str]:
    return [f"{brand} {branch}: {address}" + (f", {phone}" if phone else "") for brand, branch, address, phone in load_shops()[province]]


def catalog_facts(perfumes: List[Dict[str, Any]]) -> Dict[str, Any]:
    brands = Counter(item["brand"] for item in perfumes)
    return {"count": len(perfumes), "brands": brands, "genders": Counter(item["gender_style"] for item in perfumes),
            "tiers": Counter(item["price_tier"] for item in perfumes)}


def links_for(codes: Any) -> List[Dict[str, str]]:
    """Bölüm kodlarını gerçek sayfa bağlantılarına çevirir; bilinmeyen kod atılır, adres modelden alınmaz."""
    guide, found = load_guide(), {}
    for code in codes if isinstance(codes, list) else []:
        if isinstance(code, str) and code in guide and guide[code]["title"] not in found:
            found[guide[code]["title"]] = guide[code]["path"]
    return [{"title": title, "path": path} for title, path in found.items()][:3]


def site_brief(perfumes: List[Dict[str, Any]], texts: List[str]) -> str:
    """Yapay zekâya verilen site bilgisi. Mağaza adresleri yalnızca sözü geçen iller için eklenir."""
    facts = catalog_facts(perfumes)
    sections = "\n".join(f'{code}: {item["title"]}. {item["text"]}' for code, item in load_guide().items())
    notes = "\n".join(f'{note["name"]}: {note["text"]}' for note in load_notes().values())
    named = list(dict.fromkeys(name for text in texts for name in provinces_in(text)))[:3]
    shops = "\n".join(f"{name}: " + "; ".join(shop_lines(name)) for name in named)
    counts = ", ".join(f"{name} {count}" for name, count in facts["brands"].most_common())
    return (
        f"SİTE BÖLÜMLERİ (kod: bilgi):\n{sections}\n\n"
        f'KATALOG ÖZETİ: {facts["count"]} parfüm, {len(facts["brands"])} marka. Cinsiyete göre {dict(facts["genders"])}, '
        f'fiyat düzeyine göre {dict(facts["tiers"])}. Markalar ve parfüm sayıları: {counts}.\n\n'
        f"NOTA ANSİKLOPEDİSİ:\n{notes}\n\n"
        f"MAĞAZALAR: Sitede {len(load_shops())} ilin mağazaları var. "
        + (f"Sözü geçen iller:\n{shops}" if shops else "Adres için ziyaretçinin ilini yazmasını iste.")
    )
