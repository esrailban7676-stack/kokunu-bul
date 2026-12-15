"""Privacy-friendly nearby perfumery finder with Overpass API, fallback data, and 10-min cache."""

import math
import time
from typing import Any, Dict, List, Optional, Tuple

import httpx

try:
    from backend.fallback_shops import FALLBACK_SHOPS
except ImportError:
    from fallback_shops import FALLBACK_SHOPS

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
OVERPASS_TIMEOUT_SECONDS = 6.0
CACHE_TTL_SECONDS = 600
MAX_RESULTS = 25
EARTH_RADIUS_M = 6_371_000.0
PRIVACY_NOTE = "Konumunuz yalnızca anlık sorgu için kullanıldı, kaydedilmedi."


def haversine_meters(lat1: float, lng1: float, lat2: float, lng2: float) -> int:
    """Compute great-circle distance in meters between two WGS84 points."""
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi, d_lambda = math.radians(lat2 - lat1), math.radians(lng2 - lng1)
    a = math.sin(d_phi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    return int(round(EARTH_RADIUS_M * 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))))


def build_directions_url(lat: float, lng: float) -> str:
    return f"https://www.google.com/maps/dir/?api=1&destination={lat:.6f},{lng:.6f}"


class RegionalShopsCache:
    """Bounded in-memory TTL cache keyed by coarse (~1.1 km) regional buckets."""

    def __init__(self, ttl_seconds: int = CACHE_TTL_SECONDS, max_entries: int = 200) -> None:
        self.ttl_seconds = ttl_seconds
        self.max_entries = max_entries
        self._store: Dict[Tuple[float, float, int], Tuple[float, str, List[Dict[str, Any]]]] = {}

    @staticmethod
    def make_key(lat: float, lng: float, radius: int) -> Tuple[float, float, int]:
        return (round(lat, 2), round(lng, 2), radius)

    def get(self, key: Tuple[float, float, int]) -> Optional[Tuple[str, List[Dict[str, Any]]]]:
        entry = self._store.get(key)
        if not entry:
            return None
        expires_at, source, shops = entry
        if time.monotonic() >= expires_at:
            self._store.pop(key, None)
            return None
        return source, shops

    def set(self, key: Tuple[float, float, int], source: str, shops: List[Dict[str, Any]]) -> None:
        now = time.monotonic()
        if len(self._store) >= self.max_entries:
            for k in [k for k, v in self._store.items() if now >= v[0]]:
                self._store.pop(k, None)
            if len(self._store) >= self.max_entries:
                self._store.pop(next(iter(self._store)), None)
        self._store[key] = (now + self.ttl_seconds, source, shops)

    def clear(self) -> None:
        self._store.clear()


shops_cache = RegionalShopsCache()


def _format_osm_address(tags: Dict[str, Any]) -> str:
    keys = ("addr:street", "addr:housenumber", "addr:suburb", "addr:district", "addr:city")
    cleaned = [str(tags.get(k, "")).strip() for k in keys if str(tags.get(k, "")).strip()]
    if cleaned:
        return ", ".join(cleaned)
    return str(tags.get("addr:full", "")).strip() or "Adres bilgisi harita üzerinden görüntülenebilir"


def _parse_overpass_elements(elements: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    parsed: List[Dict[str, Any]] = []
    seen = set()
    for el in elements:
        tags = el.get("tags") or {}
        lat = el.get("lat") if "lat" in el else (el.get("center") or {}).get("lat")
        lng = el.get("lon") if "lon" in el else (el.get("center") or {}).get("lon")
        if lat is None or lng is None:
            continue
        category = "Parfümeri" if str(tags.get("shop", "")).lower() == "perfumery" else "Kozmetik"
        name = str(tags.get("name") or tags.get("brand") or f"Yakındaki {category}").strip()
        dedup_key = (name.lower(), round(float(lat), 4), round(float(lng), 4))
        if dedup_key in seen:
            continue
        seen.add(dedup_key)
        parsed.append({
            "id": f"osm-{el.get('type', 'node')}-{el.get('id', len(parsed))}",
            "name": name[:120],
            "category": category,
            "lat": float(lat),
            "lng": float(lng),
            "address": _format_osm_address(tags)[:220],
        })
    return parsed


async def fetch_overpass_shops(lat: float, lng: float, radius: int) -> List[Dict[str, Any]]:
    """Query OpenStreetMap Overpass API for perfumery and cosmetics shops."""
    query = (
        f"[out:json][timeout:{int(OVERPASS_TIMEOUT_SECONDS)}];("
        f'nwr["shop"="perfumery"](around:{radius},{lat:.5f},{lng:.5f});'
        f'nwr["shop"="cosmetics"](around:{radius},{lat:.5f},{lng:.5f});'
        f");out center 40;"
    )
    headers = {"User-Agent": "KokunuBul/1.0 (+https://kokunu-bul.local)"}
    async with httpx.AsyncClient(timeout=OVERPASS_TIMEOUT_SECONDS) as client:
        response = await client.post(OVERPASS_URL, data={"data": query}, headers=headers)
        response.raise_for_status()
        payload = response.json()
    return _parse_overpass_elements(payload.get("elements") or [])


def _rank_shops(
    candidates: List[Dict[str, Any]], lat: float, lng: float, radius: int
) -> List[Dict[str, Any]]:
    ranked: List[Dict[str, Any]] = []
    for shop in candidates:
        s_lat, s_lng = float(shop["lat"]), float(shop["lng"])
        distance_m = haversine_meters(lat, lng, s_lat, s_lng)
        if distance_m > radius:
            continue
        ranked.append({
            "id": str(shop["id"]),
            "name": str(shop["name"]),
            "category": str(shop["category"]),
            "lat": s_lat,
            "lng": s_lng,
            "address": str(shop["address"]),
            "distance_m": distance_m,
            "distance_km": round(distance_m / 1000.0, 2),
            "directions_url": build_directions_url(s_lat, s_lng),
        })
    ranked.sort(key=lambda item: (item["distance_m"], item["name"]))
    return ranked[:MAX_RESULTS]


async def find_nearby_shops(lat: float, lng: float, radius: int = 5000) -> Dict[str, Any]:
    """Find nearby perfumery shops using cache, Overpass API, and local fallback."""
    cache_key = shops_cache.make_key(lat, lng, radius)
    cached_entry = shops_cache.get(cache_key)
    if cached_entry is not None:
        source, raw_shops = cached_entry
        items = _rank_shops(raw_shops, lat, lng, radius)
        return {
            "items": items, "total": len(items), "radius_m": radius,
            "source": source, "cached": True, "privacy_note": PRIVACY_NOTE,
        }

    source = "overpass"
    try:
        raw_shops = await fetch_overpass_shops(lat, lng, radius)
        if not raw_shops and _rank_shops(FALLBACK_SHOPS, lat, lng, radius):
            raw_shops, source = FALLBACK_SHOPS, "fallback"
    except Exception:
        raw_shops, source = FALLBACK_SHOPS, "fallback"

    shops_cache.set(cache_key, source, raw_shops)
    items = _rank_shops(raw_shops, lat, lng, radius)
    return {
        "items": items, "total": len(items), "radius_m": radius,
        "source": source, "cached": False, "privacy_note": PRIVACY_NOTE,
    }
