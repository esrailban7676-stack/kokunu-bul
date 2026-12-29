from contextlib import closing
import gc
import json
import os
import re
import sys
import tempfile
import unittest
from pathlib import Path

import httpx

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend import auth, auth_store  # noqa: E402
from backend.app import app  # noqa: E402
from backend.database import get_connection, init_db, invalidate_perfume_cache, list_perfumes  # noqa: E402
from backend.seed_data import seed_perfumes  # noqa: E402

PASSWORD = "lavanta-ve-sedir"
QUIZ = {
    "scent_family": "odunsu",
    "season": "her_mevsim",
    "occasion": "günlük",
    "intensity": "dengeli",
    "skin_type": "bilmiyorum",
    "budget": "fark_etmez",
}


class MembershipTests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._prev_db_url = os.environ.get("DATABASE_URL")
        cls._tmp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        db_path = Path(cls._tmp_dir.name) / "test_membership.db"
        os.environ["DATABASE_URL"] = f"sqlite:///{db_path.as_posix()}"
        invalidate_perfume_cache()
        init_db()
        seed_perfumes()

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
        for limiter in (auth.auth_rate_limiter, auth.email_rate_limiter, auth.account_rate_limiter):
            limiter.reset()
        with closing(get_connection()) as conn:
            conn.execute("DELETE FROM users;")
            conn.commit()

    def client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver")

    async def register(self, client: httpx.AsyncClient, email: str = "Esra@Ornek.com", **extra):
        body = {"name": "Esra", "email": email, "password": PASSWORD, "accept_storage": True, **extra}
        return await client.post("/api/auth/register", json=body)

    async def test_register_login_logout_flow(self) -> None:
        async with self.client() as client:
            self.assertIsNone((await client.get("/api/auth/me")).json()["user"])
            created = await self.register(client)
            self.assertEqual(created.status_code, 201)
            self.assertEqual(created.json()["user"]["email"], "esra@ornek.com")
            self.assertNotIn("password", created.text)
            self.assertEqual((await client.get("/api/auth/me")).json()["user"]["name"], "Esra")

            self.assertEqual((await client.post("/api/auth/logout", json={})).status_code, 200)
            self.assertIsNone((await client.get("/api/auth/me")).json()["user"])
            self.assertEqual((await client.get("/api/me/data")).status_code, 401)

            wrong = await client.post("/api/auth/login", json={"email": "esra@ornek.com", "password": "yanlis-sifre"})
            unknown = await client.post("/api/auth/login", json={"email": "yok@ornek.com", "password": PASSWORD})
            self.assertEqual((wrong.status_code, unknown.status_code), (401, 401))
            self.assertEqual(wrong.json(), unknown.json())
            good = await client.post("/api/auth/login", json={"email": "ESRA@ornek.com", "password": PASSWORD})
            self.assertEqual(good.status_code, 200)

    async def test_register_rejects_bad_input_and_duplicates(self) -> None:
        async with self.client() as client:
            self.assertEqual((await self.register(client, email="gecersiz")).status_code, 422)
            self.assertEqual((await self.register(client, password="kisa")).status_code, 422)
            self.assertEqual((await self.register(client, name=" ")).status_code, 422)
            self.assertEqual((await self.register(client, accept_storage=False)).status_code, 422)
            self.assertEqual((await self.register(client, is_admin=True)).status_code, 422)
            self.assertEqual((await self.register(client)).status_code, 201)
            self.assertEqual((await self.register(client, email="esra@ornek.com")).status_code, 409)

    async def test_password_and_session_are_never_stored_in_plain_text(self) -> None:
        async with self.client() as client:
            await self.register(client)
        with closing(get_connection()) as conn:
            stored = conn.execute("SELECT password_hash FROM users;").fetchone()["password_hash"]
        self.assertNotIn(PASSWORD, stored)
        self.assertTrue(auth_store.verify_password(PASSWORD, stored))
        self.assertFalse(auth_store.verify_password(PASSWORD + "x", stored))
        token = auth_store.create_session(auth_store.authenticate("esra@ornek.com", PASSWORD)["id"])
        with closing(get_connection()) as conn:
            hashes = [row["token_hash"] for row in conn.execute("SELECT token_hash FROM sessions;")]
            self.assertNotIn(token, hashes)
            conn.execute("UPDATE sessions SET expires_at = 1;")
            conn.commit()
        self.assertIsNone(auth_store.get_session_user(token))

    async def test_account_data_is_private_to_each_user(self) -> None:
        data = {
            "favorites": [{"id": 1, "shelf": "gece"}, {"id": 1, "shelf": "yaz"}, {"id": 99999, "shelf": "yaz"}],
            "loved_perfume_ids": [2],
            "liked_perfume_ids": [],
            "disliked_perfume_ids": [3],
        }
        async with self.client() as first, self.client() as second:
            await self.register(first)
            self.assertTrue((await first.get("/api/me/data")).json()["is_new"])
            saved = await first.put("/api/me/data", json=data)
            self.assertEqual(saved.status_code, 200)
            self.assertEqual([(f["id"], f["shelf"]) for f in saved.json()["favorites"]], [(1, "yaz")])
            self.assertEqual(saved.headers.get("cache-control"), "no-store")

            await self.register(second, email="baska@ornek.com")
            self.assertEqual((await second.get("/api/me/data")).json()["favorites"], [])
            self.assertEqual((await first.get("/api/me/data")).json()["loved_perfume_ids"], [2])
            bad = await first.put("/api/me/data", json={**data, "loved_perfume_ids": [-1]})
            self.assertEqual(bad.status_code, 422)

    async def test_password_change_closes_other_sessions_and_delete_removes_data(self) -> None:
        async with self.client() as phone, self.client() as laptop:
            await self.register(phone)
            await laptop.post("/api/auth/login", json={"email": "esra@ornek.com", "password": PASSWORD})
            await laptop.put("/api/me/data", json={"loved_perfume_ids": [1]})
            denied = await phone.post(
                "/api/auth/password", json={"current_password": "yanlis-sifre", "new_password": "yeni-sifre-123"}
            )
            self.assertEqual(denied.status_code, 403)
            changed = await phone.post(
                "/api/auth/password", json={"current_password": PASSWORD, "new_password": "yeni-sifre-123"}
            )
            self.assertEqual(changed.status_code, 200)
            self.assertEqual((await laptop.get("/api/me/data")).status_code, 401)
            self.assertEqual((await phone.get("/api/me/data")).status_code, 200)

            self.assertEqual((await phone.post("/api/me/delete", json={"password": PASSWORD})).status_code, 403)
            gone = await phone.post("/api/me/delete", json={"password": "yeni-sifre-123"})
            self.assertEqual(gone.status_code, 200)
        with closing(get_connection()) as conn:
            for table in ("users", "sessions", "user_data"):
                self.assertEqual(conn.execute(f"SELECT COUNT(*) FROM {table};").fetchone()[0], 0, table)

    async def test_cross_site_requests_and_brute_force_are_blocked(self) -> None:
        async with self.client() as client:
            body = {"email": "esra@ornek.com", "password": "yanlis-sifre"}
            cross = await client.post("/api/auth/login", json=body, headers={"Origin": "https://evil.example"})
            self.assertEqual(cross.status_code, 403)
            same = await client.post("/api/auth/login", json=body, headers={"Origin": "http://testserver"})
            self.assertEqual(same.status_code, 401)
            codes = [(await client.post("/api/auth/login", json=body)).status_code for _ in range(12)]
            self.assertEqual(codes[-1], 429)

    async def test_quiz_gender_and_every_season(self) -> None:
        async with self.client() as client:
            for gender, allowed in (("erkek", {"erkek", "unisex"}), ("kadın", {"kadın", "unisex"}), ("unisex", {"unisex"})):
                res = await client.post("/api/recommend", json={**QUIZ, "gender": gender})
                self.assertEqual(res.status_code, 200)
                body = res.json()
                shown = [body["primary"], *body["alternatives"], body["dupe_option"]]
                self.assertTrue({item["gender_style"] for item in shown} <= allowed, gender)
                self.assertGreaterEqual(len(body["primary"]["seasons"]), 2)
            self.assertEqual((await client.post("/api/recommend", json=QUIZ)).status_code, 200)
            bad = await client.post("/api/recommend", json={**QUIZ, "gender": "robot"})
            self.assertEqual(bad.status_code, 422)

    def test_service_worker_assets_and_versions_match(self) -> None:
        frontend = ROOT_DIR / "frontend"
        worker = (frontend / "sw.js").read_text(encoding="utf-8")
        listed = re.findall(r'^  "(/[^"]*)",$', worker, re.M)
        for path in listed:
            name = path.split("?")[0].lstrip("/") or "index.html"
            self.assertTrue((frontend / name).is_file(), path)
        versions = set()
        for source in [*frontend.glob("*.html"), *(frontend / "js").glob("*.js"), frontend / "sw.js"]:
            versions |= set(re.findall(r"\.(?:js|css)\?v=(\d+)", source.read_text(encoding="utf-8")))
        self.assertEqual(len(versions), 1, versions)

    async def test_catalog_is_real_and_searchable(self) -> None:
        catalog = json.loads((ROOT_DIR / "data" / "perfumes.json").read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(catalog), 100)
        self.assertFalse([p["name"] for p in catalog if p["known_as"]])
        for style, least in (("kadın", 40), ("unisex", 30), ("erkek", 30)):
            self.assertGreaterEqual(sum(p["gender_style"] == style for p in catalog), least, style)
        self.assertEqual([p["name"] for p in list_perfumes(q="dior sauvage")], ["Sauvage"])


if __name__ == "__main__":
    unittest.main()
