import gc
import json
import os
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app import app, reviews_post_rate_limiter
from backend.cache import perfume_cache
from backend.database import init_db, invalidate_perfume_cache
from backend.security import build_csp, get_allowed_origins
from backend.seed_data import seed_perfumes
from backend.tests.helpers import add_test_reviews


class Phase5Tests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._prev_db_url = os.environ.get("DATABASE_URL")
        cls._tmp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        cls._db_path = Path(cls._tmp_dir.name) / "test_phase5.db"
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
        reviews_post_rate_limiter.reset()
        invalidate_perfume_cache()
        perfume_cache.reset_stats()

    async def test_perfume_cache_hits_and_invalidation_on_review(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            first = await client.get("/api/perfumes")
            self.assertEqual(first.status_code, 200)
            self.assertEqual(perfume_cache.misses, 1)
            self.assertEqual(perfume_cache.hits, 0)

            second = await client.get("/api/perfumes")
            self.assertEqual(second.status_code, 200)
            self.assertEqual(perfume_cache.hits, 1)

            post = await client.post(
                "/api/perfumes/1/reviews",
                json={
                    "author_name": "Faz5 Test",
                    "rating": 5,
                    "longevity_rating": 5,
                    "sillage_rating": 4,
                    "skin_type": "karma",
                    "comment": "Önbellek geçersizleştirme testi için örnek yorum.",
                    "website": "",
                },
            )
            self.assertEqual(post.status_code, 201)

            third = await client.get("/api/perfumes")
            self.assertEqual(third.status_code, 200)
            self.assertEqual(perfume_cache.misses, 2)

    async def test_static_cache_headers_gzip_and_custom_404(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            img = await client.get("/assets/perfumes/amber-gold.webp")
            self.assertEqual(img.status_code, 200)
            self.assertIn("max-age=604800", img.headers.get("cache-control", ""))

            css = await client.get("/css/styles.css", headers={"Accept-Encoding": "gzip"})
            self.assertEqual(css.status_code, 200)
            self.assertIn("max-age=86400", css.headers.get("cache-control", ""))
            self.assertEqual(css.headers.get("content-encoding"), "gzip")

            home = await client.get("/")
            self.assertEqual(home.status_code, 200)
            self.assertIn("must-revalidate", home.headers.get("cache-control", ""))

            page_404 = await client.get("/olmayan-bir-sayfa")
            self.assertEqual(page_404.status_code, 404)
            self.assertIn("Aradığın sayfa bulunamadı", page_404.text)
            self.assertIn("Ana Sayfaya Dön", page_404.text)

            api_404 = await client.get("/api/olmayan-uc-nokta")
            self.assertEqual(api_404.status_code, 404)
            self.assertIn("bulunamadı", api_404.json()["detail"].lower())

    async def test_error_responses_never_leak_stack_trace(self) -> None:
        transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            bad = await client.post("/api/recommend", json={"scent_family": "geçersiz"})
            self.assertEqual(bad.status_code, 422)
            self.assertNotIn("Traceback", bad.text)
            self.assertIn("geçersiz", bad.json()["detail"].lower())

            with patch("backend.app.list_perfumes", side_effect=RuntimeError("db_internal_secret")):
                err = await client.get("/api/perfumes")
                self.assertEqual(err.status_code, 500)
                self.assertNotIn("db_internal_secret", err.text)
                self.assertNotIn("Traceback", err.text)
                self.assertIn("sunucu hatası", err.json()["detail"].lower())

    def test_production_cors_and_csp_hardening(self) -> None:
        with patch.dict(
            os.environ,
            {"APP_ENV": "production", "ALLOWED_ORIGINS": "*, https://kokunu-bul.onrender.com/"},
        ):
            self.assertEqual(get_allowed_origins(), ["https://kokunu-bul.onrender.com"])
            csp = build_csp()
            self.assertNotIn("127.0.0.1", csp)
            self.assertIn("connect-src 'self'", csp)

    async def test_seo_metadata_favicon_and_unused_css_cleanup(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            for path in ("/", "/quiz.html", "/stores.html", "/404.html"):
                res = await client.get(path)
                self.assertEqual(res.status_code, 200, f"Failed loading {path}")
                for marker in (
                    "<title>",
                    'name="description"',
                    'property="og:title"',
                    'property="og:description"',
                    'property="og:image"',
                    "/assets/favicon.svg",
                ):
                    self.assertIn(marker, res.text, f"Missing {marker} on {path}")

            home_html = (await client.get("/")).text
            stores_html = (await client.get("/stores.html")).text
            self.assertNotIn("/css/quiz.css", home_html)
            self.assertNotIn("/css/quiz.css", stores_html)

            self.assertEqual((await client.get("/assets/favicon.svg")).status_code, 200)
            self.assertEqual((await client.get("/robots.txt")).status_code, 200)

    def test_webp_assets_deploy_files_and_security_audit(self) -> None:
        perfumes = json.loads((ROOT_DIR / "data" / "perfumes.json").read_text(encoding="utf-8"))
        for item in perfumes:
            img_url = item["image_url"]
            self.assertTrue(img_url.endswith(".webp"), f"Non-WebP asset: {img_url}")
            asset_file = ROOT_DIR / "frontend" / img_url.lstrip("/")
            self.assertTrue(asset_file.is_file(), f"Missing asset file: {asset_file}")
            self.assertLess(asset_file.stat().st_size, 80_000, f"Asset too large: {asset_file}")

        for deploy_file in ("Procfile", "render.yaml", "runtime.txt", ".env.example", ".gitignore"):
            self.assertTrue((ROOT_DIR / deploy_file).is_file(), f"Missing {deploy_file}")

        forbidden = re.compile(r"\b(debug\s*=\s*True|innerHTML|outerHTML|eval\s*\()")
        scan_files = list((ROOT_DIR / "backend").glob("*.py")) + list(
            (ROOT_DIR / "frontend" / "js").glob("*.js")
        )
        for src in scan_files:
            content = src.read_text(encoding="utf-8")
            self.assertIsNone(forbidden.search(content), f"Forbidden pattern found in {src.name}")

    async def test_full_end_to_end_user_journey(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            health = await client.get("/api/health")
            self.assertEqual(health.status_code, 200)

            rec = await client.post(
                "/api/recommend",
                json={
                    "scent_family": "gül",
                    "season": "ilkbahar",
                    "occasion": "günlük",
                    "intensity": "dengeli",
                    "skin_type": "kuru",
                    "budget": "lüks",
                },
            )
            self.assertEqual(rec.status_code, 200)
            primary_id = rec.json()["primary"]["id"]

            with patch(
                "backend.shops.fetch_shops",
                new=AsyncMock(side_effect=httpx.ConnectTimeout("offline")),
            ):
                shops = await client.get("/api/nearby-shops?lat=40.9884&lng=29.0296&radius=5000")
                self.assertEqual(shops.status_code, 200)
                self.assertEqual(shops.json()["source"], "unavailable")

            rev = await client.post(
                f"/api/perfumes/{primary_id}/reviews",
                json={
                    "author_name": "E2E Kullanıcı",
                    "rating": 5,
                    "longevity_rating": 4,
                    "sillage_rating": 4,
                    "skin_type": "kuru",
                    "comment": "Test sonucundan seçip mağazada denedim, harika bir koku!",
                    "website": "",
                },
            )
            self.assertEqual(rev.status_code, 201)

            reviews_list = await client.get(f"/api/perfumes/{primary_id}/reviews")
            self.assertEqual(reviews_list.status_code, 200)
            self.assertTrue(
                any(r["author_name"] == "E2E Kullanıcı" for r in reviews_list.json()["items"])
            )


if __name__ == "__main__":
    unittest.main()
