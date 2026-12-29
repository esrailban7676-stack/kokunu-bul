"""OpenStreetMap verisiyle yakındaki parfümcüler. Konum kaydedilmez, sonuç 6 saat önbellekte kalır."""

import math
import time
from typing import Any, Dict, List, Optional, Tuple

import httpx

try:
    from backend.osm_search import fetch_shops
except ImportError:
    from osm_search import fetch_shops

CACHE_TTL_SECONDS = 6 * 60 * 60
MAX_RESULTS = 40
ROUNDING_MARGIN_M = 1000
EARTH_RADIUS_M = 6_371_000.0
PRIVACY_NOTE = "Konumun yalnızca anlık sorgu için kullanıldı, kaydedilmedi."


def haversine_meters(lat1: float, lng1: float, lat2: float, lng2: float) -> int:
    """Compute great-circle distance in meters between two WGS84 points."""
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi, d_lambda = math.radians(lat2 - lat1), math.radians(lng2 - lng1)
    a = math.sin(d_phi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    return int(round(EARTH_RADIUS_M * 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))))


def build_search_url(lat: float, lng: float) -> str:
    """Harita servisi yanıt vermezse kullanıcının gidebileceği hazır arama."""
    return f"https://www.google.com/maps/search/parf%C3%BCmeri/@{lat:.3f},{lng:.3f},14z"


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
    # Asıl aranan parfümcüdür: önce en yakın parfümeriler, ardından kozmetik mağazaları
    ranked.sort(key=lambda item: (item["category"] != "Parfümeri", item["distance_m"], item["name"]))
    return ranked[:MAX_RESULTS]


async def find_nearby_shops(lat: float, lng: float, radius: int = 5000) -> Dict[str, Any]:
    """Find nearby perfumery shops using cache and OpenStreetMap."""
    cache_key = shops_cache.make_key(lat, lng, radius)
    cached_entry = shops_cache.get(cache_key)
    if cached_entry is not None:
        source, raw_shops = cached_entry
        items = _rank_shops(raw_shops, lat, lng, radius)
        return {
            "items": items, "total": len(items), "radius_m": radius, "search_url": build_search_url(lat, lng),
            "source": source, "cached": True, "privacy_note": PRIVACY_NOTE,
        }

    source = "openstreetmap"
    try:
        # Dışarıya tam konum değil, yaklaşık 1 km'ye yuvarlanmış nokta gider
        raw_shops = await fetch_shops(cache_key[0], cache_key[1], radius + ROUNDING_MARGIN_M)
        shops_cache.set(cache_key, source, raw_shops)
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        # Doğrulanmamış adres göstermek yerine servis durumunu bildirir; hata önbelleğe alınmaz
        raw_shops, source = [], "unavailable"

    items = _rank_shops(raw_shops, lat, lng, radius)
    return {
        "items": items, "total": len(items), "radius_m": radius, "search_url": build_search_url(lat, lng),
        "source": source, "cached": False, "privacy_note": PRIVACY_NOTE,
    }
