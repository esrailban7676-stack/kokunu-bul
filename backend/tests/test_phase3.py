import sys
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app import app
from backend.database import get_connection, init_db
from backend.seed_data import seed_perfumes
from backend.shops import haversine_meters, shops_cache


class Phase3Tests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        init_db()
        seed_perfumes()

    def setUp(self) -> None:
        shops_cache.clear()

    def test_haversine_distance_reasonable(self) -> None:
        # Kadıköy center to Bağdat Caddesi (~3.8 km)
        dist = haversine_meters(40.9884, 29.0296, 40.9638, 29.0628)
        self.assertGreater(dist, 3000)
        self.assertLess(dist, 4600)
        self.assertEqual(haversine_meters(41.0, 29.0, 41.0, 29.0), 0)

    async def test_coordinate_and_radius_validation(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            bad_lat = await client.get("/api/nearby-shops?lat=95&lng=29&radius=5000")
            self.assertEqual(bad_lat.status_code, 422)

            bad_lng = await client.get("/api/nearby-shops?lat=41&lng=-181&radius=5000")
            self.assertEqual(bad_lng.status_code, 422)

            bad_radius = await client.get("/api/nearby-shops?lat=41&lng=29&radius=100")
            self.assertEqual(bad_radius.status_code, 422)

    async def test_fallback_when_overpass_unavailable_and_sorted_by_distance(self) -> None:
        transport = httpx.ASGITransport(app=app)
        with patch(
            "backend.shops.fetch_overpass_shops",
            new=AsyncMock(side_effect=httpx.ConnectTimeout("timeout")),
        ):
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                res = await client.get("/api/nearby-shops?lat=40.9884&lng=29.0296&radius=5000")
                self.assertEqual(res.status_code, 200)
                self.assertEqual(res.headers.get("cache-control"), "no-store")
                data = res.json()

                self.assertEqual(data["source"], "fallback")
                self.assertFalse(data["cached"])
                self.assertGreaterEqual(data["total"], 2)

                distances = [shop["distance_m"] for shop in data["items"]]
                self.assertEqual(distances, sorted(distances))
                self.assertTrue(all(d <= 5000 for d in distances))
                self.assertTrue(
                    all(shop["directions_url"].startswith("https://www.google.com/maps/dir/") for shop in data["items"])
                )

    async def test_overpass_success_and_ten_minute_cache(self) -> None:
        mock_shops = [
            {
                "id": "osm-node-1",
                "name": "Uzak Parfümeri",
                "category": "Parfümeri",
                "lat": 41.0050,
                "lng": 29.0350,
                "address": "Test Cd. No:10, Kadıköy",
            },
            {
                "id": "osm-node-2",
                "name": "Yakın Kozmetik",
                "category": "Kozmetik",
                "lat": 40.9890,
                "lng": 29.0300,
                "address": "Bahariye Cd. No:5, Kadıköy",
            },
        ]
        mock_fetch = AsyncMock(return_value=mock_shops)
        transport = httpx.ASGITransport(app=app)

        with patch("backend.shops.fetch_overpass_shops", new=mock_fetch):
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                first = await client.get("/api/nearby-shops?lat=40.9884&lng=29.0296&radius=5000")
                self.assertEqual(first.status_code, 200)
                first_data = first.json()
                self.assertEqual(first_data["source"], "overpass")
                self.assertFalse(first_data["cached"])
                self.assertEqual(first_data["items"][0]["name"], "Yakın Kozmetik")

                second = await client.get("/api/nearby-shops?lat=40.9885&lng=29.0297&radius=5000")
                self.assertEqual(second.status_code, 200)
                second_data = second.json()
                self.assertTrue(second_data["cached"])
                self.assertEqual(mock_fetch.await_count, 1)

    async def test_no_coordinates_persisted_in_database(self) -> None:
        transport = httpx.ASGITransport(app=app)
        with patch("backend.shops.fetch_overpass_shops", new=AsyncMock(return_value=[])):
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                res = await client.get("/api/nearby-shops?lat=10.1234&lng=20.5678&radius=5000")
                self.assertEqual(res.status_code, 200)
                self.assertEqual(res.json()["total"], 0)

        with get_connection() as conn:
            tables = [
                row["name"]
                for row in conn.execute(
                    "SELECT name FROM sqlite_master WHERE type='table';"
                ).fetchall()
            ]
        self.assertNotIn("locations", tables)
        self.assertNotIn("user_locations", tables)
        self.assertNotIn("location_logs", tables)

    async def test_stores_page_and_assets_served(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            page = await client.get("/stores.html")
            self.assertEqual(page.status_code, 200)
            self.assertIn("Yakınımdaki Parfümcüleri Bul", page.text)
            self.assertIn("asla kaydedilmez", page.text)
            self.assertIn("https://unpkg.com", page.headers.get("Content-Security-Policy", ""))

            for asset in ("/js/map.js", "/js/stores.js", "/js/stores-ui.js", "/js/cities-data.js", "/css/map.css"):
                res = await client.get(asset)
                self.assertEqual(res.status_code, 200, f"Asset missing: {asset}")


if __name__ == "__main__":
    unittest.main()
