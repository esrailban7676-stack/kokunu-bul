import gc
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

import httpx

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app import app
from backend.database import init_db, invalidate_perfume_cache
from backend.seed_data import seed_perfumes
from backend.tests.helpers import add_test_reviews


class Phase7Tests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._prev_db_url = os.environ.get("DATABASE_URL")
        cls._tmp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        cls._db_path = Path(cls._tmp_dir.name) / "test_phase7.db"
        os.environ["DATABASE_URL"] = f"sqlite:///{cls._db_path.as_posix()}"
        init_db()
        seed_perfumes()
        add_test_reviews()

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

    async def test_pairings_endpoint_layering_and_similar(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            catalog_res = await client.get("/api/perfumes")
            self.assertEqual(catalog_res.status_code, 200)
            items = catalog_res.json()["items"]
            lux_target = next(p for p in items if p["price_tier"] == "lüks")

            res = await client.get(f"/api/perfumes/{lux_target['id']}/pairings")
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.headers.get("cache-control"), "public, max-age=120")

            body = res.json()
            self.assertEqual(body["perfume_id"], lux_target["id"])
            self.assertEqual(len(body["layering"]), 2)
            self.assertEqual(len(body["similar"]), 3)
            self.assertTrue(all(p["id"] != lux_target["id"] for p in body["layering"]))
            self.assertTrue(all(p["id"] != lux_target["id"] for p in body["similar"]))
            self.assertTrue(any(p["price_tier"] == "ekonomik" for p in body["similar"]))

    async def test_pairings_validation_and_not_found(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            not_found = await client.get("/api/perfumes/999999/pairings")
            self.assertEqual(not_found.status_code, 404)

            invalid_zero = await client.get("/api/perfumes/0/pairings")
            self.assertEqual(invalid_zero.status_code, 422)

            invalid_str = await client.get("/api/perfumes/abc/pairings")
            self.assertEqual(invalid_str.status_code, 422)

    async def test_pwa_manifest_icons_and_service_worker(self) -> None:
        manifest_path = ROOT_DIR / "frontend" / "manifest.json"
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        self.assertEqual(manifest["display"], "standalone")
        self.assertEqual(manifest["lang"], "tr")
        sizes = {icon["sizes"] for icon in manifest["icons"]}
        self.assertIn("192x192", sizes)
        self.assertIn("512x512", sizes)

        for icon_name in ("simge-192.png", "simge-512.png", "simge-maskable-512.png"):
            raw = (ROOT_DIR / "frontend" / "assets" / icon_name).read_bytes()
            self.assertEqual(raw[:4], b"\x89PNG")

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            for asset in ("/manifest.json", "/sw.js", "/css/phase7.css", "/js/scent-card.js", "/js/pairings-view.js"):
                res = await client.get(asset)
                self.assertEqual(res.status_code, 200, f"Asset failed: {asset}")

            for page in ("/index.html", "/quiz.html", "/catalog.html", "/stores.html"):
                html_res = await client.get(page)
                self.assertEqual(html_res.status_code, 200)
                self.assertIn('/manifest.json', html_res.text)
                self.assertIn('/css/phase7.css', html_res.text)

    def test_phase7_frontend_modules_xss_safe_and_complete(self) -> None:
        for rel in (
            "frontend/js/scent-card.js",
            "frontend/js/pairings-view.js",
            "frontend/js/favorites.js",
            "frontend/js/quiz.js",
        ):
            content = (ROOT_DIR / rel).read_text(encoding="utf-8")
            self.assertNotIn("innerHTML", content, f"innerHTML found in {rel}")

        fav_js = (ROOT_DIR / "frontend" / "js" / "favorites.js").read_text(encoding="utf-8")
        self.assertIn("Favorilerim", fav_js)
        self.assertIn("gunluk", fav_js)
        self.assertIn("gece", fav_js)

        quiz_js = (ROOT_DIR / "frontend" / "js" / "quiz.js").read_text(encoding="utf-8")
        self.assertIn("kokunu_bul_last_quiz_v1", quiz_js)
        self.assertIn("Son Sonucumu Gör", quiz_js)
