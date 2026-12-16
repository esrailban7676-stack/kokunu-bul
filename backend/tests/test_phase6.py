import gc
import json
import os
import re
import sys
import tempfile
import unittest
from pathlib import Path

import httpx

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app import app
from backend.catalog_query import tr_lower
from backend.database import get_perfume_count, init_db, invalidate_perfume_cache
from backend.seed_data import seed_perfumes
from backend.seed_reviews import seed_reviews


class Phase6Tests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._prev_db_url = os.environ.get("DATABASE_URL")
        cls._tmp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        cls._db_path = Path(cls._tmp_dir.name) / "test_phase6.db"
        os.environ["DATABASE_URL"] = f"sqlite:///{cls._db_path.as_posix()}"
        init_db()
        seed_perfumes()
        seed_reviews()

    @classmethod
    def tearDownClass(cls) -> None:
        if cls._prev_db_url is None:
            os.environ.pop("DATABASE_URL", None)
        else:
            os.environ["DATABASE_URL"] = cls._prev_db_url
        invalidate_perfume_cache()
        gc.collect()
        cls._tmp_dir.cleanup()

    def setUp(self) -> None:
        invalidate_perfume_cache()

    def test_expanded_catalog_and_unique_webp_library(self) -> None:
        perfumes = json.loads((ROOT_DIR / "data" / "perfumes.json").read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(perfumes), 40)
        self.assertGreaterEqual(get_perfume_count(), 40)

        unique_images = {item["image_url"] for item in perfumes}
        self.assertGreaterEqual(len(unique_images), 16)

        webp_dir = ROOT_DIR / "frontend" / "assets" / "perfumes"
        webp_files = list(webp_dir.glob("*.webp"))
        self.assertGreaterEqual(len(webp_files), 24)
        for img_path in webp_files:
            raw = img_path.read_bytes()
            self.assertEqual(raw[:4], b"RIFF", f"Invalid WebP header: {img_path.name}")
            self.assertEqual(raw[8:12], b"WEBP", f"Invalid WebP signature: {img_path.name}")
            self.assertLess(len(raw), 50_000, f"WebP asset exceeds 50KB: {img_path.name}")

        styles = {item["gender_style"] for item in perfumes}
        tiers = {item["price_tier"] for item in perfumes}
        self.assertEqual(styles, {"kadın", "erkek", "unisex"})
        self.assertEqual(tiers, {"ekonomik", "orta", "lüks"})

        reviews = json.loads((ROOT_DIR / "data" / "reviews_seed.json").read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(reviews), 40)
        self.assertEqual(seed_reviews(), 0)

    async def test_catalog_search_filters_sorting_and_turkish_case_folding(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            all_res = await client.get("/api/perfumes")
            self.assertEqual(all_res.status_code, 200)
            self.assertGreaterEqual(all_res.json()["total"], 40)

            # Turkish case-insensitive search (İ / g / ş)
            tr_search = await client.get("/api/perfumes", params={"q": "ISPARTA"})
            self.assertEqual(tr_search.status_code, 200)
            tr_items = tr_search.json()["items"]
            self.assertGreaterEqual(len(tr_items), 2)
            self.assertTrue(
                all("ısparta" in tr_lower(it["name"] + it["heart_notes"] + it["description"]) for it in tr_items)
            )

            # Combined filters: season + note + gender_style + price_tier
            combo = await client.get(
                "/api/perfumes",
                params={"season": "kış", "note": "vanilya", "price_tier": "lüks"},
            )
            self.assertEqual(combo.status_code, 200)
            combo_items = combo.json()["items"]
            self.assertGreaterEqual(len(combo_items), 1)
            for item in combo_items:
                self.assertIn("kış", item["seasons"])
                self.assertEqual(item["price_tier"], "lüks")

            # Sorting: popular, highest_rated, newest
            popular = (await client.get("/api/perfumes", params={"sort": "popular"})).json()["items"]
            self.assertGreaterEqual(popular[0]["review_count"], popular[-1]["review_count"])

            highest = (await client.get("/api/perfumes", params={"sort": "highest_rated"})).json()["items"]
            self.assertGreaterEqual(highest[0]["average_rating"], highest[-1]["average_rating"])

            newest = (await client.get("/api/perfumes", params={"sort": "newest"})).json()["items"]
            self.assertGreater(newest[0]["id"], newest[-1]["id"])

            # Minimum rating filter
            high_only = (await client.get("/api/perfumes", params={"min_rating": "4.5"})).json()["items"]
            self.assertGreaterEqual(len(high_only), 5)
            self.assertTrue(all(item["average_rating"] >= 4.5 for item in high_only))

    async def test_catalog_search_sqli_and_input_validation(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            sqli = await client.get("/api/perfumes", params={"q": "' OR 1=1 --"})
            self.assertEqual(sqli.status_code, 200)
            self.assertEqual(sqli.json()["total"], 0)

            too_long = await client.get("/api/perfumes", params={"q": "a" * 85})
            self.assertEqual(too_long.status_code, 422)

            bad_sort = await client.get("/api/perfumes", params={"sort": "name; DROP TABLE perfumes"})
            self.assertEqual(bad_sort.status_code, 422)

            bad_season = await client.get("/api/perfumes", params={"season": "muson"})
            self.assertEqual(bad_season.status_code, 422)

            bad_note = await client.get("/api/perfumes", params={"note": "<script>alert(1)</script>"})
            self.assertEqual(bad_note.status_code, 422)

            # Confirm perfumes table is intact
            still_ok = await client.get("/api/health")
            self.assertEqual(still_ok.status_code, 200)
            self.assertGreaterEqual(still_ok.json()["perfume_count"], 40)

    async def test_catalog_frontend_assets_seo_debounce_and_xss_safety(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            page = await client.get("/catalog.html")
            self.assertEqual(page.status_code, 200)
            for marker in (
                "<title>",
                'name="description"',
                'property="og:title"',
                'property="og:image"',
                'id="catalogSearchInput"',
                'id="compareBar"',
                'id="compareModal"',
                "/css/catalog.css",
                "/js/catalog.js",
            ):
                self.assertIn(marker, page.text, f"Missing {marker} in catalog.html")

            for nav_page in ("/", "/quiz.html", "/stores.html", "/404.html"):
                html = (await client.get(nav_page)).text
                self.assertIn('href="/catalog.html"', html, f"Missing Katalog nav link on {nav_page}")

            for asset in (
                "/css/catalog.css",
                "/js/catalog.js",
                "/js/catalog-render.js",
                "/js/compare.js",
                "/js/image-fallback.js",
            ):
                res = await client.get(asset)
                self.assertEqual(res.status_code, 200, f"Asset not served: {asset}")

        catalog_js = (ROOT_DIR / "frontend" / "js" / "catalog.js").read_text(encoding="utf-8")
        debounce_match = re.search(r"SEARCH_DEBOUNCE_MS\s*=\s*(\d+)", catalog_js)
        self.assertIsNotNone(debounce_match)
        self.assertGreaterEqual(int(debounce_match.group(1)), 300)

        for js_name in ("catalog.js", "catalog-render.js", "compare.js", "image-fallback.js"):
            src = (ROOT_DIR / "frontend" / "js" / js_name).read_text(encoding="utf-8")
            self.assertNotIn("innerHTML", src)
            self.assertNotIn("outerHTML", src)
            self.assertNotIn("eval(", src)


if __name__ == "__main__":
    unittest.main()
