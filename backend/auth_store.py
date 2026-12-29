"""Üyelik verisi: şifre özetleme, oturumlar ve hesaba bağlı koku verisi. FastAPI'den bağımsızdır."""

from contextlib import closing
import hashlib
import hmac
import json
import re
import secrets
import sqlite3
import time
from typing import Any, Dict, Optional, Tuple

try:
    from backend.database import get_connection
except ImportError:
    from database import get_connection

SESSION_DAYS = 30
SESSION_SECONDS = SESSION_DAYS * 24 * 60 * 60

# scrypt: ~16 MB bellek kullanır, ücretsiz sunucularda da çalışır (OWASP: N=2^14, r=8, p=5)
_SCRYPT_N, _SCRYPT_R, _SCRYPT_P = 2**14, 8, 5
_EMAIL_RE = re.compile(r"^[^@\s]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$")


class EmailTakenError(Exception):
    """Aynı e-posta ile ikinci hesap açılmak istendiğinde yükseltilir."""


def normalize_email(value: str) -> str:
    """E-postayı küçük harfe çevirir; biçimi geçersizse ValueError verir."""
    email = value.strip().lower()
    if len(email) > 254 or not _EMAIL_RE.match(email):
        raise ValueError("Geçerli bir e-posta adresi yaz.")
    return email


def _scrypt(password: str, salt: bytes, n: int, r: int, p: int) -> bytes:
    return hashlib.scrypt(
        password.encode("utf-8"), salt=salt, n=n, r=r, p=p, dklen=32, maxmem=64 * 1024 * 1024
    )


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = _scrypt(password, salt, _SCRYPT_N, _SCRYPT_R, _SCRYPT_P)
    return f"scrypt${_SCRYPT_N}${_SCRYPT_R}${_SCRYPT_P}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, n, r, p, salt, digest = stored.split("$")
        if scheme != "scrypt":
            return False
        candidate = _scrypt(password, bytes.fromhex(salt), int(n), int(r), int(p))
        return hmac.compare_digest(candidate, bytes.fromhex(digest))
    except (ValueError, TypeError):
        return False


# E-posta kayıtlı değilken de aynı süre harcansın diye kullanılır
_DUMMY_HASH = hash_password(secrets.token_hex(16))


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _public_user(row: sqlite3.Row) -> Dict[str, Any]:
    return {"id": row["id"], "name": row["name"], "email": row["email"], "is_admin": bool(row["is_admin"]),
            "email_verified": bool(row["email_verified"])}


def create_user(name: str, email: str, password: str) -> Dict[str, Any]:
    password_hash = hash_password(password)
    with closing(get_connection()) as conn:
        try:
            cursor = conn.execute(
                "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?);",
                (name, email, password_hash),
            )
        except sqlite3.IntegrityError as exc:
            raise EmailTakenError from exc
        conn.commit()
        return {"id": cursor.lastrowid, "name": name, "email": email, "is_admin": False, "email_verified": False}


def authenticate(email: str, password: str) -> Optional[Dict[str, Any]]:
    with closing(get_connection()) as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ? LIMIT 1;", (email,)).fetchone()
    matches = verify_password(password, row["password_hash"] if row else _DUMMY_HASH)
    return _public_user(row) if row and matches else None


def create_session(user_id: int) -> str:
    """Yeni oturum açar. Veritabanında anahtarın kendisi değil yalnızca özeti durur."""
    token = secrets.token_urlsafe(32)
    now = int(time.time())
    with closing(get_connection()) as conn:
        conn.execute("DELETE FROM sessions WHERE expires_at <= ?;", (now,))
        conn.execute(
            "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?);",
            (_token_hash(token), user_id, now + SESSION_SECONDS),
        )
        conn.commit()
    return token


def get_session_user(token: Optional[str]) -> Optional[Dict[str, Any]]:
    if not token or len(token) > 128:
        return None
    with closing(get_connection()) as conn:
        row = conn.execute(
            """
            SELECT u.id, u.name, u.email, u.is_admin, u.email_verified
            FROM sessions s JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = ? AND s.expires_at > ?
            LIMIT 1;
            """,
            (_token_hash(token), int(time.time())),
        ).fetchone()
    return _public_user(row) if row else None


def delete_session(token: Optional[str]) -> None:
    if not token:
        return
    with closing(get_connection()) as conn:
        conn.execute("DELETE FROM sessions WHERE token_hash = ?;", (_token_hash(token),))
        conn.commit()


def change_password(user_id: int, new_password: str) -> None:
    """Şifreyi değiştirir ve bütün cihazlardaki oturumları kapatır."""
    password_hash = hash_password(new_password)
    with closing(get_connection()) as conn:
        conn.execute("UPDATE users SET password_hash = ? WHERE id = ?;", (password_hash, user_id))
        conn.execute("DELETE FROM sessions WHERE user_id = ?;", (user_id,))
        conn.commit()


def delete_user(user_id: int) -> None:
    """Hesabı siler; oturumlar ve koku verisi yabancı anahtarla birlikte silinir."""
    with closing(get_connection()) as conn:
        conn.execute("DELETE FROM users WHERE id = ?;", (user_id,))
        conn.commit()


def load_user_data(user_id: int) -> Tuple[Dict[str, Any], bool]:
    """Hesaba kayıtlı koku verisini ve daha önce kayıt yapılıp yapılmadığını döndürür."""
    with closing(get_connection()) as conn:
        row = conn.execute("SELECT payload FROM user_data WHERE user_id = ?;", (user_id,)).fetchone()
    return (json.loads(row["payload"]), True) if row else ({}, False)


def save_user_data(user_id: int, payload: Dict[str, Any]) -> None:
    with closing(get_connection()) as conn:
        conn.execute(
            """
            INSERT INTO user_data (user_id, payload) VALUES (?, ?)
            ON CONFLICT(user_id) DO UPDATE
            SET payload = excluded.payload, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now');
            """,
            (user_id, json.dumps(payload, ensure_ascii=False)),
        )
        conn.commit()
