"""Var olan bir hesabı yönetici yapar: python -m backend.make_admin eposta@ornek.com

E-postalar doğrulanmadığı için yöneticilik siteden değil, yalnızca sunucuya erişimi olan kişi tarafından verilir.
"""

from contextlib import closing
import sys

from dotenv import load_dotenv

from backend.database import BASE_DIR, get_connection, init_db


def find_email() -> str:
    """E-posta yazılmadıysa: tek hesap varsa onu seçer, yoksa sorar."""
    with closing(get_connection()) as conn:
        rows = conn.execute("SELECT email FROM users LIMIT 2;").fetchall()
    return rows[0]["email"] if len(rows) == 1 else input("Sitede kayit oldugun e-posta: ")


def make_admin(email: str) -> bool:
    with closing(get_connection()) as conn:
        cursor = conn.execute("UPDATE users SET is_admin = 1 WHERE email = ?;", (email.strip().lower(),))
        conn.commit()
    return cursor.rowcount > 0


if __name__ == "__main__":
    load_dotenv(BASE_DIR / ".env")
    init_db()
    if not make_admin(sys.argv[1] if len(sys.argv) > 1 else find_email()):
        sys.exit("Bu e-postayla bir hesap yok. Önce siteden kayıt ol.")
    print("Tamam. Hesabın artık yönetici. Hesap sayfanı yenile.")
