"""Çoklu seçim, ten rengi, nota ansiklopedisi ve dil dosyaları."""

import json
import re
import sys
import unittest
from pathlib import Path

import httpx

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app import app
from backend.build_i18n import LANGS, TARGET, build
from backend.database import init_db, list_perfumes
from backend.notes import load_notes, note_url
from backend.recommender import QuizAnswers, recommend_perfumes
from backend.seed_data import seed_perfumes

QUIZ = {"scent_family": "odunsu", "season": "kış", "occasion": "gece", "intensity": "yoğun",
        "skin_type": "karma", "budget": "orta", "gender": "erkek"}
CATALOG = json.loads((ROOT_DIR / "data" / "perfumes.json").read_text(encoding="utf-8"))


class QuizNotesLanguagesTests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        init_db()
        seed_perfumes()

    def client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")

    async def test_quiz_accepts_several_answers(self) -> None:
        several = {**QUIZ, "scent_family": ["odunsu", "vanilya"], "season": ["kış", "sonbahar"],
                   "occasion": ["gece", "ofis"], "budget": ["orta", "lüks"]}
        async with self.client() as client:
            res = await client.post("/api/recommend", json=several)
            self.assertEqual(res.status_code, 200)
            body = res.json()
            self.assertTrue({"odunsu", "vanilya"} & set(body["primary"]["floral_tags"]))
            self.assertIn(body["primary"]["price_tier"], ("orta", "lüks"))
            for bad in ({"scent_family": []}, {"scent_family": ["gül", "yasemin", "lavanta", "odunsu"]},
                        {"season": ["kış", "x"]}, {"skin_tone": "mavi"}):
                self.assertEqual((await client.post("/api/recommend", json={**QUIZ, **bad})).status_code, 422, bad)

    def test_single_answer_and_list_give_same_result(self) -> None:
        as_lists = {key: [value] if key in ("scent_family", "season", "occasion", "budget") else value
                    for key, value in QUIZ.items()}
        catalog = list_perfumes()
        self.assertEqual(recommend_perfumes(catalog, QuizAnswers(**QUIZ)),
                         recommend_perfumes(catalog, QuizAnswers(**as_lists)))
        self.assertEqual(QuizAnswers(**{**QUIZ, "season": ["kış", "her_mevsim"]}).season, ["her_mevsim"])

    def test_skin_tone_is_never_returned(self) -> None:
        result = recommend_perfumes(list_perfumes(), QuizAnswers(**QUIZ, skin_tone="buğday"))
        self.assertNotIn("skin_tone", result["criteria"])

    async def test_every_catalog_note_has_a_page(self) -> None:
        names = {part.strip() for item in CATALOG for key in ("top_notes", "heart_notes", "base_notes")
                 for part in item[key].split(",")}
        self.assertFalse([name for name in names if not note_url(name).startswith("/nota/")])
        async with self.client() as client:
            index = await client.get("/notalar")
            self.assertEqual(index.status_code, 200)
            sitemap = (await client.get("/sitemap.xml")).text
            for slug in load_notes():
                page = await client.get(f"/nota/{slug}")
                self.assertEqual(page.status_code, 200, slug)
                self.assertNotIn("{{", page.text)
                self.assertNotIn("style=", page.text)
                self.assertIn(f"/nota/{slug}", index.text)
                self.assertIn(f"/nota/{slug}<", sitemap)
            self.assertEqual((await client.get("/nota/yok")).status_code, 404)

    def test_language_files_are_current_and_complete(self) -> None:
        data = build()
        for lang in LANGS:
            saved = json.loads((TARGET / f"{lang}.json").read_text(encoding="utf-8"))
            self.assertEqual(saved, json.loads(json.dumps(data[lang])), f"{lang}: python backend/build_i18n.py çalıştır")
            texts = saved["texts"]
            for item in CATALOG:
                self.assertIn(item["description"], texts)
                for key in ("top_notes", "heart_notes", "base_notes"):
                    for note in item[key].split(","):
                        self.assertIn(note.strip(), texts)
        quiz = (ROOT_DIR / "frontend" / "js" / "quiz-data.js").read_text(encoding="utf-8")
        for text in re.findall(r'(?:title|hint|label|sub): "([^"]+)"', quiz):
            self.assertIn(text, data["en"]["texts"])


if __name__ == "__main__":
    unittest.main()
