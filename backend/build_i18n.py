"""data/ceviriler altındaki metinlerden frontend/i18n dosyalarını üretir.

Çeviri eklemek veya düzeltmek için: ilgili .txt dosyasını düzenle, sonra `python backend/build_i18n.py` çalıştır.
Yeni bir dil için satırların sonuna sütun ekle, LANGS listesine ve frontend/js/i18n-boot.js içindeki LANGUAGES'a yaz.
"""

import json
from pathlib import Path
import re
from typing import Dict, List

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "ceviriler"
TARGET = ROOT / "frontend" / "i18n"
LANGS = ("en", "de", "ar", "ru")
SIMPLE_FILES = ("nota-adlari.txt", "parfum-aciklamalari.txt", "arayuz-1.txt", "arayuz-2.txt", "arayuz-3.txt")

# "Kışın ofiste rahat kullanılır…" cümlesinin parçaları; her birleşim için ayrı kalıp üretilir
SEASONS = (("ilkbaharda", "in spring", "im Frühling", "في الربيع", "весной"),
           ("yazın", "in summer", "im Sommer", "في الصيف", "летом"),
           ("sonbaharda", "in autumn", "im Herbst", "في الخريف", "осенью"),
           ("kışın", "in winter", "im Winter", "في الشتاء", "зимой"),
           ("yılın büyük bölümünde", "most of the year", "fast das ganze Jahr", "معظم السنة", "большую часть года"))
OCCASIONS = (("her gün", "every day", "jeden Tag", "كل يوم", "каждый день"),
             ("ofiste", "at the office", "im Büro", "في المكتب", "в офисе"),
             ("akşam davetlerinde", "at evening events", "bei Abendeinladungen", "في السهرات", "на вечерних встречах"),
             ("hareketli günlerde", "on active days", "an aktiven Tagen", "في الأيام النشيطة", "в активные дни"))
USE_TEMPLATES = ("Easy to wear {w}; estimated longevity {0} out of 5.", "Gut tragbar {w}; geschätzte Haltbarkeit {0} von 5.",
                 "مريح {w}؛ الثبات التقديري {0} من 5.", "Удобно носить {w}; примерная стойкость {0} из 5.")


def read_rows(name: str, columns: int) -> List[List[str]]:
    rows = []
    for number, line in enumerate((SOURCE / name).read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip() or line.startswith("#"):
            continue
        parts = line.split("|")
        if len(parts) != columns or (columns == 5 and not all(parts)):
            raise ValueError(f"{name} {number}. satır: {columns} dolu sütun olmalı")
        if columns == 5 and any(set(re.findall(r"\{\d\}", part)) != set(re.findall(r"\{\d\}", parts[0])) for part in parts):
            raise ValueError(f"{name} {number}. satır: {{0}} gibi parçalar bütün dillerde aynı olmalı")
        rows.append(parts)
    return rows


def _capitalize(text: str) -> str:
    return {"i": "İ", "ı": "I"}.get(text[0], text[0].upper()) + text[1:]


def usage_rows() -> List[List[str]]:
    pairs = [(season, occasion) for season in (*SEASONS, None) for occasion in (*OCCASIONS, None) if season or occasion]
    rows = []
    for pair in pairs:
        parts = [part for part in pair if part]
        row = [_capitalize(" ".join(part[0] for part in parts)) + " rahat kullanılır, tahminî kalıcılığı 5 üzerinden {0}."]
        for index, template in enumerate(USE_TEMPLATES, 1):
            row.append(template.replace("{w}", ("، " if index == 3 else ", ").join(part[index] for part in parts)))
        rows.append(row)
    return rows


def build() -> Dict[str, Dict[str, object]]:
    rows = [row for name in SIMPLE_FILES for row in read_rows(name, 5)]
    rows += [row[3:4] + row[4:] for row in read_rows("nota-ansiklopedisi.txt", 8)] + usage_rows()
    notes = read_rows("nota-adlari.txt", 5)
    result = {}
    for index, lang in enumerate(LANGS, 1):
        texts: Dict[str, str] = {}
        patterns: Dict[str, str] = {}
        for row in rows:
            bucket = patterns if "{0}" in row[0] else texts
            if bucket.setdefault(row[0], row[index]) != row[index]:
                raise ValueError(f"'{row[0]}' iki farklı biçimde çevrilmiş ({lang})")
        # Sabit kısmı uzun olan kalıp önce denenir
        ordered = sorted(patterns.items(), key=lambda pair: -len(re.sub(r"\{\d\}", "", pair[0])))
        result[lang] = {"texts": texts, "patterns": ordered, "notes": {row[index]: row[0] for row in reversed(notes)}}
    return result


def main() -> None:
    TARGET.mkdir(exist_ok=True)
    for lang, data in build().items():
        body = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        (TARGET / f"{lang}.json").write_text(body + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
