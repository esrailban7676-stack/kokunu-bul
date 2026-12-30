"""Gerçek siteye geçiş: veri taşıma, öneri kalitesi, parfüm sayfaları, doğrulama, iletişim ve sayaçlar."""

from contextlib import closing
import gc
import json
import os
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend import auth, contact, osm_search, telemetry  # noqa: E402
from backend.app import app, reviews_post_rate_limiter  # noqa: E402
from backend.database import get_connection, init_db, invalidate_perfume_cache, list_perfumes  # noqa: E402
from backend.make_admin import make_admin  # noqa: E402
from backend.recommender import QuizAnswers, recommend_perfumes  # noqa: E402
from backend.security import get_client_ip  # noqa: E402
from backend.seed_data import seed_perfumes  # noqa: E402
from backend.seed_reviews import load_sample_reviews, remove_sample_reviews  # noqa: E402

PASSWORD = "lavanta-ve-sedir"
QUIZ = {"scent_family": "odunsu", "season": "kış", "occasion": "gece", "intensity": "yoğun",
        "skin_type": "karma", "budget": "orta", "gender": "erkek"}
REVIEW = {"author_name": "Esra", "rating": 4, "longevity_rating": 4, "sillage_rating": 3, "skin_type": "kuru",
          "comment": "Dolce & Gabbana gibi, 5 < 6 saat kalıyor."}


class FakeRequest:
    def __init__(self, headers):
        self.headers = headers
        self.client = type("Client", (), {"host": "10.0.0.1"})()


class RealCatalogTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self._prev_db_url = os.environ.get("DATABASE_URL")
        self._tmp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        os.environ["DATABASE_URL"] = f"sqlite:///{(Path(self._tmp_dir.name) / 'test_real_catalog.db').as_posix()}"
        invalidate_perfume_cache()
        init_db()
        for limiter in (auth.auth_rate_limiter, auth.verify_send_limiter, contact.contact_rate_limiter,
                        telemetry.event_rate_limiter, telemetry.client_error_limiter, reviews_post_rate_limiter):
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

    def insert_old(self, conn, perfume_id, name, brand) -> None:
        conn.execute(
            "INSERT INTO perfumes (id, name, brand, gender_style, top_notes, heart_notes, base_notes, floral_tags,"
            " seasons, occasions, skin_types, price_tier, longevity_score, sillage_score, description, image_url)"
            " VALUES (?, ?, ?, 'erkek', 'a', 'b', 'c', 'odunsu', 'kış', 'gece', 'kuru', 'orta', 3, 3, 'x', '/x.webp');",
            (perfume_id, name, brand),
        )

    def test_old_catalog_moves_without_losing_user_records(self) -> None:
        with closing(get_connection()) as conn:
            self.insert_old(conn, 1, "Gül Bahçesi EDP", "Atelier Lumière")
            self.insert_old(conn, 22, "Baharatlı Sedir Muadil", "Essence No.27")
            self.insert_old(conn, 45, "Sauvage", "Dior")
            conn.execute("INSERT INTO users (id, name, email, password_hash) VALUES (1, 'Esra', 'e@ornek.com', 'x');")
            conn.execute("INSERT INTO diary (user_id, perfume_id, day) VALUES (1, 22, '2026-12-20');")
            payload = {"favorites": [{"id": 22, "shelf": "gece"}, {"id": 1, "shelf": "yaz"}], "loved_perfume_ids": [22]}
            conn.execute("INSERT INTO user_data (user_id, payload) VALUES (1, ?);", (json.dumps(payload),))
            conn.commit()
        seed_perfumes()
        by_id = {item["id"]: item for item in list_perfumes()}
        self.assertEqual((by_id[1]["brand"], by_id[1]["name"]), ("Chloé", "Eau de Parfum"))
        self.assertNotIn(22, by_id)
        with closing(get_connection()) as conn:
            self.assertEqual(conn.execute("SELECT perfume_id FROM diary;").fetchone()[0], 45)
            moved = json.loads(conn.execute("SELECT payload FROM user_data;").fetchone()[0])
        self.assertEqual([fav["id"] for fav in moved["favorites"]], [45, 1])
        self.assertEqual(moved["loved_perfume_ids"], [45])
        self.assertEqual(seed_perfumes(), 0)

    def test_sample_reviews_are_removed_but_real_ones_stay(self) -> None:
        seed_perfumes()
        sample = load_sample_reviews()[0]
        with closing(get_connection()) as conn:
            for name, comment in ((sample["author_name"], sample["comment"]), ("Gerçek Kişi", "Gerçek bir deneyim yorumu.")):
                conn.execute(
                    "INSERT INTO reviews (perfume_id, author_name, rating, longevity_rating, sillage_rating, skin_type,"
                    " comment, created_at) VALUES (1, ?, 5, 5, 5, 'kuru', ?, ?);",
                    (name, comment, sample["created_at"]),
                )
            conn.commit()
        self.assertEqual(remove_sample_reviews(), 1)
        with closing(get_connection()) as conn:
            self.assertEqual(conn.execute("SELECT author_name FROM reviews;").fetchone()[0], "Gerçek Kişi")

    def test_old_escaped_reviews_are_fixed_once(self) -> None:
        seed_perfumes()
        insert = ("INSERT INTO reviews (perfume_id, author_name, rating, longevity_rating, sillage_rating, skin_type,"
                  " comment) VALUES (1, 'A', 5, 5, 5, 'kuru', ?);")
        with closing(get_connection()) as conn:
            conn.execute("PRAGMA user_version = 0;")
            conn.execute(insert, ("Dolce &amp; Gabbana",))
            conn.commit()
        init_db()
        with closing(get_connection()) as conn:
            conn.execute(insert, ("Kodda &amp; yazıyor",))
            conn.commit()
        init_db()
        with closing(get_connection()) as conn:
            texts = [row[0] for row in conn.execute("SELECT comment FROM reviews ORDER BY id;")]
        self.assertEqual(texts, ["Dolce & Gabbana", "Kodda &amp; yazıyor"])

    def test_recommendations_respect_budget_and_explain_each_perfume(self) -> None:
        seed_perfumes()
        catalog = list_perfumes()
        seen = set()
        for family in ("gül", "yasemin", "lavanta", "vanilya", "narenciye", "odunsu"):
            for budget in ("ekonomik", "orta", "lüks"):
                for gender in ("kadın", "erkek", "unisex", "fark_etmez"):
                    answers = QuizAnswers(**{**QUIZ, "scent_family": family, "budget": budget, "gender": gender})
                    result = recommend_perfumes(catalog, answers)
                    shown = [result["primary"], *result["alternatives"]]
                    self.assertEqual({item["price_tier"] for item in shown}, {budget})
                    reasons = [item["why_it_fits"] for item in shown]
                    self.assertEqual(len(set(reasons)), 3, reasons)
                    seen.add(result["primary"]["id"])
        self.assertGreater(len(seen), 30)

    def test_shared_result_shows_the_same_perfumes(self) -> None:
        seed_perfumes()
        catalog = list_perfumes()
        first = recommend_perfumes(catalog, QuizAnswers(**QUIZ, loved_perfume_ids=[1, 2]))
        ids = [first["primary"]["id"], *(item["id"] for item in first["alternatives"])]
        shared = recommend_perfumes(catalog, QuizAnswers(**QUIZ, pinned_ids=ids))
        self.assertEqual([shared["primary"]["id"], *(item["id"] for item in shared["alternatives"])], ids)

    def test_every_province_shop_brand_has_perfumes_in_the_catalog(self) -> None:
        source = (ROOT_DIR / "frontend" / "js" / "province-shops.js").read_text(encoding="utf-8")
        shop_brands = set(re.findall(r'^    \["([^"]+)"', source, re.MULTILINE))
        catalog = json.loads((ROOT_DIR / "data" / "perfumes.json").read_text(encoding="utf-8"))
        self.assertEqual(shop_brands, {"Loris", "Bargello", "MAD Parfüm", "D&P Perfumum"})
        self.assertEqual(shop_brands - {perfume["brand"] for perfume in catalog}, set())

    def test_client_ip_cannot_be_spoofed(self) -> None:
        headers = {"x-forwarded-for": "1.1.1.1, 203.0.113.9"}
        with patch.dict(os.environ, {"TRUST_PROXY_HEADERS": "true", "CLIENT_IP_HEADER": ""}):
            self.assertEqual(get_client_ip(FakeRequest(headers)), "203.0.113.9")
        with patch.dict(os.environ, {"TRUST_PROXY_HEADERS": "true", "CLIENT_IP_HEADER": "cf-connecting-ip"}):
            self.assertEqual(get_client_ip(FakeRequest({**headers, "cf-connecting-ip": "198.51.100.4"})), "198.51.100.4")
        with patch.dict(os.environ, {"TRUST_PROXY_HEADERS": "false"}):
            self.assertEqual(get_client_ip(FakeRequest(headers)), "10.0.0.1")

    async def test_catalog_pagination(self) -> None:
        seed_perfumes()
        async with self.client() as client:
            first = (await client.get("/api/perfumes?limit=12")).json()
            second = (await client.get("/api/perfumes?limit=12&offset=12")).json()
        self.assertEqual((len(first["items"]), len(second["items"])), (12, 12))
        self.assertGreater(first["total"], 100)
        self.assertFalse({item["id"] for item in first["items"]} & {item["id"] for item in second["items"]})

    async def test_every_perfume_has_a_page_and_unique_photo(self) -> None:
        seed_perfumes()
        items = list_perfumes()
        self.assertEqual(len({item["image_url"] for item in items}), len(items))
        async with self.client() as client:
            sitemap = (await client.get("/sitemap.xml")).text
            for item in items:
                page = await client.get(item["page_url"])
                self.assertEqual(page.status_code, 200, item["page_url"])
                self.assertNotIn("{{", page.text)
                self.assertNotIn("style=", page.text)
                self.assertIn(item["page_url"], sitemap)
                self.assertTrue((ROOT_DIR / "frontend" / item["image_url"].lstrip("/")).is_file(), item["image_url"])
            self.assertNotIn("aggregateRating", page.text)
            old = await client.get("/parfum/yanlis-ad-1")
            self.assertEqual((old.status_code, old.headers["location"]), (301, items[0]["page_url"]))
            for missing in ("/parfum/yok-99999", "/parfum/yok", "/parfum/x-²"):
                self.assertEqual((await client.get(missing)).status_code, 404, missing)
            self.assertIn("Sitemap: ", (await client.get("/robots.txt")).text)

    async def test_review_is_shown_as_written_and_rated_on_page(self) -> None:
        seed_perfumes()
        async with self.client() as client:
            created = await client.post("/api/perfumes/1/reviews", json=REVIEW)
            self.assertEqual(created.json()["review"]["comment"], REVIEW["comment"])
            page = await client.get(list_perfumes()[0]["page_url"])
        self.assertIn('"reviewCount": 1', page.text)

    async def test_email_verification_link_works_once(self) -> None:
        links = []
        with patch.dict(os.environ, {"SMTP_HOST": "smtp.test", "MAIL_FROM": "a@test"}), patch(
            "backend.verification.send_mail", side_effect=lambda to, subject, body: links.append(body)
        ):
            async with self.client() as client:
                body = {"name": "Esra", "email": "esra@ornek.com", "password": PASSWORD, "accept_storage": True}
                self.assertFalse((await client.post("/api/auth/register", json=body)).json()["user"]["email_verified"])
                token = links[0].split("#dogrula=")[1].split()[0]
                self.assertEqual((await client.post("/api/auth/verify", json={"token": token})).status_code, 200)
                self.assertEqual((await client.post("/api/auth/verify", json={"token": token})).status_code, 400)
                self.assertTrue((await client.get("/api/auth/me")).json()["user"]["email_verified"])

    async def test_contact_message_reaches_only_the_admin(self) -> None:
        message = {"name": "Deniz", "email": "deniz@ornek.com", "message": "Listede eksik bir parfüm var."}
        async with self.client() as client:
            self.assertEqual((await client.post("/api/iletisim", json=message)).status_code, 201)
            self.assertEqual((await client.post("/api/iletisim", json={**message, "website": "x"})).status_code, 201)
            self.assertEqual((await client.post("/api/iletisim", json={**message, "email": "x"})).status_code, 422)
            self.assertEqual((await client.get("/api/admin/messages")).status_code, 401)
            body = {"name": "Esra", "email": "esra@ornek.com", "password": PASSWORD, "accept_storage": True}
            await client.post("/api/auth/register", json=body)
            self.assertEqual((await client.get("/api/admin/messages")).status_code, 403)
            make_admin("esra@ornek.com")
            items = (await client.get("/api/admin/messages")).json()["items"]
            self.assertEqual([item["name"] for item in items], ["Deniz"])
            self.assertEqual((await client.delete(f"/api/admin/messages/{items[0]['id']}")).json()["items"], [])

    async def test_counters_and_errors_hold_no_personal_data(self) -> None:
        async with self.client() as client:
            for _ in range(2):
                self.assertEqual((await client.post("/api/olay", json={"name": "test_bitti"})).status_code, 202)
            self.assertEqual((await client.post("/api/olay", json={"name": "bilinmeyen"})).status_code, 422)
            error = {"message": "Hata: esra@ornek.com https://x.test/a?token=gizli", "page": "/account.html#sifirla=gizli"}
            await client.post("/api/hata", json=error)
        stats = telemetry.load_stats()
        self.assertEqual(stats["events"], [{"event": "test_bitti", "total": 2}])
        saved = json.dumps(stats["errors"])
        self.assertNotIn("gizli", saved)
        self.assertNotIn("esra@", saved)

    async def test_real_shop_and_place_answers_are_read_correctly(self) -> None:
        address = {"road": "Söğütlüçeşme Caddesi", "suburb": "Osmanağa Mahallesi", "town": "Kadıköy", "province": "İstanbul"}
        shop = {"osm_type": "node", "osm_id": 1, "type": "perfumery", "name": "Loris Parfüm", "lat": "40.9905",
                "lon": "29.0290", "address": address}
        answers = [[shop, {**shop, "osm_id": 2, "name": ""}], [{**shop, "osm_id": 3, "type": "cosmetics", "name": "Gratis"}]]
        with patch("backend.osm_search.query_nominatim", new=AsyncMock(side_effect=answers)):
            shops = await osm_search.fetch_shops(40.99, 29.03, 5000)
        self.assertEqual([item["name"] for item in shops], ["Loris Parfüm", "Gratis"])
        self.assertEqual(shops[0]["address"], "Söğütlüçeşme Caddesi, Osmanağa Mahallesi, Kadıköy, İstanbul")

        full = [{**shop, "osm_id": number} for number in range(100, 140)]
        near = {**shop, "osm_id": 7, "name": "Çok Yakın Parfümeri"}
        with patch("backend.osm_search.query_nominatim", new=AsyncMock(side_effect=[full, [near], []])):
            crowded = await osm_search.fetch_shops(40.99, 29.03, 6000)
        self.assertIn("Çok Yakın Parfümeri", [item["name"] for item in crowded])

        place = {"display_name": "Moda, Caferağa Mahallesi, Kadıköy, İstanbul, Marmara Bölgesi, 34710, Türkiye",
                 "lat": "40.98", "lon": "29.02"}
        osm_search.clear_places()
        with patch("backend.osm_search.query_nominatim", new=AsyncMock(return_value=[place])) as mock:
            async with self.client() as client:
                for _ in range(2):
                    found = (await client.get("/api/konum-ara", params={"q": "Moda"})).json()["items"]
        self.assertEqual(found[0]["label"], "Moda, Caferağa Mahallesi, Kadıköy, İstanbul")
        self.assertEqual(mock.await_count, 1)

    async def test_home_shows_only_real_visible_reviews(self) -> None:
        seed_perfumes()
        async with self.client() as client:
            self.assertEqual((await client.get("/api/reviews/latest")).json()["items"], [])
            await client.post("/api/perfumes/1/reviews", json=REVIEW)
            items = (await client.get("/api/reviews/latest")).json()["items"]
            self.assertEqual(items[0]["perfume"]["brand"], "Chloé")
            with closing(get_connection()) as conn:
                conn.execute("UPDATE reviews SET hidden = 1;")
                conn.commit()
            self.assertEqual((await client.get("/api/reviews/latest")).json()["items"], [])

    async def test_every_page_shares_one_design_and_links_legal_pages(self) -> None:
        async with self.client() as client:
            for path in sorted((ROOT_DIR / "frontend").glob("*.html")):
                html = (await client.get(f"/{path.name}")).text
                self.assertIn("/css/theme.css", html, path.name)
                self.assertIn("hm-header", html, path.name)
                self.assertIn('href="/gizlilik.html"', html, path.name)
                self.assertNotIn("style=", html, path.name)
                for link in set(re.findall(r'(?:src|href)="(/[^"#]*)"', html)):
                    if link.endswith(".apk") and not (ROOT_DIR / "frontend" / link[1:]).is_file():
                        continue  # APK, GitHub Actions ilk kez derleyince eklenir
                    self.assertEqual((await client.get(link)).status_code, 200, f"{path.name}: {link}")


if __name__ == "__main__":
    unittest.main()
