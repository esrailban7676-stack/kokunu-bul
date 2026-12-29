"""Parfümün sayfa adresi."""

from typing import Any, Mapping
import re
import unicodedata

_TR_ASCII = str.maketrans("ıİğĞşŞçÇöÖüÜøØ", "iIgGsScCoOuUoO")


def slugify(text: str) -> str:
    plain = unicodedata.normalize("NFKD", text.translate(_TR_ASCII)).encode("ascii", "ignore").decode()
    plain = plain.replace("&", " ve ").replace("'", "")
    return re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-") or "parfum"


def page_url(row: Mapping[str, Any]) -> str:
    slug = slugify(f"{row['brand']} {row['name']}")
    return f"/parfum/{slug}-{row['id']}"

