import sys
import unittest
from pathlib import Path

import httpx

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app import app
from backend.database import init_db
from backend.seed_data import seed_perfumes


class Phase2Tests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        init_db()
        seed_perfumes()

    async def test_recommend_returns_primary_alternatives_and_dupe(self) -> None:
        payload = {
            "scent_family": "vanilya",
            "season": "kış",
            "occasion": "gece",
            "intensity": "yoğun",
            "skin_type": "kuru",
            "budget": "lüks",
        }
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            res = await client.post("/api/recommend", json=payload)
            self.assertEqual(res.status_code, 200)
            data = res.json()

            primary = data["primary"]
            self.assertIn("match_score", primary)
            self.assertGreaterEqual(primary["match_score"], 75)
            self.assertIn("vanilya", primary["floral_tags"])
            self.assertTrue(primary["why_it_fits"])
            self.assertTrue(primary["top_notes"])
            self.assertTrue(primary["heart_notes"])
            self.assertTrue(primary["base_notes"])

            self.assertEqual(len(data["alternatives"]), 2)
            self.assertIsNotNone(data["dupe_option"])
            self.assertEqual(data["dupe_option"]["price_tier"], "ekonomik")

    async def test_different_profiles_recommend_different_perfumes(self) -> None:
        winter_woody = {
            "scent_family": "odunsu",
            "season": "kış",
            "occasion": "gece",
            "intensity": "yoğun",
            "skin_type": "karma",
            "budget": "lüks",
        }
        summer_fresh = {
            "scent_family": "narenciye",
            "season": "yaz",
            "occasion": "spor",
            "intensity": "hafif",
            "skin_type": "yağlı",
            "budget": "ekonomik",
        }
        spring_rose = {
            "scent_family": "gül",
            "season": "ilkbahar",
            "occasion": "ofis",
            "intensity": "dengeli",
            "skin_type": "kuru",
            "budget": "lüks",
        }

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            r1 = (await client.post("/api/recommend", json=winter_woody)).json()["primary"]
            r2 = (await client.post("/api/recommend", json=summer_fresh)).json()["primary"]
            r3 = (await client.post("/api/recommend", json=spring_rose)).json()["primary"]

            self.assertEqual(len({r1["id"], r2["id"], r3["id"]}), 3)

    async def test_invalid_quiz_payload_rejected(self) -> None:
        bad_payload = {
            "scent_family": "bilinmeyen_nota",
            "season": "yaz",
            "occasion": "günlük",
            "intensity": "hafif",
            "skin_type": "karma",
            "budget": "orta",
        }
        extra_field_payload = {
            "scent_family": "gül",
            "season": "ilkbahar",
            "occasion": "günlük",
            "intensity": "dengeli",
            "skin_type": "karma",
            "budget": "orta",
            "unexpected": "malicious",
        }

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            r_bad = await client.post("/api/recommend", json=bad_payload)
            self.assertEqual(r_bad.status_code, 422)

            r_extra = await client.post("/api/recommend", json=extra_field_payload)
            self.assertEqual(r_extra.status_code, 422)

    async def test_quiz_page_and_assets_served(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            page = await client.get("/quiz.html")
            self.assertEqual(page.status_code, 200)
            self.assertIn("Adım 1 / 6", page.text)
            self.assertEqual(page.headers.get("X-Frame-Options"), "DENY")

            script = await client.get("/js/quiz.js")
            self.assertEqual(script.status_code, 200)


if __name__ == "__main__":
    unittest.main()
