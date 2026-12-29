"""MET Norway'den anlık hava durumu (CC BY 4.0, ticari kullanıma açık). Anahtar gerektirmez, konum kaydedilmez."""

import os
import time
from datetime import datetime, timezone
from typing import Any, Dict, Optional, Tuple

import httpx

WEATHER_URL = "https://api.met.no/weatherapi/locationforecast/2.0/compact"
TIMEOUT_SECONDS = 4.0
CACHE_TTL_SECONDS = 1800
FAILURE_TTL_SECONDS = 60
MAX_CACHE_ENTRIES = 200

# WMO hava kodları: (en büyük kod, açıklama, yağışlı mı)
CONDITIONS = (
    (0, "açık", False),
    (1, "az bulutlu", False),
    (2, "parçalı bulutlu", False),
    (3, "bulutlu", False),
    (48, "sisli", False),
    (57, "çiseli", True),
    (67, "yağmurlu", True),
    (77, "karlı", True),
    (82, "sağanak yağışlı", True),
    (86, "karlı", True),
    (99, "gök gürültülü sağanak", True),
)

# MET Norway simge adındaki sözcük ve ona denk gelen WMO kodu; ilk eşleşen kullanılır
SYMBOL_CODES = (("thunder", 95), ("snow", 73), ("sleet", 73), ("showers", 81), ("rain", 63), ("fog", 45),
                ("partlycloudy", 2), ("cloudy", 3), ("fair", 1), ("clearsky", 0))

_cache: Dict[Tuple[float, float], Tuple[float, Optional[Dict[str, Any]]]] = {}


def describe_weather(temperature: float, code: int) -> Dict[str, Any]:
    label, is_wet = next(((text, wet) for top, text, wet in CONDITIONS if code <= top), ("", False))
    return {"temperature": round(temperature), "condition": label, "is_wet": is_wet}


def user_agent() -> str:
    """Servis, isteği gönderen sitenin iletişim bilgisini zorunlu tutar."""
    contact = os.getenv("CONTACT_EMAIL", "").strip() or os.getenv("SITE_URL", "").strip() or "http://127.0.0.1:8000"
    return f"KokunuBul/1.0 {contact}"


def read_forecast(data: Dict[str, Any], now: Optional[datetime] = None) -> Dict[str, Any]:
    """İçinde bulunulan saatin sıcaklığını ve hava durumunu okur."""
    stamp = (now or datetime.now(timezone.utc)).strftime("%Y-%m-%dT%H:%M:%SZ")
    series = data["properties"]["timeseries"]
    if not series:
        raise ValueError("Tahmin boş")
    current = next((item for item in reversed(series) if item["time"] <= stamp), series[0])["data"]
    period = current.get("next_1_hours") or current["next_6_hours"]
    symbol = period["summary"]["symbol_code"]
    code = next((value for word, value in SYMBOL_CODES if word in symbol), 3)
    return describe_weather(float(current["instant"]["details"]["air_temperature"]), code)


async def fetch_weather(lat: float, lng: float) -> Dict[str, Any]:
    async with httpx.AsyncClient(timeout=TIMEOUT_SECONDS) as client:
        response = await client.get(
            WEATHER_URL, params={"lat": lat, "lon": lng}, headers={"User-Agent": user_agent()}
        )
        response.raise_for_status()
        return read_forecast(response.json())


async def get_weather(lat: float, lng: float) -> Optional[Dict[str, Any]]:
    """Hava durumunu döndürür; servise ulaşılamazsa None döner."""
    key = (round(lat, 1), round(lng, 1))  # Yaklaşık 10 km: tam konum dışarı gönderilmez
    now = time.monotonic()
    cached = _cache.get(key)
    if cached and now < cached[0]:
        return cached[1]
    try:
        weather: Optional[Dict[str, Any]] = await fetch_weather(*key)
        ttl = CACHE_TTL_SECONDS
    except (httpx.HTTPError, KeyError, TypeError, ValueError):
        weather, ttl = None, FAILURE_TTL_SECONDS
    if len(_cache) >= MAX_CACHE_ENTRIES:
        _cache.pop(next(iter(_cache)))
    _cache[key] = (now + ttl, weather)
    return weather


def clear_weather_cache() -> None:
    _cache.clear()
