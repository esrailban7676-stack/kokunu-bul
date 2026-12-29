"""OpenStreetMap Nominatim araması: gerçek mağazalar ve yazılan adresin konumu.

Kullanım kuralı gereği saniyede en fazla bir istek gönderilir, siteyi tanıtan User-Agent kullanılır
ve sonuçlar önbelleğe alınır. https://operations.osmfoundation.org/policies/nominatim/
"""

import asyncio
import math
import os
import time
from typing import Any, Dict, List

import httpx

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
TIMEOUT_SECONDS = 8.0
MIN_INTERVAL_SECONDS = 1.1
PLACE_TTL_SECONDS = 24 * 60 * 60
MAX_PLACES = 500
RESULT_LIMIT = 40  # Servisin bir istekte verdiği en fazla sonuç
CLOSE_RADIUS_M = 2500
SHOP_KINDS = (("[shop=perfumery]", "perfumery", "Parfümeri"), ("[shop=cosmetics]", "cosmetics", "Kozmetik"))

_next_slot = 0.0
_places: Dict[str, tuple] = {}


def user_agent() -> str:
    return f"KokunuBul/1.0 (+{os.getenv('SITE_URL', '').strip() or 'http://127.0.0.1:8000'})"


async def _wait_turn() -> None:
    """Sıradaki boş saniyeyi ayırır; bekleme sırasında başka istek aynı anı alamaz."""
    global _next_slot
    now = time.monotonic()
    slot = max(now, _next_slot)
    _next_slot = slot + MIN_INTERVAL_SECONDS
    if slot > now:
        await asyncio.sleep(slot - now)


async def query_nominatim(params: Dict[str, Any]) -> List[Dict[str, Any]]:
    await _wait_turn()
    async with httpx.AsyncClient(timeout=TIMEOUT_SECONDS) as client:
        response = await client.get(
            NOMINATIM_URL,
            params={"format": "jsonv2", "addressdetails": 1, "accept-language": "tr", **params},
            headers={"User-Agent": user_agent()},
        )
        response.raise_for_status()
        data = response.json()
    if not isinstance(data, list):
        raise ValueError("Beklenmeyen yanıt")
    return data


def _address(parts: Dict[str, Any]) -> str:
    street = " ".join(str(parts[key]) for key in ("road", "house_number") if parts.get(key))
    area = next((parts[key] for key in ("suburb", "neighbourhood", "quarter") if parts.get(key)), "")
    town = next((parts[key] for key in ("town", "city_district", "county") if parts.get(key)), "")
    city = parts.get("province") or parts.get("city") or parts.get("state") or ""
    return ", ".join(dict.fromkeys(str(part) for part in (street, area, town, city) if part))


def _viewbox(lat: float, lng: float, radius: int) -> str:
    d_lat = radius / 111_320.0
    d_lng = radius / (111_320.0 * max(0.1, math.cos(math.radians(lat))))
    return f"{lng - d_lng:.4f},{lat + d_lat:.4f},{lng + d_lng:.4f},{lat - d_lat:.4f}"


async def fetch_shops(lat: float, lng: float, radius: int) -> List[Dict[str, Any]]:
    """Verilen çevredeki adı kayıtlı parfümeri ve kozmetik mağazaları."""
    shops: Dict[str, Dict[str, Any]] = {}
    for query, kind, label in SHOP_KINDS:
        rows = await query_nominatim(
            {"q": query, "bounded": 1, "viewbox": _viewbox(lat, lng, radius), "limit": RESULT_LIMIT}
        )
        if len(rows) >= RESULT_LIMIT and radius > CLOSE_RADIUS_M:
            # Liste doldu: kalabalık yerde en yakındakiler dışarıda kalmasın diye yakın çevre ayrıca sorulur
            rows += await query_nominatim(
                {"q": query, "bounded": 1, "viewbox": _viewbox(lat, lng, CLOSE_RADIUS_M), "limit": RESULT_LIMIT}
            )
        for row in rows:
            name = str(row.get("name") or "").strip()
            if not name or row.get("type") != kind:
                continue
            shop_id = f"osm-{row['osm_type']}-{row['osm_id']}"
            shops[shop_id] = {
                "id": shop_id, "name": name[:120], "category": label, "lat": float(row["lat"]), "lng": float(row["lon"]),
                "address": _address(row.get("address") or {})[:220] or "Adresi haritada görebilirsin",
            }
    return list(shops.values())


async def find_place(text: str) -> List[Dict[str, Any]]:
    """Mahalle, ilçe, cadde veya AVM adını Türkiye içinde konuma çevirir."""
    key = " ".join(text.lower().split())
    cached = _places.get(key)
    if cached and time.monotonic() < cached[0]:
        return cached[1]
    rows = await query_nominatim({"q": text, "countrycodes": "tr", "limit": 4})
    found, seen = [], set()
    for row in rows:
        parts = [part.strip() for part in str(row.get("display_name", "")).split(",")]
        label = ", ".join([part for part in parts if part != "Türkiye" and "Bölgesi" not in part and not part.isdigit()][:4])
        if label and label not in seen:
            seen.add(label)
            found.append({"label": label[:140], "lat": float(row["lat"]), "lng": float(row["lon"])})
    if len(_places) >= MAX_PLACES:
        _places.pop(next(iter(_places)))
    _places[key] = (time.monotonic() + PLACE_TTL_SECONDS, found)
    return found


def clear_places() -> None:
    _places.clear()
