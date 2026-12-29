from contextlib import closing
import json
from pathlib import Path
from typing import Any, Dict, List

try:
    from backend.database import get_connection, init_db, invalidate_perfume_cache
except ImportError:
    from database import get_connection, init_db, invalidate_perfume_cache

DATA_FILE = Path(__file__).resolve().parent.parent / "data" / "perfumes.json"
REAL_PHOTO_DIR = Path(__file__).resolve().parent.parent / "frontend" / "assets" / "perfumes" / "gercek"


# Sütun adları sabittir, kullanıcı girdisi değildir
COLUMNS = (
    "name", "brand", "gender_style", "top_notes", "heart_notes", "base_notes", "floral_tags", "seasons",
    "occasions", "skin_types", "price_tier", "longevity_score", "sillage_score", "top_pct", "heart_pct",
    "base_pct", "concentration", "description", "image_url", "known_as",
)
DEFAULTS = {"top_pct": 25, "heart_pct": 40, "base_pct": 35, "concentration": "EDP", "known_as": ""}


def load_seed_perfumes() -> List[Dict[str, Any]]:
    """Load initial perfume catalog from data/perfumes.json."""
    with DATA_FILE.open("r", encoding="utf-8") as file:
        items = json.load(file)
    for item in items:
        # Gerçek şişe fotoğrafı eklendiyse temsilî görselin yerine geçer
        filename = item["image_url"].rsplit("/", 1)[-1]
        if (REAL_PHOTO_DIR / filename).is_file():
            item["image_url"] = f"/assets/perfumes/gercek/{filename}"
    return items


def _find_existing(conn, item: Dict[str, Any]):
    """Aynı parfümü, yoksa yerini aldığı eski kurgusal kaydı bulur. Kimlik korunur; favoriler ve günlük bozulmaz."""
    for key in (f"{item['name']}|{item['brand']}", item.get("replaces")):
        if not key:
            continue
        name, brand = key.split("|", 1)
        row = conn.execute(
            f"SELECT {', '.join(COLUMNS)}, id, locked FROM perfumes "
            "WHERE (name = ? AND brand = ?) OR seed_key = ? LIMIT 1;",
            (name, brand, key),
        ).fetchone()
        if row is not None:
            return row
    return None


def _merge_legacy(conn, legacy_key: str, target_id: int) -> bool:
    """Gerçeği zaten listede olan kurgusal parfümü siler, kullanıcı kayıtlarını gerçeğine taşır."""
    name, brand = legacy_key.split("|", 1)
    row = conn.execute(
        "SELECT id, locked FROM perfumes WHERE name = ? AND brand = ?;", (name, brand)
    ).fetchone()
    if row is None or row["locked"] or row["id"] == target_id:
        return False
    old_id = row["id"]
    conn.execute("UPDATE reviews SET perfume_id = ? WHERE perfume_id = ?;", (target_id, old_id))
    conn.execute("UPDATE OR IGNORE diary SET perfume_id = ? WHERE perfume_id = ?;", (target_id, old_id))
    for data in conn.execute("SELECT user_id, payload FROM user_data;").fetchall():
        payload = json.loads(data["payload"])
        changed = False
        for key in ("loved_perfume_ids", "liked_perfume_ids", "disliked_perfume_ids"):
            ids = payload.get(key, [])
            if old_id in ids:
                payload[key] = list(dict.fromkeys(target_id if value == old_id else value for value in ids))
                changed = True
        favorites = payload.get("favorites", [])
        if any(fav["id"] == old_id for fav in favorites):
            moved = [{**fav, "id": target_id if fav["id"] == old_id else fav["id"]} for fav in favorites]
            payload["favorites"] = list({fav["id"]: fav for fav in moved}.values())
            changed = True
        if changed:
            conn.execute(
                "UPDATE user_data SET payload = ? WHERE user_id = ?;",
                (json.dumps(payload, ensure_ascii=False), data["user_id"]),
            )
    conn.execute("DELETE FROM perfumes WHERE id = ?;", (old_id,))
    return True


def seed_perfumes() -> int:
    """Katalogu veritabanıyla eşitler. Yöneticinin düzenlediği (locked) kayıtlara dokunmaz."""
    inserted = 0
    changed = False
    with closing(get_connection()) as conn:
        for item in load_seed_perfumes():
            values = [item.get(column, DEFAULTS.get(column)) for column in COLUMNS]
            existing = _find_existing(conn, item)
            if existing is None:
                marks = ", ".join("?" for _ in COLUMNS)
                cursor = conn.execute(f"INSERT INTO perfumes ({', '.join(COLUMNS)}) VALUES ({marks});", values)
                perfume_id = cursor.lastrowid
                inserted += 1
            else:
                perfume_id = existing["id"]
                if not existing["locked"] and [existing[column] for column in COLUMNS] != values:
                    assignments = ", ".join(f"{column} = ?" for column in COLUMNS)
                    conn.execute(f"UPDATE perfumes SET {assignments} WHERE id = ?;", [*values, perfume_id])
                    changed = True
            for legacy_key in item.get("replaces_also", []):
                changed = _merge_legacy(conn, legacy_key, perfume_id) or changed
        conn.commit()

    if inserted or changed:
        invalidate_perfume_cache()
    return inserted


if __name__ == "__main__":
    init_db()
    added = seed_perfumes()
    print(f"Veritabanı hazır. Eklenen yeni parfüm sayısı: {added}")
