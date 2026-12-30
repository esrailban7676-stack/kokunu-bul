"""Ücretsiz sunucuda kayıtların kaybolmaması için veritabanını Upstash Redis'e yedekler.

UPSTASH_REDIS_REST_URL ve UPSTASH_REDIS_REST_TOKEN boşsa hiçbir şey yapmaz. Doluysa:
- site açılırken son yedek geri yüklenir,
- veritabanı değişince birkaç saniye içinde yeni yedek alınır, site kapanırken son kez kaydedilir,
- yönetici panelinden yüklenen fotoğraflar da saklanır,
- her günün bir kopyası yedi gün tutulur.
Yedek okunamazsa üzerine yazılmaz; boş bir veritabanı eski kayıtları silemez.
"""

import base64
from contextlib import closing
from datetime import datetime, timezone
import hashlib
import logging
import os
from pathlib import Path
import re
import secrets
import sqlite3
import tempfile
import threading
import time
from typing import Any, List, Optional
import zlib

import httpx

try:
    from backend.admin_photos import PHOTO_DIR, PHOTO_PREFIX
    from backend.database import resolve_db_path
except ImportError:
    from admin_photos import PHOTO_DIR, PHOTO_PREFIX
    from database import resolve_db_path

logger = logging.getLogger("uvicorn.error")
KEY = "kokunu-bul"
CHECK_SECONDS = 2
MIN_INTERVAL_SECONDS = 20
KEEP_DAYS = 7
TRIES = 3
UPLOADED_PHOTO = re.compile(r"[a-z0-9-]+-\d{10}\.webp")


class BackupError(Exception):
    """Yedek hizmetine ulaşılamadı veya yanıtı geçersiz."""


class CloudBackup:
    def __init__(self, url: str, token: str) -> None:
        self._url, self._token = url.rstrip("/"), token
        self._owner = secrets.token_hex(8)
        self._lock = threading.Lock()
        self._stop = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self._saved_hash = ""
        self._saved_at = 0.0
        self._photos: set = set()
        self.ready = False

    def _command(self, *parts: Any) -> Any:
        try:
            response = httpx.post(self._url, json=list(parts), headers={"Authorization": f"Bearer {self._token}"}, timeout=20)
            response.raise_for_status()
            return response.json()["result"]
        except (httpx.HTTPError, httpx.InvalidURL, ValueError, KeyError, TypeError) as exc:
            raise BackupError(exc.__class__.__name__) from exc

    def _retry(self, *parts: Any) -> Any:
        for attempt in range(TRIES):
            try:
                return self._command(*parts)
            except BackupError:
                if attempt == TRIES - 1:
                    raise
                time.sleep(1 + attempt)

    def restore(self) -> bool:
        """Son yedeği veritabanının yerine koyar. Yalnızca sonuç kesinse yedek almaya izin verir."""
        try:
            stored = self._retry("GET", f"{KEY}:db")
            if stored:
                self._replace_database(zlib.decompress(base64.b64decode(stored)))
                self._restore_photos()
            self._retry("SET", f"{KEY}:owner", self._owner)
        except (BackupError, ValueError, zlib.error, sqlite3.Error, OSError) as exc:
            logger.error("Yedek geri yüklenemedi (%s). Eski yedek korunuyor, bu oturumda yedek alınmayacak.", exc.__class__.__name__)
            return False
        self.ready = True
        logger.info("Kalıcı kayıt açık: %s", "yedek geri yüklendi" if stored else "henüz yedek yok")
        return bool(stored)

    @staticmethod
    def _replace_database(data: bytes) -> None:
        target = resolve_db_path()
        incoming = target.with_suffix(".gelen")
        incoming.write_bytes(data)
        try:
            with closing(sqlite3.connect(incoming)) as conn:
                if conn.execute("PRAGMA integrity_check;").fetchone()[0] != "ok":
                    raise sqlite3.DatabaseError("bozuk yedek")
                conn.execute("SELECT 1 FROM users LIMIT 1;")
            for suffix in ("-journal", "-wal", "-shm"):
                Path(f"{target}{suffix}").unlink(missing_ok=True)
            os.replace(incoming, target)
        finally:
            incoming.unlink(missing_ok=True)

    @staticmethod
    def _uploaded_photos() -> List[str]:
        with closing(sqlite3.connect(resolve_db_path())) as conn:
            rows = conn.execute("SELECT image_url FROM perfumes WHERE locked = 1 AND image_url LIKE ?;", (f"{PHOTO_PREFIX}%",))
            names = [row[0][len(PHOTO_PREFIX):] for row in rows]
        return [name for name in names if UPLOADED_PHOTO.fullmatch(name)]

    def _restore_photos(self) -> None:
        for name in self._uploaded_photos():
            path = PHOTO_DIR / name
            if not path.is_file():
                stored = self._retry("GET", f"{KEY}:foto:{name}")
                if not stored:
                    continue
                PHOTO_DIR.mkdir(parents=True, exist_ok=True)
                path.write_bytes(base64.b64decode(stored))
            self._photos.add(name)

    def _save_photos(self) -> None:
        for name in self._uploaded_photos():
            path = PHOTO_DIR / name
            if name not in self._photos and path.is_file():
                self._command("SET", f"{KEY}:foto:{name}", base64.b64encode(path.read_bytes()).decode())
                self._photos.add(name)

    @staticmethod
    def _snapshot() -> bytes:
        """Yazma sürerken bile tutarlı bir kopya alır."""
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
            copy = Path(folder) / "kopya.db"
            with closing(sqlite3.connect(resolve_db_path())) as source, closing(sqlite3.connect(copy)) as target:
                source.backup(target)
            return copy.read_bytes()

    def save(self) -> bool:
        """Değişiklik varsa yedek alır."""
        if not self.ready:
            return False
        with self._lock:
            data = self._snapshot()
            digest = hashlib.sha256(data).hexdigest()
            if digest == self._saved_hash:
                return False
            if self._command("GET", f"{KEY}:owner") != self._owner:
                # Yeni sürüm yayına alındı; eski sunucu yenisinin kayıtlarını ezmesin
                self.ready = False
                return False
            self._save_photos()
            packed = base64.b64encode(zlib.compress(data, 9)).decode()
            self._command("SET", f"{KEY}:db", packed)
            day = datetime.now(timezone.utc).date().isoformat()
            self._command("SET", f"{KEY}:gun:{day}", packed, "EX", KEEP_DAYS * 86400)
            self._saved_hash, self._saved_at = digest, time.monotonic()
        return True

    def _watch(self) -> None:
        seen = None
        while not self._stop.wait(CHECK_SECONDS):
            if time.monotonic() - self._saved_at < MIN_INTERVAL_SECONDS and self._saved_hash:
                continue
            try:
                stat = resolve_db_path().stat()
                mark = (stat.st_mtime_ns, stat.st_size)
                if mark != seen:
                    self.save()
                    seen = mark
            except (BackupError, sqlite3.Error, OSError) as exc:
                logger.error("Yedek alınamadı, yeniden denenecek: %s", exc.__class__.__name__)
                self._stop.wait(MIN_INTERVAL_SECONDS)

    def start(self) -> None:
        if self.ready:
            self._thread = threading.Thread(target=self._watch, name="yedek", daemon=True)
            self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        if self._thread:
            self._thread.join(timeout=5)
        try:
            self.save()
        except (BackupError, sqlite3.Error, OSError) as exc:
            logger.error("Kapanış yedeği alınamadı: %s", exc.__class__.__name__)


def from_env() -> Optional[CloudBackup]:
    url, token = os.getenv("UPSTASH_REDIS_REST_URL", "").strip(), os.getenv("UPSTASH_REDIS_REST_TOKEN", "").strip()
    if not (url and token):
        return None
    if not url.startswith("https://"):
        logger.error("UPSTASH_REDIS_REST_URL https:// ile başlamalı; kalıcı kayıt kapalı.")
        return None
    return CloudBackup(url, token)
