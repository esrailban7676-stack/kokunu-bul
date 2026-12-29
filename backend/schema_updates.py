"""Mevcut veritabanına veri silmeden eklenen sütun ve tablolar. init_db() tarafından çalıştırılır."""

import html
import sqlite3

NEW_COLUMNS = {
    "users": {"is_admin": "INTEGER NOT NULL DEFAULT 0", "email_verified": "INTEGER NOT NULL DEFAULT 0"},
    "reviews": {
        "user_id": "INTEGER REFERENCES users(id) ON DELETE CASCADE",
        "hidden": "INTEGER NOT NULL DEFAULT 0",
    },
    # Yönetici düzenlediyse başlangıç verisi parfümün üzerine yazmasın
    "perfumes": {"seed_key": "TEXT", "locked": "INTEGER NOT NULL DEFAULT 0"},
}

NEW_TABLES = (
    "CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id);",
    """
    CREATE TABLE IF NOT EXISTS diary (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        perfume_id INTEGER NOT NULL,
        day TEXT NOT NULL,
        hours INTEGER CHECK (hours BETWEEN 0 AND 24),
        note TEXT NOT NULL DEFAULT '',
        UNIQUE (user_id, day, perfume_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (perfume_id) REFERENCES perfumes(id) ON DELETE CASCADE
    );
    """,
    """
    CREATE TABLE IF NOT EXISTS password_resets (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    """,
    """
    CREATE TABLE IF NOT EXISTS email_verifications (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    """,
    # Kullanım sayaçları kişiye bağlı değildir: yalnızca gün, olay adı ve adet
    """
    CREATE TABLE IF NOT EXISTS daily_counts (
        day TEXT NOT NULL,
        event TEXT NOT NULL,
        total INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (day, event)
    );
    """,
    """
    CREATE TABLE IF NOT EXISTS error_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        source TEXT NOT NULL,
        page TEXT NOT NULL,
        message TEXT NOT NULL,
        times INTEGER NOT NULL DEFAULT 1,
        last_seen TEXT NOT NULL,
        UNIQUE (source, page, message)
    );
    """,
    """
    CREATE TABLE IF NOT EXISTS contact_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
    );
    """,
)


def apply_schema_updates(conn: sqlite3.Connection) -> None:
    for table, columns in NEW_COLUMNS.items():
        existing = {row["name"] for row in conn.execute(f"PRAGMA table_info({table});")}
        for name, definition in columns.items():
            if name not in existing:
                conn.execute(f"ALTER TABLE {table} ADD COLUMN {name} {definition};")
    for statement in NEW_TABLES:
        conn.execute(statement)
    _unescape_old_reviews(conn)


def _unescape_old_reviews(conn: sqlite3.Connection) -> None:
    """Eski sürüm yorumları "&amp;" biçiminde saklıyordu. Bir kez düzeltir, sürüm numarasını yazar."""
    if conn.execute("PRAGMA user_version;").fetchone()[0] >= 1:
        return
    for row in conn.execute("SELECT id, author_name, comment FROM reviews;").fetchall():
        fixed = (html.unescape(row["author_name"]), html.unescape(row["comment"]))
        if fixed != (row["author_name"], row["comment"]):
            conn.execute("UPDATE reviews SET author_name = ?, comment = ? WHERE id = ?;", (*fixed, row["id"]))
    conn.execute("PRAGMA user_version = 1;")
