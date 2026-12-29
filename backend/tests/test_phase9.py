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
from backend.database import init_db, invalidate_perfume_cache, list_perfumes
from backend.seed_data import seed_perfumes
from backend.tests.helpers import add_test_reviews


class Phase9Tests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._prev_db_url = os.environ.get("DATABASE_URL")
        cls._tmp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        cls._db_path = Path(cls._tmp_dir.name) / "test_phase9.db"
        os.environ["DATABASE_URL"] = f"sqlite:///{cls._db_path.as_posix()}"
        invalidate_perfume_cache()
        init_db()
        seed_perfumes()
        add_test_reviews()

    @classmethod
    def tearDownClass(cls) -> None:
        invalidate_perfume_cache()
        if cls._prev_db_url is None:
            os.environ.pop("DATABASE_URL", None)
        else:
            os.environ["DATABASE_URL"] = cls._prev_db_url
        gc.collect()
        cls._tmp_dir.cleanup()

    async def test_taste_profile_excludes_used_and_calibrates_notes(self) -> None:
        catalog = list_perfumes()
        rose_ids = [p["id"] for p in catalog if "gül" in p["floral_tags"]][:2]
        oud_ids = [p["id"] for p in catalog if "odunsu" in p["floral_tags"]][:1]
        used = set(rose_ids + oud_ids)

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            res = await client.post(
                "/api/taste-profile",
                json={
                    "loved_perfume_ids": rose_ids,
                    "liked_perfume_ids": [],
                    "disliked_perfume_ids": oud_ids,
                },
            )
            self.assertEqual(res.status_code, 200)
            body = res.json()
            recs = body["recommendations"]
            self.assertEqual(len(recs), 3)
            for item in recs:
                self.assertNotIn(item["id"], used)
                self.assertGreaterEqual(item["match_score"], 48)
                self.assertLessEqual(item["match_score"], 99)
            self.assertIn("gül", body["preferred_notes"])

    async def test_recommend_with_scent_history_excludes_used(self) -> None:
        catalog = list_perfumes()
        loved = [catalog[0]["id"]]
        disliked = [catalog[1]["id"]]
        used = set(loved + disliked)

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            res = await client.post(
                "/api/recommend",
                json={
                    "scent_family": "gül",
                    "season": "ilkbahar",
                    "occasion": "günlük",
                    "intensity": "dengeli",
                    "skin_type": "karma",
                    "budget": "fark_etmez",
                    "loved_perfume_ids": loved,
                    "liked_perfume_ids": [],
                    "disliked_perfume_ids": disliked,
                },
            )
            self.assertEqual(res.status_code, 200)
            data = res.json()
            self.assertNotIn(data["primary"]["id"], used)
            for alt in data["alternatives"]:
                self.assertNotIn(alt["id"], used)

    async def test_taste_profile_validation_rejects_invalid_and_oversized_inputs(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            too_many = await client.post(
                "/api/taste-profile",
                json={"loved_perfume_ids": list(range(1, 25))},
            )
            self.assertEqual(too_many.status_code, 422)

            bad_id = await client.post(
                "/api/taste-profile",
                json={"liked_perfume_ids": [0, -3]},
            )
            self.assertEqual(bad_id.status_code, 422)

            xss_id = await client.post(
                "/api/taste-profile",
                json={"disliked_perfume_ids": ["<script>alert(1)</script>"]},
            )
            self.assertEqual(xss_id.status_code, 422)

            extra_field = await client.post(
                "/api/taste-profile",
                json={"loved_perfume_ids": [1], "unexpected": "drop table"},
            )
            self.assertEqual(extra_field.status_code, 422)

    async def test_phase9_frontend_assets_served(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            home = await client.get("/")
            self.assertEqual(home.status_code, 200)
            self.assertIn("tasteOnboardingSection", home.text)
            self.assertIn("phase9.css", home.text)

            css = await client.get("/css/phase9.css")
            self.assertEqual(css.status_code, 200)
            self.assertIn("prefers-reduced-motion", css.text)

            for js_path in ("/js/scent-history.js", "/js/taste-onboarding.js"):
                js = await client.get(js_path)
                self.assertEqual(js.status_code, 200)


if __name__ == "__main__":
    unittest.main()
