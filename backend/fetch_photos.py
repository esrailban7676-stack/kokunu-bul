"""Lisansı uygun gerçek şişe fotoğraflarını indirir: python -m backend.fetch_photos

Fotoğraflar frontend/assets/perfumes/gercek/ klasörüne yazılır. Site, bu klasörde aynı adlı dosya
varsa temsilî görsel yerine onu kullanır (backend/seed_data.py). Var olan dosyanın üzerine yazılmaz.

--ham: kırpılmamış büyük fotoğrafları data/foto_ham/ klasörüne indirir; kırpılıp WebP yapılınca siteye konur.
"""

import json
import os
import sys
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ROOT / "data" / "photo_sources.json"
PHOTO_DIR = ROOT / "frontend" / "assets" / "perfumes" / "gercek"
ORIGINAL_DIR = ROOT / "data" / "foto_ham"
ALLOWED_PREFIXES = ("https://images.unsplash.com/photo-", "https://images.pexels.com/photos/")
MAX_BYTES = 6_000_000


def is_webp(data: bytes) -> bool:
    return data[:4] == b"RIFF" and data[8:12] == b"WEBP"


def is_jpeg(data: bytes) -> bool:
    return data[:3] == b"\xff\xd8\xff"


def download(url: str, matches=is_webp) -> bytes:
    if not url.startswith(ALLOWED_PREFIXES):
        raise ValueError("izin verilmeyen adres")
    with urlopen(Request(url, headers={"User-Agent": "KokunuBul/1.0"}), timeout=15) as response:
        data = response.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES or not matches(data):
        raise ValueError("beklenen görsel gelmedi")
    return data


def fetch_missing() -> int:
    PHOTO_DIR.mkdir(parents=True, exist_ok=True)
    added = 0
    for item in json.loads(SOURCES.read_text(encoding="utf-8")):
        target = PHOTO_DIR / item["file"]
        if target.exists() or "image" not in item:
            continue
        try:
            data = download(item["image"])
            partial = target.with_suffix(".part")
            partial.write_bytes(data)
            os.replace(partial, target)
        except (OSError, ValueError) as error:
            # İnternet yoksa site temsilî görselle açılmaya devam eder
            print(f"Fotoğraf alınamadı: {item['perfume']} ({error})")
            continue
        print(f"Gerçek fotoğraf eklendi: {item['perfume']}")
        added += 1
    return added


def fetch_originals() -> None:
    ORIGINAL_DIR.mkdir(parents=True, exist_ok=True)
    for item in json.loads(SOURCES.read_text(encoding="utf-8")):
        target = ORIGINAL_DIR / item["file"].replace(".webp", ".jpg")
        if "original" not in item or target.exists() or (PHOTO_DIR / item["file"]).exists():
            continue
        try:
            target.write_bytes(download(item["original"], is_jpeg))
            print(f"Indirildi: {target.name}")
        except (OSError, ValueError) as error:
            print(f"Alinamadi: {target.name} ({error})")


if __name__ == "__main__":
    fetch_originals() if "--ham" in sys.argv else fetch_missing()
