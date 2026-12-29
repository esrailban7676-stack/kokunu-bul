"""gerçek şişe fotoğrafları ve öneri dengesi."""

import json
from datetime import datetime, timezone
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from backend import fetch_photos, seed_data, weather
from backend.catalog_query import recommended_order
from backend.recommender import QuizAnswers, recommend_perfumes

WEBP = b"RIFF\x00\x00\x00\x00WEBPVP8 "


def load_catalog():
    items = seed_data.load_seed_perfumes()
    for number, item in enumerate(items, 1):
        item["id"] = number
        for key in ("floral_tags", "seasons", "occasions", "skin_types"):
            item[key] = item[key].split(",")
    return items


class PhotosAndBalanceTests(unittest.TestCase):
    def test_photo_sources_match_the_catalog(self) -> None:
        catalog = json.loads(seed_data.DATA_FILE.read_text(encoding="utf-8"))
        files = {item["image_url"].rsplit("/", 1)[-1] for item in catalog}
        for source in json.loads(fetch_photos.SOURCES.read_text(encoding="utf-8")):
            self.assertIn(source["file"], files)
            address = source.get("original") or source["image"]
            self.assertTrue(address.startswith(fetch_photos.ALLOWED_PREFIXES))

    def test_real_photo_replaces_the_placeholder(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            with patch.object(seed_data, "REAL_PHOTO_DIR", Path(folder)):
                (Path(folder) / "chanel-n5.webp").write_bytes(WEBP)
                urls = {item["name"]: item["image_url"] for item in seed_data.load_seed_perfumes()}
        self.assertEqual(urls["N°5"], "/assets/perfumes/gercek/chanel-n5.webp")
        self.assertIn("/katalog/", urls["Aventus"])

    def test_missing_internet_does_not_stop_the_site(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            with patch.object(fetch_photos, "PHOTO_DIR", Path(folder)), patch.object(
                fetch_photos, "urlopen", side_effect=OSError("bağlantı yok")
            ):
                self.assertEqual(fetch_photos.fetch_missing(), 0)
            self.assertEqual(list(Path(folder).iterdir()), [])

    def test_men_choice_puts_mens_perfumes_first(self) -> None:
        catalog = load_catalog()
        styles = []
        for season in ("ilkbahar", "yaz", "sonbahar", "kış"):
            for family in ("odunsu", "narenciye", "lavanta"):
                answers = QuizAnswers(scent_family=family, season=season, occasion="günlük", intensity="dengeli",
                                      skin_type="bilmiyorum", budget="fark_etmez", gender="erkek")
                primary = recommend_perfumes(catalog, answers)["primary"]
                styles.append(primary["gender_style"])
                self.assertIn(family, primary["floral_tags"])
                self.assertIn(season, primary["seasons"])
        self.assertNotIn("kadın", styles)
        self.assertGreater(styles.count("erkek"), styles.count("unisex"))

    def test_catalog_opens_with_real_bottles(self) -> None:
        items = [
            {"name": "Sauvage", "image_url": "/assets/perfumes/katalog/a.webp"},
            {"name": "Asad", "image_url": "/assets/perfumes/gercek/b.webp"},
            {"name": "N°5", "image_url": "/assets/perfumes/gercek/c.webp"},
        ]
        self.assertEqual([item["name"] for item in recommended_order(items)], ["N°5", "Asad", "Sauvage"])

    def test_forecast_uses_the_current_hour(self) -> None:
        def hour(time, temperature, symbol):
            return {"time": time, "data": {"instant": {"details": {"air_temperature": temperature}},
                                           "next_1_hours": {"summary": {"symbol_code": symbol}}}}
        data = {"properties": {"timeseries": [hour("2026-12-29T10:00:00Z", 7.3, "lightrain"),
                                              hour("2026-12-29T11:00:00Z", 12.0, "partlycloudy_day")]}}
        first = weather.read_forecast(data, datetime(2026, 12, 29, 10, 40, tzinfo=timezone.utc))
        self.assertEqual(first, {"temperature": 7, "condition": "yağmurlu", "is_wet": True})
        later = weather.read_forecast(data, datetime(2026, 12, 29, 11, 5, tzinfo=timezone.utc))
        self.assertEqual(later, {"temperature": 12, "condition": "parçalı bulutlu", "is_wet": False})


if __name__ == "__main__":
    unittest.main()
