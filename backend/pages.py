"""Sunucuda üretilen sayfalar: parfüm sayfası, site haritası ve robots.txt."""

from html import escape
import json
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import HTMLResponse, RedirectResponse, Response

try:
    from backend.database import list_perfumes
    from backend.notes import note_paths, note_url
    from backend.pairings import get_perfume_pairings
    from backend.verification import get_site_url
except ImportError:
    from database import list_perfumes
    from notes import note_paths, note_url
    from pairings import get_perfume_pairings
    from verification import get_site_url

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
TEMPLATE = Path(__file__).resolve().parent / "templates" / "perfume.html"
PUBLIC_PAGES = ("", "quiz.html", "catalog.html", "danisman.html", "gift.html", "stores.html", "indir.html",
                "gizlilik.html", "kosullar.html", "iletisim.html")
TIER_LABELS = {"ekonomik": "Ekonomik", "orta": "Orta", "lüks": "Lüks"}
GENDER_LABELS = {"kadın": "Kadın", "erkek": "Erkek", "unisex": "Unisex"}
CONCENTRATIONS = {"EDT": "Eau de Toilette", "EDP": "Eau de Parfum", "Extrait": "Extrait de Parfum"}
SCENT_BY_TAG = {
    "gül": "floral", "yasemin": "floral", "pudralı": "floral", "meyveli": "floral", "misk": "aromatic",
    "lavanta": "aromatic", "narenciye": "citrus", "deniz": "marine", "odunsu": "spicy", "baharatlı": "spicy",
    "amber": "spicy", "vanilya": "gourmand",
}
HTML_HEADERS = {"Cache-Control": "public, max-age=300, must-revalidate"}
router = APIRouter()


def _base_url(request: Request) -> str:
    return get_site_url() or str(request.base_url).rstrip("/")


def _find(perfume_id: int, catalog: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
    for item in catalog if catalog is not None else list_perfumes():
        if item["id"] == perfume_id:
            return item
    raise HTTPException(status_code=404, detail="Not Found")


def _chips(notes: str) -> str:
    items = [part.strip() for part in notes.split(",") if part.strip()]
    return "".join(f'<li><a href="{note_url(note)}">{escape(note)}</a></li>' for note in items)


def _meter(label: str, score: int) -> str:
    dots = "".join(f'<i class="{"is-on" if index < score else ""}"></i>' for index in range(5))
    return f'<div class="pf-meter"><span>{label}</span><span class="pf-dots" aria-hidden="true">{dots}</span><strong>{score}/5</strong></div>'


def _similar_cards(items: List[Dict[str, Any]], catalog: List[Dict[str, Any]]) -> str:
    by_id = {item["id"]: item for item in catalog}
    cards = []
    for item in items:
        full = by_id[item["id"]]
        cards.append(
            f'<a class="hm-card" href="{full["page_url"]}">'
            f'<img src="{full["image_url"]}" alt="" width="640" height="480" loading="lazy" decoding="async">'
            f'<div class="hm-card-meta"><span>{escape(full["brand"])}</span><span>{escape(item["relation_label"])}</span></div>'
            f'<h3>{escape(full["name"])}</h3><p class="pf-why">{escape(item["pairing_reason"])}</p></a>'
        )
    return "".join(cards)


def _structured_data(perfume: Dict[str, Any], url: str, image: str) -> str:
    data: Dict[str, Any] = {
        "@context": "https://schema.org", "@type": "Product", "name": f"{perfume['brand']} {perfume['name']}",
        "brand": {"@type": "Brand", "name": perfume["brand"]}, "category": "Parfüm",
        "description": perfume["description"], "url": url, "image": image,
    }
    if perfume["review_count"]:  # Puan yalnızca gerçek yorum varsa yazılır
        data["aggregateRating"] = {
            "@type": "AggregateRating", "ratingValue": perfume["average_rating"], "reviewCount": perfume["review_count"],
        }
    return json.dumps(data, ensure_ascii=False).replace("<", "\\u003c")


@router.get("/parfum/{slug}")
def perfume_page(slug: str, request: Request) -> Response:
    raw_id = slug.rsplit("-", 1)[-1]
    if not (raw_id.isascii() and raw_id.isdigit() and len(raw_id) < 10):
        raise HTTPException(status_code=404, detail="Not Found")
    catalog = list_perfumes()
    perfume = _find(int(raw_id), catalog)
    if request.url.path != perfume["page_url"]:
        return RedirectResponse(perfume["page_url"], status_code=301)

    base = _base_url(request)
    url = f"{base}{perfume['page_url']}"
    photo = f"{base}{perfume['image_url']}"
    title = f"{perfume['brand']} {perfume['name']}"
    pairings = get_perfume_pairings(catalog, perfume["id"])
    is_real_photo = "/gercek/" in perfume["image_url"]
    values = {
        "scent": SCENT_BY_TAG.get((perfume["floral_tags"] or ["gül"])[0], "floral"), "title": escape(title), "brand": escape(perfume["brand"]), "name": escape(perfume["name"]),
        "description": escape(perfume["description"]), "url": escape(url), "photo": escape(photo),
        "meta": escape(f"{title} notaları, kalıcılığı, mevsimi ve benzer parfümler. {perfume['description']}"),
        "art": escape(perfume["image_url"]),
        "art_alt": escape(f"{title} şişesi" if is_real_photo else f"{title} için temsilî görsel"),
        "art_note": "" if is_real_photo else '<figcaption>Temsilî görsel, ürünün gerçek şişesi farklıdır.</figcaption>',
        "gender": GENDER_LABELS[perfume["gender_style"]],
        "tier": TIER_LABELS[perfume["price_tier"]], "concentration": CONCENTRATIONS[perfume["concentration"]],
        "top": _chips(perfume["top_notes"]), "heart": _chips(perfume["heart_notes"]), "base": _chips(perfume["base_notes"]),
        "meters": _meter("Kalıcılık", perfume["longevity_score"]) + _meter("Yayılım", perfume["sillage_score"]),
        "seasons": escape(", ".join(perfume["seasons"])), "occasions": escape(", ".join(perfume["occasions"])),
        "similar": _similar_cards(pairings["similar"], catalog),
        "layering": _similar_cards(pairings["layering"], catalog),
        "jsonld": _structured_data(perfume, url, photo),
        "data": escape(json.dumps(perfume, ensure_ascii=False)),
    }
    html = TEMPLATE.read_text(encoding="utf-8")
    head, *parts = html.split("{{")
    # Tek geçişte doldurulur; parfüm metninde geçen {{...}} yeniden yorumlanmaz
    body = head + "".join(values[key] + rest for key, rest in (part.split("}}", 1) for part in parts))
    return HTMLResponse(body, headers=HTML_HEADERS)


@router.get("/robots.txt")
def robots(request: Request) -> Response:
    body = f"User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {_base_url(request)}/sitemap.xml\n"
    return Response(body, media_type="text/plain", headers=HTML_HEADERS)


@router.get("/sitemap.xml")
def sitemap(request: Request) -> Response:
    base = _base_url(request)
    paths = [f"/{page}" for page in PUBLIC_PAGES] + note_paths() + [item["page_url"] for item in list_perfumes()]
    urls = "".join(f"<url><loc>{escape(base + path)}</loc></url>" for path in paths)
    xml = f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>'
    return Response(xml, media_type="application/xml", headers=HTML_HEADERS)


def render_static_page(name: str) -> Optional[HTMLResponse]:
    """Paylaşım kartlarındaki görsel adresini tam adrese çevirir; sosyal ağlar göreli adresi okuyamaz."""
    path = FRONTEND_DIR / (name or "index.html")
    site = get_site_url()
    if not path.is_file():
        return None
    html = path.read_text(encoding="utf-8").replace('content="/assets/', f'content="{site}/assets/')
    return HTMLResponse(html, headers=HTML_HEADERS)


def _make_static_handler(name: str):
    def handler() -> Response:
        page = render_static_page(name)
        if page is None:
            raise HTTPException(status_code=404, detail="Not Found")
        return page

    return handler


for _page in PUBLIC_PAGES:
    router.get(f"/{_page}")(_make_static_handler(_page))
