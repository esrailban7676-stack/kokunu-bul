"""Kalıcı kayıt, Brevo e-postası ve telefona indirme sayfası. Gerçek hizmetlere bağlanılmaz."""

from contextlib import closing
import gc
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

import httpx

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend import cloud_backup, mailer
from backend.app import app
from backend.database import get_connection, init_db, invalidate_perfume_cache, resolve_db_path


class FakeRedis:
    def __init__(self) -> None:
        self.data, self.down = {}, False

    def post(self, _url, json, headers, timeout):
        request = httpx.Request("POST", "https://yedek.test")
        if self.down or headers["Authorization"] != "Bearer gizli":
            return httpx.Response(500, request=request)
        name, key, *rest = json
        if name == "SET":
            self.data[key] = rest[0]
        return httpx.Response(200, json={"result": self.data.get(key) if name == "GET" else "OK"}, request=request)


class BackupMailInstallTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self._folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self._env = patch.dict(os.environ, {"DATABASE_URL": f"sqlite:///{(Path(self._folder.name) / 'a.db').as_posix()}"})
        self._env.start()
        self.redis = FakeRedis()
        self._http = patch.object(cloud_backup.httpx, "post", self.redis.post)
        self._http.start()
        self._sleep = patch.object(cloud_backup.time, "sleep", lambda _seconds: None)
        self._sleep.start()
        invalidate_perfume_cache()

    def tearDown(self) -> None:
        self._sleep.stop()
        self._http.stop()
        self._env.stop()
        invalidate_perfume_cache()
        gc.collect()
        self._folder.cleanup()

    def new_backup(self) -> cloud_backup.CloudBackup:
        return cloud_backup.CloudBackup("https://yedek.test", "gizli")

    def add_user(self, email: str) -> None:
        with closing(get_connection()) as conn:
            conn.execute("INSERT INTO users (name, email, password_hash) VALUES ('Esra', ?, 'x');", (email,))
            conn.commit()

    def emails(self) -> list:
        with closing(get_connection()) as conn:
            return [row["email"] for row in conn.execute("SELECT email FROM users ORDER BY id;")]

    def test_members_survive_a_wiped_server(self) -> None:
        first = self.new_backup()
        self.assertFalse(first.restore())
        init_db()
        self.add_user("a@ornek.com")
        self.assertTrue(first.save())
        self.assertFalse(first.save())  # Değişiklik yoksa yeniden gönderilmez
        gc.collect()
        resolve_db_path().unlink()
        self.assertTrue(self.new_backup().restore())
        init_db()
        self.assertEqual(self.emails(), ["a@ornek.com"])

    def test_failed_restore_never_overwrites_the_backup(self) -> None:
        first = self.new_backup()
        first.restore()
        init_db()
        self.add_user("a@ornek.com")
        first.save()
        kept = self.redis.data["kokunu-bul:db"]
        self.redis.down = True
        second = self.new_backup()
        self.assertFalse(second.restore())
        self.redis.down = False
        self.add_user("b@ornek.com")
        self.assertFalse(second.save())
        self.assertEqual(self.redis.data["kokunu-bul:db"], kept)
        self.redis.data["kokunu-bul:db"] = "bozuk"
        third = self.new_backup()
        self.assertFalse(third.restore())
        self.assertFalse(third.ready)
        self.assertEqual(self.emails(), ["a@ornek.com", "b@ornek.com"])

    def test_old_server_does_not_overwrite_the_new_one(self) -> None:
        old = self.new_backup()
        old.restore()
        init_db()
        old.save()
        new = self.new_backup()
        new.restore()
        self.add_user("yeni@ornek.com")
        kept = self.redis.data["kokunu-bul:db"]
        self.assertFalse(old.save())
        self.assertEqual(self.redis.data["kokunu-bul:db"], kept)
        self.assertTrue(new.save())

    def test_backup_is_off_without_settings_and_refuses_plain_http(self) -> None:
        with patch.dict(os.environ, {"UPSTASH_REDIS_REST_URL": "", "UPSTASH_REDIS_REST_TOKEN": ""}):
            self.assertIsNone(cloud_backup.from_env())
        with patch.dict(os.environ, {"UPSTASH_REDIS_REST_URL": "http://x", "UPSTASH_REDIS_REST_TOKEN": "y"}):
            self.assertIsNone(cloud_backup.from_env())

    def test_brevo_is_used_when_the_key_is_set(self) -> None:
        sent = []

        def fake_post(url, headers, json, timeout):
            sent.append((url, headers["api-key"], json))
            return httpx.Response(201 if len(sent) == 1 else 401, request=httpx.Request("POST", url))

        settings = {"BREVO_API_KEY": "anahtar", "SMTP_HOST": "", "MAIL_FROM": "Kokunu Bul <site@ornek.com>"}
        with patch.dict(os.environ, settings), patch.object(mailer.httpx, "post", fake_post):
            self.assertTrue(mailer.is_mail_configured())
            mailer.send_mail("a@ornek.com", "Konu", "Metin")
            self.assertEqual(sent[0][2]["sender"], {"name": "Kokunu Bul", "email": "site@ornek.com"})
            self.assertEqual(sent[0][2]["to"], [{"email": "a@ornek.com"}])
            with self.assertRaises(OSError):
                mailer.send_mail("a@ornek.com", "Konu", "Metin")

    async def test_install_page_is_public(self) -> None:
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            page = await client.get("/indir.html")
            self.assertEqual(page.status_code, 200)
            self.assertIn('rel="manifest"', page.text)
            self.assertIn('id="installBtn"', page.text)
            self.assertNotIn("style=", page.text)
            self.assertIn("/indir.html", (await client.get("/")).text)


if __name__ == "__main__":
    unittest.main()
