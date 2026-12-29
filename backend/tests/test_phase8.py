import gc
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


class Phase8Tests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._prev_db_url = os.environ.get("DATABASE_URL")
        cls._tmp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        cls._db_path = Path(cls._tmp_dir.name) / "test_phase8.db"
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

    async def test_recipe_endpoint_valid_and_kvkk_headers(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            res = await client.get("/api/perfumes/1/recipe?skin=kuru&intensity=yoğun")
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.headers.get("cache-control"), "no-store")
            body = res.json()
            self.assertEqual(body["perfume_id"], 1)
            self.assertIn(body["concentration"], ("EDT", "EDP", "Extrait"))
            notes = body["notes"]
            self.assertEqual(notes["top_pct"] + notes["heart_pct"] + notes["base_pct"], 100)
            self.assertEqual(body["preferences"]["skin"], "kuru")
            self.assertEqual(body["preferences"]["intensity"], "yoğun")
            self.assertIn("Kuru cilt", body["concentration_advice"])
            self.assertEqual(len(body["alternatives"]), 3)

    async def test_recipe_parameter_validation_and_xss_sqli_rejection(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            for bad_url in (
                "/api/perfumes/0/recipe",
                "/api/perfumes/abc/recipe",
                "/api/perfumes/1;DROP%20TABLE%20perfumes/recipe",
                "/api/perfumes/1/recipe?skin=%3Cscript%3Ealert(1)%3C/script%3E",
                "/api/perfumes/1/recipe?intensity='OR%201=1--",
            ):
                res = await client.get(bad_url)
                self.assertEqual(res.status_code, 422, msg=f"Expected 422 for {bad_url}")

            not_found = await client.get("/api/perfumes/999999/recipe")
            self.assertEqual(not_found.status_code, 404)

    async def test_qr_svg_endpoint_local_generation(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            res = await client.get("/api/perfumes/1/qr.svg?skin=karma&intensity=dengeli")
            self.assertEqual(res.status_code, 200)
            self.assertIn("image/svg+xml", res.headers.get("content-type", ""))
            svg = res.text
            self.assertTrue(svg.startswith("<svg "))
            self.assertIn("<path ", svg)
            self.assertNotIn("http://api.qrserver.com", svg)

            bad_qr = await client.get("/api/perfumes/999999/qr.svg")
            self.assertEqual(bad_qr.status_code, 404)

    async def test_recipe_frontend_page_and_no_innerhtml(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            page = await client.get("/recipe.html?id=1&skin=kuru&intensity=yoğun")
            self.assertEqual(page.status_code, 200)
            self.assertIn("/js/recipe.js", page.text)
            self.assertIn("/css/phase8.css", page.text)

        for rel in ("frontend/js/qr.js", "frontend/js/qr-modal.js", "frontend/js/recipe.js"):
            src = (ROOT_DIR / rel).read_text(encoding="utf-8")
            self.assertNotIn("innerHTML", src, msg=f"Unsafe innerHTML found in {rel}")


if __name__ == "__main__":
    unittest.main()
