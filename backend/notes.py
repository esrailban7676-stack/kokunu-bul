"""Nota ansiklopedisi: nota listesi ve her notanın kendi sayfası."""

from collections import Counter
from functools import lru_cache
from html import escape
from pathlib import Path
from typing import Any, Dict, List, Tuple
from urllib.parse import quote

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import HTMLResponse, Response

try:
    from backend.database import list_perfumes
    from backend.perfume_links import slugify
    from backend.verification import get_site_url
except ImportError:
    from database import list_perfumes
    from perfume_links import slugify
    from verification import get_site_url

BASE_DIR = Path(__file__).resolve().parent
SOURCE = BASE_DIR.parent / "data" / "ceviriler" / "nota-ansiklopedisi.txt"
TEMPLATE = BASE_DIR / "templates" / "notes.html"
HTML_HEADERS = {"Cache-Control": "public, max-age=300, must-revalidate"}
CARD_LIMIT = 12
PARTNER_LIMIT = 8
LAYERS = (("top_notes", "Üst"), ("heart_notes", "Kalp"), ("base_notes", "Dip"))
# Aile: görünen ad, sayfa rengi
FAMILIES: Dict[str, Tuple[str, str]] = {
    "çiçek": ("Çiçekler", "floral"), "narenciye": ("Narenciye", "citrus"), "meyve": ("Meyveler", "floral"),
    "odun": ("Ağaç ve yosunlar", "spicy"), "baharat": ("Baharatlar", "spicy"),
    "aromatik": ("Aromatik otlar", "aromatic"), "yeşil": ("Çay ve yeşillik", "gourmand"),
    "tatlı": ("Tatlı ve gurme", "gourmand"), "reçine": ("Amber ve reçineler", "citrus"),
    "misk": ("Misk ve ten", "aromatic"), "deniz": ("Deniz", "marine"), "deri": ("Deri ve tütün", "spicy"),
}
router = APIRouter()


@lru_cache(maxsize=1)
def load_notes() -> Dict[str, Dict[str, Any]]:
    """Slug ile erişilen notalar. Dosyanın yalnızca Türkçe sütunları okunur."""
    notes: Dict[str, Dict[str, Any]] = {}
    for line in SOURCE.read_text(encoding="utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        name, family, aliases, text = line.split("|")[:4]
        names = [name, *(item for item in aliases.split(";") if item)]
        notes[slugify(name)] = {"slug": slugify(name), "name": name, "family": family, "names": names, "text": text}
    return notes


@lru_cache(maxsize=1)
def _slug_by_name() -> Dict[str, str]:
    return {name: slug for slug, note in load_notes().items() for name in note["names"]}


def note_url(name: str) -> str:
    """Notanın sayfası; ansiklopedide yoksa katalog araması."""
    slug = _slug_by_name().get(name)
    return f"/nota/{slug}" if slug else f"/catalog.html?q={quote(name)}"


def _note_slugs(perfume: Dict[str, Any], layer: str) -> List[str]:
    known = _slug_by_name()
    parts = (part.strip() for part in perfume[layer].split(","))
    return list(dict.fromkeys(known[part] for part in parts if part in known))


def _all_slugs(perfume: Dict[str, Any]) -> List[str]:
    return list(dict.fromkeys(slug for layer, _label in LAYERS for slug in _note_slugs(perfume, layer)))


def _render(request: Request, *, title: str, meta: str, path: str, scent: str, content: str) -> HTMLResponse:
    base = get_site_url() or str(request.base_url).rstrip("/")
    values = {"title": escape(title), "meta": escape(meta), "url": escape(f"{base}{path}"),
              "photo": escape(f"{base}/assets/perfumes/floral-rose.webp"), "scent": scent, "content": content}
    head, *parts = TEMPLATE.read_text(encoding="utf-8").split("{{")
    body = head + "".join(values[key] + rest for key, rest in (part.split("}}", 1) for part in parts))
    return HTMLResponse(body, headers=HTML_HEADERS)


@router.get("/notalar")
def notes_index(request: Request) -> Response:
    counts = Counter(slug for perfume in list_perfumes() for slug in _all_slugs(perfume))
    sections = []
    for family, (label, scent) in FAMILIES.items():
        cards = "".join(
            f'<li data-names="{escape(" ".join(note["names"]))}"><a href="/nota/{note["slug"]}">'
            f'<strong>{escape(note["name"])}</strong><span>{escape(note["text"])}</span>'
            f'<small>{counts[note["slug"]]} parfüm</small></a></li>'
            for note in load_notes().values() if note["family"] == family
        )
        sections.append(f'<section class="nt-family" data-scent="{scent}"><h2>{label}</h2><ul>{cards}</ul></section>')
    content = (
        '<div class="pg-hero"><div class="hm-wrap"><h1>Nota ansiklopedisi</h1>'
        "<p>Her nota nasıl kokar, hangi parfümlerde geçer? Merak ettiğine dokun.</p>"
        '<div class="search-wrap"><input id="noteSearch" class="catalog-search-input" type="search" maxlength="40"'
        ' autocomplete="off" placeholder="Örneğin vanilya, misk, sedir" aria-label="Nota ara"></div></div></div>'
        '<div class="hm-wrap nt-body"><p id="noteEmpty" class="nt-empty" role="status" hidden>'
        'Bu adla bir nota bulamadık. Başka bir ad dene.</p>' + "".join(sections) + "</div>"
    )
    return _render(request, title="Nota Ansiklopedisi", path="/notalar", scent="gourmand", content=content,
                   meta="Parfüm notaları nasıl kokar? Gülden oud'a bütün notalar ve geçtikleri parfümler.")


def _perfume_cards(perfumes: List[Dict[str, Any]]) -> str:
    return "".join(
        f'<a class="hm-card" href="{item["page_url"]}">'
        f'<img src="{escape(item["image_url"])}" alt="" width="640" height="480" loading="lazy" decoding="async">'
        f'<div class="hm-card-meta"><span>{escape(item["brand"])}</span></div>'
        f'<h3>{escape(item["name"])}</h3><p class="pf-why">{escape(item["description"])}</p></a>'
        for item in perfumes
    )


@router.get("/nota/{slug}")
def note_page(slug: str, request: Request) -> Response:
    notes = load_notes()
    note = notes.get(slug)
    if note is None:
        raise HTTPException(status_code=404, detail="Not Found")
    perfumes = [item for item in list_perfumes() if slug in _all_slugs(item)]
    layers = {label: sum(1 for item in perfumes if slug in _note_slugs(item, key)) for key, label in LAYERS}
    partners = Counter(other for item in perfumes for other in _all_slugs(item) if other != slug)
    label, scent = FAMILIES[note["family"]]

    most = max(layers.values(), default=0) or 1
    bars = "".join(
        f'<div class="nt-layer"><span>{name}</span><meter min="0" max="{most}" value="{count}">{count}</meter>'
        f"<strong>{count} parfüm</strong></div>" for name, count in layers.items()
    )
    variants = "".join(f"<li>{escape(name)}</li>" for name in note["names"][1:])
    partner_links = "".join(
        f'<li><a href="/nota/{other}">{escape(notes[other]["name"])}</a></li>'
        for other, _count in partners.most_common(PARTNER_LIMIT)
    )
    more = ""
    searchable = all(note["name"] in name for name in note["names"])
    shown = perfumes[:CARD_LIMIT] if searchable else perfumes
    if len(perfumes) > len(shown):
        more = f'<p class="nt-more"><a class="hm-btn" href="/catalog.html?q={quote(note["name"])}">Hepsini katalogda gör</a></p>'
    content = (
        f'<div class="pg-hero"><div class="hm-wrap"><p class="nt-back"><a href="/notalar">Nota ansiklopedisi</a></p>'
        f'<h1>{escape(note["name"])}</h1><p>{escape(note["text"])}</p>'
        f'<ul class="pf-facts"><li>{label}</li></ul></div></div><div class="hm-wrap pf-body">'
        f'<section><h2 class="hm-title">Parfümün neresinde duyulur?</h2><div class="nt-layers">{bars}</div>'
        '<p class="image-note">Sayılar katalogumuzdaki parfümlere göredir. Bir parfüm notayı birden fazla katmanda taşıyabilir.</p></section>'
        + (f'<section><h2 class="hm-title">Bu başlıktaki notalar</h2><ul class="nt-chips">{variants}</ul></section>' if variants else "")
        + (f'<section class="pf-notes-links"><h2 class="hm-title">En çok birlikte kullanıldığı notalar</h2><ul class="nt-chips">{partner_links}</ul></section>' if partner_links else "")
        + (f'<section><h2 class="hm-title">Bu notayı taşıyan parfümler</h2><div class="hm-cards">{_perfume_cards(shown)}</div>{more}</section>' if perfumes else "")
        + "</div>"
    )
    return _render(request, title=f"{note['name']} notası", path=f"/nota/{slug}", scent=scent, content=content,
                   meta=f"{note['name']} parfümde nasıl kokar? {note['text']}")


def note_paths() -> List[str]:
    return ["/notalar", *(f"/nota/{slug}" for slug in load_notes())]
