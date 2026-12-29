import sys
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend import daily_routes, weather  # noqa: E402
from backend.app import app  # noqa: E402
from backend.daily_scent import pick_daily_scents  # noqa: E402
from backend.database import init_db, list_perfumes  # noqa: E402
from backend.seed_data import seed_perfumes  # noqa: E402

KADIKOY = {"lat": 40.9884, "lng": 29.0296}


class DailyScentTests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        init_db()
        seed_perfumes()

    def setUp(self) -> None:
        weather.clear_weather_cache()
        daily_routes.daily_rate_limiter.reset()

    def client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver")

    def test_weather_changes_the_pick(self) -> None:
        perfumes, day = list_perfumes(), date(2026, 12, 23)
        hot = pick_daily_scents(perfumes, [], [], day, weather.describe_weather(31, 0))
        cold = pick_daily_scents(perfumes, [], [], day, weather.describe_weather(2, 73))
        self.assertTrue(all("yaz" in item["seasons"] for item in hot["items"]))
        self.assertTrue(all("kış" in item["seasons"] for item in cold["items"]))

    def test_wardrobe_comes_first_and_disliked_is_never_picked(self) -> None:
        perfumes = list_perfumes()
        ids = [item["id"] for item in perfumes[:4]]
        result = pick_daily_scents(perfumes, ids, ids[:1], date(2026, 12, 23))
        self.assertEqual(result["source"], "wardrobe")
        self.assertEqual({item["id"] for item in result["items"]}, set(ids[1:]))

    def test_pick_is_stable_today_and_varies_over_days(self) -> None:
        perfumes, start = list_perfumes(), date(2026, 12, 1)
        def first(day):
            return pick_daily_scents(perfumes, [], [], day)["items"][0]["id"]
        self.assertEqual(first(start), first(start))
        self.assertGreater(len({first(start + timedelta(days=n)) for n in range(14)}), 1)

    async def test_endpoint_uses_weather_cache_and_coarse_location(self) -> None:
        mock = AsyncMock(return_value=weather.describe_weather(9.4, 61))
        with patch("backend.weather.fetch_weather", new=mock):
            async with self.client() as client:
                first = await client.post("/api/daily-scent", json=KADIKOY)
                await client.post("/api/daily-scent", json=KADIKOY)
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.headers["cache-control"], "no-store")
        self.assertEqual(first.json()["weather"], {"temperature": 9, "condition": "yağmurlu", "is_wet": True})
        mock.assert_awaited_once_with(41.0, 29.0)

    async def test_falls_back_to_season_when_weather_fails(self) -> None:
        with patch("backend.weather.fetch_weather", new=AsyncMock(side_effect=httpx.ConnectTimeout("x"))):
            async with self.client() as client:
                res = await client.post("/api/daily-scent", json=KADIKOY)
        self.assertEqual(res.status_code, 200)
        self.assertIsNone(res.json()["weather"])
        self.assertEqual(len(res.json()["items"]), 3)

    async def test_rejects_bad_input(self) -> None:
        async with self.client() as client:
            for body in ({"lat": 41}, {"lat": 95, "lng": 29}, {"owned_ids": ["x"]}, {"extra": 1}):
                res = await client.post("/api/daily-scent", json=body)
                self.assertEqual(res.status_code, 422, body)


if __name__ == "__main__":
    unittest.main()
