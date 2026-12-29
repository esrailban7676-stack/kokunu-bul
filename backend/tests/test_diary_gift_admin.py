"""Yorumlarım, Koku Günlüğü, yönetici paneli, şifre yenileme ve Hediye Seç testleri."""

from contextlib import closing
import gc
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend import admin_photos, auth, password_reset  # noqa: E402
from backend.app import app, reviews_post_rate_limiter  # noqa: E402
from backend.database import get_connection, init_db, invalidate_perfume_cache, list_perfumes  # noqa: E402
from backend.make_admin import make_admin  # noqa: E402
from backend.seed_data import seed_perfumes  # noqa: E402
from backend.tests.helpers import add_test_reviews  # noqa: E402

PASSWORD = "lavanta-ve-sedir"
REVIEW = {
    "author_name": "Esra", "rating": 4, "longevity_rating": 4, "sillage_rating": 3,
    "skin_type": "kuru", "comment": "Gül & misk çok güzel duyuluyor.",
}
PERFUME = {
    "name": "Deneme Kokusu", "brand": "Test Evi", "gender_style": "unisex", "top_notes": "Limon",
    "heart_notes": "Gül", "base_notes": "Misk", "floral_tags": ["gül", "misk"], "seasons": ["yaz"],
    "occasions": ["günlük"], "skin_types": ["kuru"], "price_tier": "orta", "longevity_score": 3,
    "sillage_score": 3, "top_pct": 30, "heart_pct": 40, "base_pct": 30, "concentration": "EDP",
    "description": "Deneme açıklaması.", "image_url": "/assets/perfumes/floral-rose.webp", "known_as": "",
}


class DiaryGiftAdminTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self._prev_db_url = os.environ.get("DATABASE_URL")
        self._tmp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        db_path = Path(self._tmp_dir.name) / "test_diary_gift_admin.db"
        os.environ["DATABASE_URL"] = f"sqlite:///{db_path.as_posix()}"
        invalidate_perfume_cache()
        init_db()
        seed_perfumes()
        add_test_reviews()
        for limiter in (
            auth.auth_rate_limiter, auth.email_rate_limiter, auth.account_rate_limiter,
            password_reset.reset_email_limiter, reviews_post_rate_limiter,
        ):
            limiter.reset()

    def tearDown(self) -> None:
        if self._prev_db_url is None:
            os.environ.pop("DATABASE_URL", None)
        else:
            os.environ["DATABASE_URL"] = self._prev_db_url
        invalidate_perfume_cache()
        gc.collect()
        self._tmp_dir.cleanup()

    def client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver")

    async def register(self, client: httpx.AsyncClient, email: str = "esra@ornek.com") -> None:
        body = {"name": "Esra", "email": email, "password": PASSWORD, "accept_storage": True}
        self.assertEqual((await client.post("/api/auth/register", json=body)).status_code, 201)

    async def test_schema_update_is_repeatable(self) -> None:
        init_db()
        init_db()
        with closing(get_connection()) as conn:
            names = {row["name"] for row in conn.execute("PRAGMA table_info(reviews);")}
        self.assertLessEqual({"user_id", "hidden"}, names)

    async def test_member_can_edit_and_delete_only_own_review(self) -> None:
        async with self.client() as mine, self.client() as other:
            await self.register(mine)
            await self.register(other, "baska@ornek.com")
            self.assertEqual((await mine.post("/api/perfumes/1/reviews", json=REVIEW)).status_code, 201)
            item = (await mine.get("/api/me/reviews")).json()["items"][0]
            self.assertEqual(item["comment"], REVIEW["comment"])
            url = f"/api/me/reviews/{item['id']}"
            self.assertEqual((await other.put(url, json=REVIEW)).status_code, 404)
            self.assertEqual((await other.delete(url)).status_code, 404)
            edited = await mine.put(url, json={**REVIEW, "rating": 2})
            self.assertEqual(edited.json()["items"][0]["rating"], 2)
            self.assertEqual(edited.json()["items"][0]["comment"], REVIEW["comment"])
            self.assertEqual((await mine.delete(url)).json()["items"], [])

    async def test_guest_reviews_still_work(self) -> None:
        async with self.client() as client:
            self.assertEqual((await client.post("/api/perfumes/1/reviews", json=REVIEW)).status_code, 201)
            self.assertEqual((await client.get("/api/me/reviews")).status_code, 401)

    async def test_diary_flow(self) -> None:
        async with self.client() as client:
            self.assertEqual((await client.post("/api/me/diary", json={"perfume_id": 1})).status_code, 401)
            await self.register(client)
            self.assertTrue((await client.post("/api/me/diary", json={"perfume_id": 1})).json()["created"])
            self.assertFalse((await client.post("/api/me/diary", json={"perfume_id": 1})).json()["created"])
            self.assertEqual((await client.post("/api/me/diary", json={"perfume_id": 99999})).status_code, 404)
            entry = (await client.get("/api/me/diary")).json()["items"][0]
            url = f"/api/me/diary/{entry['id']}"
            self.assertEqual((await client.put(url, json={"hours": 30, "note": ""})).status_code, 422)
            updated = (await client.put(url, json={"hours": 6, "note": "Ofiste"})).json()
            self.assertEqual(updated["items"][0]["hours"], 6)
            self.assertEqual(updated["most_used"][0]["times"], 1)
            self.assertEqual((await client.delete(url)).json()["items"], [])

    async def test_admin_is_closed_to_members_and_can_moderate(self) -> None:
        async with self.client() as client:
            self.assertEqual((await client.get("/api/admin/reviews")).status_code, 401)
            await self.register(client)
            self.assertEqual((await client.get("/api/admin/reviews")).status_code, 403)
            self.assertEqual((await client.post("/api/admin/perfumes", json=PERFUME)).status_code, 403)
            self.assertTrue(make_admin("esra@ornek.com"))

            before = (await client.get("/api/perfumes/1/reviews")).json()["summary"]["review_count"]
            review_id = (await client.get("/api/perfumes/1/reviews")).json()["items"][0]["id"]
            await client.put(f"/api/admin/reviews/{review_id}", json={"hidden": True})
            self.assertEqual(
                (await client.get("/api/perfumes/1/reviews")).json()["summary"]["review_count"], before - 1
            )

    async def test_admin_photo_upload_checks_the_file(self) -> None:
        async with self.client() as client:
            await self.register(client)
            url = "/api/admin/perfumes/1/photo"
            photo = b"RIFF\x00\x00\x00\x00WEBP" + b"0" * 64
            self.assertEqual((await client.post(url, content=photo)).status_code, 403)
            make_admin("esra@ornek.com")
            with patch.object(admin_photos, "PHOTO_DIR", Path(self._tmp_dir.name)):
                self.assertEqual((await client.post(url, content=b"<script>")).status_code, 415)
                self.assertEqual((await client.post(url, content=photo + b"0" * 2_000_000)).status_code, 413)
                self.assertEqual((await client.post("/api/admin/perfumes/99999/photo", content=photo)).status_code, 404)
                saved = await client.post(url, content=photo)
                self.assertEqual(saved.status_code, 200)
                self.assertTrue((Path(self._tmp_dir.name) / saved.json()["image_url"].rsplit("/", 1)[-1]).is_file())
        seed_perfumes()
        perfume = next(item for item in list_perfumes() if item["id"] == 1)
        self.assertEqual(perfume["image_url"], saved.json()["image_url"])

    async def test_admin_perfume_edits_survive_restart(self) -> None:
        async with self.client() as client:
            await self.register(client)
            make_admin("esra@ornek.com")
            self.assertEqual((await client.post("/api/admin/perfumes", json=PERFUME)).status_code, 201)
            self.assertEqual((await client.post("/api/admin/perfumes", json=PERFUME)).status_code, 409)
            for bad in ({"top_pct": 50}, {"image_url": "https://kotu.example/x.png"}, {"floral_tags": ["yok"]}):
                res = await client.post("/api/admin/perfumes", json={**PERFUME, "name": "Baska", **bad})
                self.assertEqual(res.status_code, 422, bad)
            renamed = {**PERFUME, "name": "Yeni Ad"}
            self.assertEqual((await client.put("/api/admin/perfumes/1", json=renamed)).status_code, 200)
        total = len(list_perfumes())
        self.assertEqual(seed_perfumes(), 0)
        invalidate_perfume_cache()
        self.assertEqual(len(list_perfumes()), total)
        self.assertEqual(next(p for p in list_perfumes() if p["id"] == 1)["name"], "Yeni Ad")

    async def test_password_reset_link_works_once_and_reveals_nothing(self) -> None:
        links = []
        with patch.dict(os.environ, {"SMTP_HOST": "smtp.test", "MAIL_FROM": "a@test"}), patch(
            "backend.password_reset.send_mail", side_effect=lambda to, subject, body: links.append(body)
        ):
            async with self.client() as client:
                await self.register(client)
                known = await client.post("/api/auth/forgot", json={"email": "esra@ornek.com"})
                unknown = await client.post("/api/auth/forgot", json={"email": "yok@ornek.com"})
                self.assertEqual((known.status_code, known.json()), (unknown.status_code, unknown.json()))
                self.assertEqual(len(links), 1)
                token = links[0].split("#sifirla=")[1].split()[0]
                body = {"token": token, "new_password": "yepyeni-sifre-1"}
                self.assertEqual((await client.post("/api/auth/reset", json=body)).status_code, 200)
                self.assertEqual((await client.post("/api/auth/reset", json=body)).status_code, 400)
                self.assertIsNone((await client.get("/api/auth/me")).json()["user"])
                login = {"email": "esra@ornek.com", "password": "yepyeni-sifre-1"}
                self.assertEqual((await client.post("/api/auth/login", json=login)).status_code, 200)

    async def test_forgot_password_is_closed_in_production_without_mail(self) -> None:
        with patch.dict(os.environ, {"APP_ENV": "production", "SMTP_HOST": "", "MAIL_FROM": ""}):
            async with self.client() as client:
                res = await client.post("/api/auth/forgot", json={"email": "esra@ornek.com"})
        self.assertEqual(res.status_code, 503)

    async def test_new_pages_are_served_without_inline_styles(self) -> None:
        async with self.client() as client:
            for page in ("/gift.html", "/admin.html", "/account.html"):
                res = await client.get(page)
                self.assertEqual(res.status_code, 200)
                self.assertNotIn("style=", res.text)


if __name__ == "__main__":
    unittest.main()
