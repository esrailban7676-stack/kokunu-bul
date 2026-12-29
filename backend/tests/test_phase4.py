from contextlib import closing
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

from backend.app import app, reviews_post_rate_limiter
from backend.database import get_connection, init_db
from backend.seed_data import seed_perfumes
from backend.tests.helpers import add_test_reviews


class Phase4Tests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._prev_db_url = os.environ.get("DATABASE_URL")
        cls._tmp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        cls._db_path = Path(cls._tmp_dir.name) / "test_phase4.db"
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
        gc.collect()
        cls._tmp_dir.cleanup()

    def setUp(self) -> None:
        reviews_post_rate_limiter.reset()

    def test_reviews_table_indexes(self) -> None:
        with closing(get_connection()) as conn:
            idx_rows = conn.execute("PRAGMA index_list('reviews');").fetchall()
            idx_names = {row["name"] for row in idx_rows}
            self.assertIn("idx_reviews_perfume_id", idx_names)

            count_before = conn.execute("SELECT COUNT(*) AS c FROM reviews;").fetchone()["c"]
            self.assertGreaterEqual(count_before, 10)

    async def test_get_reviews_pagination_sorting_and_skin_filter(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            res = await client.get("/api/perfumes/1/reviews?page=1&limit=2&sort=highest")
            self.assertEqual(res.status_code, 200)
            data = res.json()
            self.assertEqual(data["perfume_id"], 1)
            self.assertEqual(len(data["items"]), 2)
            self.assertGreaterEqual(data["items"][0]["rating"], data["items"][1]["rating"])
            self.assertGreater(data["summary"]["average_rating"], 0)
            self.assertGreater(data["summary"]["average_longevity"], 0)
            self.assertGreater(data["summary"]["average_sillage"], 0)
            self.assertTrue(data["pagination"]["has_next"])

            filtered = await client.get("/api/perfumes/1/reviews?skin_type=kuru")
            self.assertEqual(filtered.status_code, 200)
            f_items = filtered.json()["items"]
            self.assertTrue(all(item["skin_type"] == "kuru" for item in f_items))

            missing = await client.get("/api/perfumes/99999/reviews")
            self.assertEqual(missing.status_code, 404)

    async def test_post_review_xss_sqli_and_live_summary_update(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            before = (await client.get("/api/perfumes/2/reviews")).json()["summary"]

            payload = {
                "author_name": "<b>Test</b> ' OR 1=1 --",
                "rating": 2,
                "longevity_rating": 3,
                "sillage_rating": 2,
                "skin_type": "yağlı",
                "comment": "<script>alert(1)</script> Bu yorum düz metin olarak görünmeli.",
                "website": "",
            }
            res = await client.post("/api/perfumes/2/reviews", json=payload)
            self.assertEqual(res.status_code, 201)
            body = res.json()
            created = body["review"]

            # Yazıldığı gibi döner; arayüz yalnızca textContent kullandığı için çalıştırılamaz
            self.assertEqual(created["comment"], payload["comment"])
            page = await client.get("/api/perfumes/2")
            html = (await client.get(page.json()["page_url"])).text
            self.assertNotIn("<script>alert", html)
            self.assertEqual(body["summary"]["review_count"], before["review_count"] + 1)
            self.assertNotEqual(body["summary"]["average_rating"], before["average_rating"])

            catalog = (await client.get("/api/perfumes")).json()["items"]
            perfume_two = next(item for item in catalog if item["id"] == 2)
            self.assertEqual(perfume_two["review_count"], body["summary"]["review_count"])
            self.assertEqual(perfume_two["average_rating"], body["summary"]["average_rating"])

    async def test_validation_honeypot_and_rate_limit(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            bad = await client.post(
                "/api/perfumes/3/reviews",
                json={
                    "author_name": "A",
                    "rating": 6,
                    "longevity_rating": 3,
                    "sillage_rating": 3,
                    "skin_type": "kuru",
                    "comment": "Kısa",
                },
            )
            self.assertEqual(bad.status_code, 422)

            reviews_post_rate_limiter.reset()
            before_count = (await client.get("/api/perfumes/3/reviews")).json()["summary"][
                "review_count"
            ]
            bot_res = await client.post(
                "/api/perfumes/3/reviews",
                json={
                    "author_name": "Spam Bot",
                    "rating": 5,
                    "longevity_rating": 5,
                    "sillage_rating": 5,
                    "skin_type": "karma",
                    "comment": "Bu bir otomatik bot mesajıdır ve reddedilmelidir.",
                    "website": "https://spam.example",
                },
            )
            self.assertEqual(bot_res.status_code, 201)
            self.assertIsNone(bot_res.json()["review"])
            after_count = (await client.get("/api/perfumes/3/reviews")).json()["summary"][
                "review_count"
            ]
            self.assertEqual(after_count, before_count)

            reviews_post_rate_limiter.reset()
            valid = {
                "author_name": "Hızlı Kullanıcı",
                "rating": 4,
                "longevity_rating": 4,
                "sillage_rating": 3,
                "skin_type": "karma",
                "comment": "Kalıcılığı ve yayılımı oldukça dengeli bir yaz kokusu.",
                "website": "",
            }
            for _ in range(3):
                ok = await client.post("/api/perfumes/4/reviews", json=valid)
                self.assertEqual(ok.status_code, 201)

            blocked = await client.post("/api/perfumes/4/reviews", json=valid)
            self.assertEqual(blocked.status_code, 429)

    def test_frontend_review_files_never_use_innerhtml(self) -> None:
        js_dir = ROOT_DIR / "frontend" / "js"
        for filename in ("reviews-modal.js", "reviews-section.js", "reviews-render.js", "reviews-form.js"):
            content = (js_dir / filename).read_text(encoding="utf-8")
            self.assertNotIn("innerHTML", content, f"{filename} must not use innerHTML")

    async def test_review_frontend_assets_served(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            for asset_path in ("/css/reviews.css", "/js/reviews-modal.js", "/js/reviews-form.js"):
                res = await client.get(asset_path)
                self.assertEqual(res.status_code, 200)


if __name__ == "__main__":
    unittest.main()
