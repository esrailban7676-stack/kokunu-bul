"""Canlı yayında yönetici hesabını hazırlar. Bilgiler yalnızca ortam değişkenlerinden okunur."""

from contextlib import closing
import logging
import os

try:
    from backend import auth_store as store
    from backend.database import get_connection
    from backend.password_rules import password_problem
except ImportError:
    import auth_store as store
    from database import get_connection
    from password_rules import password_problem

logger = logging.getLogger("uvicorn.error")
ADMIN_NAME = "Yönetici"


def ensure_admin() -> bool:
    """ADMIN_EMAIL ve ADMIN_PASSWORD verildiyse hesabı açar; hesap varsa yalnızca şifre tutuyorsa yetki verir."""
    raw_email, password = os.getenv("ADMIN_EMAIL", "").strip(), os.getenv("ADMIN_PASSWORD", "")
    if not raw_email or not password:
        return False
    try:
        email = store.normalize_email(raw_email)
    except ValueError:
        logger.error("ADMIN_EMAIL geçerli bir e-posta değil; yönetici hesabı açılmadı.")
        return False
    if password_problem(password, email, email.split("@")[0]):
        logger.error("ADMIN_PASSWORD çok kısa veya kolay tahmin ediliyor; yönetici hesabı açılmadı.")
        return False
    try:
        store.create_user(ADMIN_NAME, email, password)
    except store.EmailTakenError:
        if store.authenticate(email, password) is None:
            logger.error("ADMIN_EMAIL ile başka şifreli bir hesap var; yönetici yetkisi verilmedi.")
            return False
    with closing(get_connection()) as conn:
        conn.execute("UPDATE users SET is_admin = 1, email_verified = 1 WHERE email = ?;", (email,))
        conn.commit()
    return True
