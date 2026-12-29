import re
import sys
import unittest
from pathlib import Path

import httpx

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app import app  # noqa: E402

FRONTEND = ROOT_DIR / "frontend"


class HomeTests(unittest.IsolatedAsyncioTestCase):
    async def test_every_local_asset_on_home_is_served(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            home = (await client.get("/")).text
            self.assertIn("Her kokunun bir rengi var.", home)
            for path in set(re.findall(r'(?:src|href)="(/[^"#]*)"', home)):
                res = await client.get(path)
                self.assertEqual(res.status_code, 200, f"Broken link on home: {path}")

    async def test_note_chips_return_perfumes(self) -> None:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            for note in ("Gül", "Vanilya", "Deniz Tuzu", "İncir", "Safran"):
                res = await client.get("/api/perfumes", params={"q": note})
                self.assertEqual(res.status_code, 200)
                self.assertGreater(res.json()["total"], 0, f"Empty note: {note}")

    def test_home_has_no_inline_style_blocked_by_csp(self) -> None:
        html = (FRONTEND / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("style=", html)

    def test_home_family_images_exist(self) -> None:
        source = (FRONTEND / "js" / "home-data.js").read_text(encoding="utf-8")
        images = re.findall(r"\$\{IMG\}([\w-]+\.webp)", source)
        self.assertEqual(len(images), 6)
        for name in images:
            self.assertTrue((FRONTEND / "assets" / "perfumes" / name).is_file(), name)


if __name__ == "__main__":
    unittest.main()
