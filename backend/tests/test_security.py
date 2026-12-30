"""Güvenlik testleri: siteye saldırgan gözüyle yapılan denemeler. Hepsi geçici veritabanında çalışır."""

from contextlib import closing
import gc
import os
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend import auth, auth_store, contact, password_reset  # noqa: E402
from backend.admin_bootstrap import ensure_admin  # noqa: E402
from backend.app import api_rate_limiter, app, reviews_post_rate_limiter  # noqa: E402
from backend.body_limit import JSON_LIMIT, PHOTO_LIMIT  # noqa: E402
from backend.database import get_connection, init_db, invalidate_perfume_cache  # noqa: E402
from backend.password_rules import password_problem  # noqa: E402
from backend.security import build_csp, rate_limit_key  # noqa: E402
from backend.seed_data import seed_perfumes  # noqa: E402

PASSWORD = "lavanta-ve-sedir"
REVIEW = {"author_name": "Esra", "rating": 5, "longevity_rating": 4, "sillage_rating": 3, "skin_type": "kuru",
          "comment": "<script>alert('xss')</script> çok güzel"}


class SecurityTests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._prev_db_url = os.environ.get("DATABASE_URL")
        cls._tmp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        os.environ["DATABASE_URL"] = f"sqlite:///{(Path(cls._tmp_dir.name) / 'test_security.db').as_posix()}"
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
        for limiter in (auth.auth_rate_limiter, auth.email_rate_limiter, auth.account_rate_limiter,
                        auth.confirm_rate_limiter, contact.contact_rate_limiter, api_rate_limiter,
                        password_reset.reset_email_limiter, reviews_post_rate_limiter):
            limiter.reset()
        with closing(get_connection()) as conn:
            conn.execute("DELETE FROM users;")
            conn.execute("DELETE FROM reviews;")
            conn.commit()
            self.perfume_id = conn.execute("SELECT MIN(id) FROM perfumes;").fetchone()[0]
        invalidate_perfume_cache()

    def client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver")

    async def register(self, client: httpx.AsyncClient, email: str, password: str = PASSWORD) -> httpx.Response:
        body = {"name": "Esra", "email": email, "password": password, "accept_storage": True}
        return await client.post("/api/auth/register", json=body)

    async def test_private_files_are_never_served(self) -> None:
        paths = ("/.env", "/.git/config", "/kokunu_bul.db", "/backend/app.py", "/data/perfumes.json", "/TODO.md",
                 "/%2e%2e/.env", "/..%2f.env", "/js/..%5c..%5c.env", "/js/%2e%2e/%2e%2e/.env", "/%2e%2e%2fkokunu_bul.db")
        async with self.client() as client:
            for path in paths:
                self.assertEqual((await client.get(path)).status_code, 404, path)

    async def test_admin_is_closed_to_visitors_and_members(self) -> None:
        calls = [("GET", "/images"), ("GET", "/stats"), ("GET", "/reviews"), ("GET", "/messages"),
                 ("DELETE", "/messages/1"), ("PUT", "/reviews/1"), ("POST", "/perfumes"), ("PUT", "/perfumes/1"),
                 ("POST", "/perfumes/1/photo")]
        async with self.client() as client:
            for method, path in calls:
                self.assertEqual((await client.request(method, f"/api/admin{path}", json={})).status_code, 401, path)
            await self.register(client, "uye@ornek.com")
            for method, path in calls:
                self.assertEqual((await client.request(method, f"/api/admin{path}", json={})).status_code, 403, path)

    async def test_member_cannot_make_themselves_admin(self) -> None:
        async with self.client() as client:
            body = {"name": "Esra", "email": "a@ornek.com", "password": PASSWORD, "accept_storage": True, "is_admin": True}
            self.assertEqual((await client.post("/api/auth/register", json=body)).status_code, 422)
            await self.register(client, "a@ornek.com")
            self.assertEqual((await client.put("/api/me/data", json={"favorites": [], "is_admin": True})).status_code, 422)
            self.assertFalse((await client.get("/api/auth/me")).json()["user"]["is_admin"])

    async def test_admin_account_comes_only_from_the_environment(self) -> None:
        owner = {"ADMIN_EMAIL": "Yonetici@Ornek.com", "ADMIN_PASSWORD": "inci-ve-paculi-7"}
        with patch.dict(os.environ, {"ADMIN_EMAIL": "", "ADMIN_PASSWORD": ""}):
            self.assertFalse(ensure_admin())
        with patch.dict(os.environ, {**owner, "ADMIN_PASSWORD": "12345678"}):
            self.assertFalse(ensure_admin())
        with patch.dict(os.environ, owner):
            self.assertTrue(ensure_admin())
            self.assertTrue(ensure_admin())  # Yeniden başlatmada ikinci hesap açılmaz
            async with self.client() as client:
                body = {"email": "yonetici@ornek.com", "password": owner["ADMIN_PASSWORD"]}
                self.assertEqual((await client.post("/api/auth/login", json=body)).status_code, 200)
                self.assertEqual((await client.get("/api/admin/stats")).status_code, 200)

    async def test_admin_right_is_not_given_to_a_strangers_account(self) -> None:
        auth_store.create_user("Yabancı", "yonetici@ornek.com", "baska-bir-sifre-9")
        with patch.dict(os.environ, {"ADMIN_EMAIL": "yonetici@ornek.com", "ADMIN_PASSWORD": "inci-ve-paculi-7"}):
            self.assertFalse(ensure_admin())
        self.assertFalse(auth_store.authenticate("yonetici@ornek.com", "baska-bir-sifre-9")["is_admin"])

    async def test_members_cannot_touch_each_others_records(self) -> None:
        async with self.client() as owner, self.client() as other:
            await self.register(owner, "sahip@ornek.com")
            await self.register(other, "baskasi@ornek.com")
            await owner.post("/api/me/diary", json={"perfume_id": self.perfume_id})
            entry_id = (await owner.get("/api/me/diary")).json()["items"][0]["id"]
            await owner.post(f"/api/perfumes/{self.perfume_id}/reviews", json=REVIEW)
            review_id = (await owner.get("/api/me/reviews")).json()["items"][0]["id"]

            changed = {key: value for key, value in REVIEW.items() if key != "author_name"}
            self.assertEqual((await other.put(f"/api/me/diary/{entry_id}", json={"note": "x"})).status_code, 404)
            self.assertEqual((await other.delete(f"/api/me/diary/{entry_id}")).status_code, 404)
            self.assertEqual((await other.put(f"/api/me/reviews/{review_id}", json=changed)).status_code, 404)
            self.assertEqual((await other.delete(f"/api/me/reviews/{review_id}")).status_code, 404)
            self.assertEqual((await other.get("/api/me/diary")).json()["items"], [])
            self.assertEqual(len((await owner.get("/api/me/reviews")).json()["items"]), 1)

    async def test_sql_injection_attempts_change_nothing(self) -> None:
        async with self.client() as client:
            for attack in ("' OR '1'='1", "'; DROP TABLE users;--", "\" UNION SELECT password_hash FROM users--"):
                found = await client.get("/api/perfumes", params={"q": attack})
                self.assertEqual((found.status_code, found.json()["total"]), (200, 0), attack)
                login = await client.post("/api/auth/login", json={"email": attack, "password": attack})
                self.assertIn(login.status_code, (401, 422), attack)
            sort = await client.get("/api/perfumes", params={"sort": "id; DROP TABLE users"})
            self.assertEqual(sort.status_code, 422)
        with closing(get_connection()) as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM users;").fetchone()[0], 0)

    async def test_scripts_in_reviews_stay_harmless_text(self) -> None:
        async with self.client() as client:
            sent = await client.post(f"/api/perfumes/{self.perfume_id}/reviews", json=REVIEW)
            self.assertEqual(sent.status_code, 201)
            listed = await client.get(f"/api/perfumes/{self.perfume_id}/reviews")
            self.assertTrue(listed.headers["content-type"].startswith("application/json"))
            page = await client.get(f"/parfum/p-{self.perfume_id}", follow_redirects=True)
            self.assertNotIn("alert('xss')", page.text)
        for path in (ROOT_DIR / "frontend" / "js").glob("*.js"):
            source = path.read_text(encoding="utf-8")
            self.assertIsNone(re.search(r"innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(", source), path.name)

    async def test_note_pages_reject_injected_addresses(self) -> None:
        async with self.client() as client:
            for bad in ("%3Cscript%3Ealert(1)%3C%2Fscript%3E", "..%2F..%2F.env", "gul'%20OR%201=1--", "gul%00", "a" * 3000):
                page = await client.get(f"/nota/{bad}")
                self.assertEqual(page.status_code, 404, bad[:40])
                self.assertNotIn("alert(1)", page.text)
            for path in ("/notalar", "/nota/gul"):
                headers = (await client.get(path)).headers
                self.assertIn("default-src 'self'", headers["content-security-policy"], path)
                self.assertEqual(headers["x-frame-options"], "DENY", path)
            for path in ("/data/ceviriler/arayuz-1.txt", "/i18n/../../.env", "/i18n/%2e%2e/%2e%2e/.env"):
                self.assertEqual((await client.get(path)).status_code, 404, path)

    async def test_multi_choice_quiz_rejects_abuse(self) -> None:
        good = {"scent_family": ["gül"], "season": ["yaz"], "occasion": ["gece"], "intensity": "dengeli",
                "skin_type": "kuru", "budget": ["orta"]}
        async with self.client() as client:
            self.assertEqual((await client.post("/api/recommend", json=good)).status_code, 200)
            for bad in ({"scent_family": ["gül"] * 500}, {"season": [["yaz"]]}, {"occasion": {"a": 1}}, {"budget": None},
                        {"skin_tone": "<script>"}, {"skin_tone": ["açık"]}, {"scent_family": ["'; DROP TABLE users;--"]}):
                self.assertEqual((await client.post("/api/recommend", json={**good, **bad})).status_code, 422, str(bad)[:60])

    async def test_oversized_bodies_are_rejected(self) -> None:
        async def hidden_size():
            for _ in range(20):
                yield b"a" * 8192

        headers = {"Content-Type": "application/json"}
        async with self.client() as client:
            declared = await client.post("/api/recommend", content=b"a" * (JSON_LIMIT + 1), headers=headers)
            self.assertEqual(declared.status_code, 413)
            chunked = await client.post("/api/recommend", content=hidden_size(), headers=headers)
            self.assertEqual(chunked.status_code, 413)
            photo = await client.post("/api/admin/perfumes/1/photo", content=b"a" * (PHOTO_LIMIT + 1))
            self.assertEqual(photo.status_code, 413)

    async def test_requests_from_other_sites_are_refused(self) -> None:
        url = f"/api/perfumes/{self.perfume_id}/reviews"
        async with self.client() as client:
            for headers in ({"Origin": "https://kotu.example"}, {"Origin": "null"}, {"Sec-Fetch-Site": "cross-site"}):
                self.assertEqual((await client.post(url, json=REVIEW, headers=headers)).status_code, 403, headers)
                self.assertEqual((await client.post("/api/auth/logout", headers=headers)).status_code, 403, headers)
            foreign = await client.get("/api/perfumes?limit=1", headers={"Origin": "https://kotu.example"})
            self.assertNotIn("access-control-allow-origin", foreign.headers)

    async def test_easy_passwords_are_refused(self) -> None:
        for password in ("12345678", "87654321", "aaaaaaaa", "qwertyui", "Password123", "Sifre123", "galatasaray"):
            self.assertIsNotNone(password_problem(password), password)
        self.assertIsNone(password_problem(PASSWORD))
        async with self.client() as client:
            self.assertEqual((await self.register(client, "a@ornek.com", "12345678")).status_code, 422)
            self.assertEqual((await self.register(client, "esrailban@ornek.com", "EsraIlban")).status_code, 422)

    async def test_password_guessing_on_an_open_session_is_limited(self) -> None:
        async with self.client() as client:
            await self.register(client, "a@ornek.com")
            codes = []
            for _ in range(17):
                auth.auth_rate_limiter.reset()
                codes.append((await client.post("/api/me/delete", json={"password": "yanlis-sifre"})).status_code)
        self.assertEqual((codes[0], codes[-1]), (403, 429))

    async def test_session_cookie_and_stored_secrets(self) -> None:
        with patch("backend.auth.is_production", return_value=True):
            async with self.client() as client:
                created = await self.register(client, "a@ornek.com")
        cookie = created.headers["set-cookie"]
        for flag in ("HttpOnly", "Secure", "SameSite=lax"):
            self.assertIn(flag.lower(), cookie.lower())
        token = cookie.split("=", 1)[1].split(";", 1)[0]
        with closing(get_connection()) as conn:
            stored = conn.execute("SELECT token_hash FROM sessions;").fetchone()[0]
            password_hash = conn.execute("SELECT password_hash FROM users;").fetchone()[0]
        self.assertNotEqual(stored, token)
        self.assertTrue(password_hash.startswith("scrypt$"))
        self.assertNotIn(PASSWORD, password_hash)

    async def test_forgot_password_does_not_reveal_accounts(self) -> None:
        async with self.client() as client:
            await self.register(client, "var@ornek.com")
            known = await client.post("/api/auth/forgot", json={"email": "var@ornek.com"})
            unknown = await client.post("/api/auth/forgot", json={"email": "yok@ornek.com"})
        self.assertEqual((known.status_code, known.json()), (unknown.status_code, unknown.json()))

    async def test_security_headers_on_every_kind_of_page(self) -> None:
        async with self.client() as client:
            for path in ("/", "/stores.html", "/api/health", "/olmayan", "/js/app.js"):
                headers = (await client.get(path)).headers
                self.assertEqual(headers["x-frame-options"], "DENY", path)
                self.assertEqual(headers["x-content-type-options"], "nosniff", path)
                self.assertEqual(headers["cross-origin-opener-policy"], "same-origin", path)
                self.assertIn("object-src 'none'", headers["content-security-policy"], path)
        for word in ("unsafe-inline", "unsafe-eval", "unpkg.com;", " https:;", "*"):
            self.assertNotIn(word, build_csp())

    def test_outside_scripts_are_pinned_with_a_signature(self) -> None:
        for path in (ROOT_DIR / "frontend").glob("*.html"):
            for tag in re.findall(r'<(?:script|link rel="stylesheet")[^>]*https://unpkg\.com[^>]*>', path.read_text(encoding="utf-8")):
                self.assertIn('integrity="sha256-', tag, path.name)

    def test_ipv6_visitors_cannot_dodge_the_limit(self) -> None:
        self.assertEqual(rate_limit_key("2001:db8:1:2::1"), rate_limit_key("2001:db8:1:2:ffff::9"))
        self.assertNotEqual(rate_limit_key("2001:db8:1:2::1"), rate_limit_key("2001:db8:1:3::1"))
        self.assertEqual(rate_limit_key("::ffff:10.0.0.1"), "10.0.0.1")
        self.assertEqual(rate_limit_key("10.0.0.1"), "10.0.0.1")

    async def test_qr_code_ignores_a_forged_host(self) -> None:
        async with self.client() as client:
            normal = await client.get(f"/api/perfumes/{self.perfume_id}/qr.svg")
            forged = await client.get(f"/api/perfumes/{self.perfume_id}/qr.svg", headers={"Host": "kotu.example"})
        self.assertEqual(normal.text, forged.text)


if __name__ == "__main__":
    unittest.main()
