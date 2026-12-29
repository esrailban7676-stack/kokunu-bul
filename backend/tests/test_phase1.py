import sys
import unittest
from pathlib import Path

import httpx

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app import app
from backend.database import init_db
from backend.security import InMemoryRateLimiter, sanitize_text, validate_rating
from backend.seed_data import seed_perfumes


class Phase1Tests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        init_db()
        seed_perfumes()

    async def test_health_and_security_headers(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/api/health")
            self.assertEqual(response.status_code, 200)
            payload = response.json()
            self.assertEqual(payload["status"], "ok")
            self.assertGreaterEqual(payload["perfume_count"], 20)

            self.assertEqual(response.headers.get("X-Content-Type-Options"), "nosniff")
            self.assertEqual(response.headers.get("X-Frame-Options"), "DENY")
            self.assertEqual(
                response.headers.get("Referrer-Policy"),
                "strict-origin-when-cross-origin",
            )
            self.assertIn("default-src 'self'", response.headers.get("Content-Security-Policy", ""))

    async def test_cors_allowed_and_blocked_origins(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            allowed = await client.get("/api/health", headers={"Origin": "http://localhost:3000"})
            self.assertEqual(
                allowed.headers.get("access-control-allow-origin"),
                "http://localhost:3000",
            )

            blocked = await client.get("/api/health", headers={"Origin": "https://evil.example"})
            self.assertIsNone(blocked.headers.get("access-control-allow-origin"))

    async def test_perfumes_catalog_and_frontend_page(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            res = await client.get("/api/perfumes")
            self.assertEqual(res.status_code, 200)
            data = res.json()
            self.assertGreaterEqual(data["total"], 20)
            self.assertEqual(len(data["items"]), data["total"])

            page = await client.get("/")
            self.assertEqual(page.status_code, 200)
            self.assertIn("Kokunu Bul", page.text)
            self.assertIn("Kokumu Bul", page.text)

            asset = await client.get("/assets/perfumes/amber-gold.webp")
            self.assertEqual(asset.status_code, 200)

    def test_security_helpers(self) -> None:
        # Metin olduğu gibi saklanır; kaçışlama gösterim sırasında yapılır
        self.assertEqual(sanitize_text("  Dolce & Gabbana\x00  "), "Dolce & Gabbana")
        self.assertEqual(validate_rating(5), 5)
        with self.assertRaises(ValueError):
            validate_rating(6)

        limiter = InMemoryRateLimiter(max_requests=2, window_seconds=60)
        limiter.check("127.0.0.1")
        limiter.check("127.0.0.1")
        with self.assertRaises(Exception):
            limiter.check("127.0.0.1")


if __name__ == "__main__":
    unittest.main()
