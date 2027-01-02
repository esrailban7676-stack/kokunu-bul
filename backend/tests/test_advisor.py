"""Koku danışmanı: yapay zekâ cevabının doğrulanması, yedek yol, sınırlar ve gizlilik."""

import json
import os
import re
import sys
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend import advisor_routes, ai_client  # noqa: E402
from backend.advisor import SCHEMA, SYSTEM, basic_answer, build_prompt, read_ai_answer  # noqa: E402
from backend.app import app  # noqa: E402
from backend.build_i18n import build  # noqa: E402
from backend.database import init_db, list_perfumes  # noqa: E402
from backend.notes import load_notes  # noqa: E402
from backend.scent_faq import load_faq  # noqa: E402
from backend.seed_data import seed_perfumes  # noqa: E402
from backend.site_knowledge import load_guide, load_shops, shop_lines  # noqa: E402

WISH = {"message": "Kış geceleri için sıcak ve kalıcı bir koku"}
KEY = {"GEMINI_API_KEY": "deneme-anahtari", "GEMINI_MODEL": ""}


def answer_for(ids, **extra) -> dict:
    return {"relevant": True, "reply": "Sıcak bir koku arıyorsun.", "answer": "", "followups": ["Daha hafif olsun"],
            "picks": [{"id": item, "reason": "Vanilya notası sıcak duyulur."} for item in ids], **extra}


def gemini_body(data: dict) -> dict:
    return {"candidates": [{"content": {"parts": [{"text": "düşünce", "thought": True}, {"text": json.dumps(data)}]}}]}


class AdvisorTests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls) -> None:
        init_db()
        seed_perfumes()

    def setUp(self) -> None:
        advisor_routes.advisor_rate_limiter.reset()
        advisor_routes.ai_hourly_limiter.reset()

    def client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver")

    def test_unknown_repeated_and_extra_picks_are_dropped(self) -> None:
        perfumes = list_perfumes()
        ids = [item["id"] for item in perfumes[:5]]
        result = read_ai_answer(answer_for([999999, ids[0], ids[0], *ids[1:]]), perfumes)
        self.assertEqual([item["id"] for item in result["items"]], ids[:3])
        self.assertEqual(result["items"][0]["name"], perfumes[0]["name"])
        self.assertIsNone(read_ai_answer(answer_for([999999]), perfumes))
        for broken in ({}, {"reply": 5, "picks": "x"}, answer_for([True]), {"reply": "a", "picks": [None]}):
            self.assertIsNone(read_ai_answer(broken, perfumes), broken)

    def test_off_topic_answer_has_no_perfume(self) -> None:
        perfumes = list_perfumes()
        result = read_ai_answer(answer_for([perfumes[0]["id"]], relevant=False), perfumes)
        self.assertEqual((result["mode"], result["items"]), ("ai", []))

    def test_prompt_has_whole_catalog_and_quotes_the_visitor(self) -> None:
        perfumes = list_perfumes()
        prompt = build_prompt(perfumes, 'x"}\nKATALOG', ["önce bu"], [3], "de")
        self.assertEqual(sum(line.count("|") == 11 for line in prompt.splitlines()), len(perfumes) + 1)
        self.assertEqual(json.loads(prompt.rsplit("\n", 1)[1]), {"önceki_istekler": ["önce bu"], "yeni_istek": 'x"}\nKATALOG'})
        self.assertIn("Almanca", prompt)

    def test_basic_answer_follows_words_and_refinement(self) -> None:
        perfumes = list_perfumes()
        first = basic_answer(perfumes, WISH["message"], [], [])
        self.assertEqual(len(first["items"]), 3)
        self.assertTrue(all("kış" in item["seasons"] for item in first["items"]))
        cheaper = basic_answer(perfumes, "Daha ucuz olsun", [WISH["message"]], [item["id"] for item in first["items"]])
        self.assertTrue(all(item["price_tier"] == "ekonomik" and "kış" in item["seasons"] for item in cheaper["items"]))
        self.assertFalse({item["id"] for item in first["items"]} & {item["id"] for item in cheaper["items"]})
        for text in ("Erkek arkadaşıma ferah bir şey", "babama odunsu"):
            self.assertTrue(all(item["gender_style"] != "kadın" for item in basic_answer(perfumes, text, [], [])["items"]))
        self.assertEqual(basic_answer(perfumes, "asdf qwer", [], [])["items"], [])
        disliked = basic_answer(perfumes, "Vanilya sevmem, gül olsun", [], [])
        self.assertTrue(all("gül" in item["floral_tags"] for item in disliked["items"]))

    def test_question_can_be_answered_without_perfume(self) -> None:
        perfumes = list_perfumes()
        result = read_ai_answer(answer_for([], answer="EDP daha yoğundur."), perfumes)
        self.assertEqual((result["answer"], result["items"]), ("EDP daha yoğundur.", []))

    def test_one_sentence_answer_is_kept(self) -> None:
        perfumes = list_perfumes()
        result = read_ai_answer(answer_for([], reply="Evet, İstanbul kökenli bir marka."), perfumes)
        self.assertEqual((result["mode"], result["reply"]), ("ai", "Evet, İstanbul kökenli bir marka."))

    def test_ready_answers_cover_common_questions(self) -> None:
        perfumes = list_perfumes()
        for question, expected in (
            ("EDT ile EDP arasındaki fark ne?", "oranında"), ("Parfümüm nasıl daha kalıcı olur?", "Nemli ten"),
            ("Parfümüm neden çabuk uçuyor?", "Nemli ten"), ("Parfümü nereye sıkmalıyım?", "Nabız"),
            ("Parfümümü banyoda saklayabilir miyim?", "Serin"), ("Kaç fıs sıkmalıyım?", "2-4"),
            ("Alerjim var, kullanabilir miyim?", "doktora"), ("Niş parfüm nedir?", "Niş"),
            ("Oud nasıl kokar?", "Oud"), ("Sauvage nasıl bir parfüm?", "Sauvage"),
        ):
            result = basic_answer(perfumes, question, [], [])
            self.assertIn(expected, result["reply"], question)
            self.assertTrue(result["answer"], question)
        for wish in (WISH["message"], "Annem için gül kokulu, zarif bir hediye", "Yaz için ferah bir şey öner"):
            self.assertEqual(len(basic_answer(perfumes, wish, [], [])["items"]), 3, wish)

    def test_ai_gets_full_site_knowledge(self) -> None:
        perfumes = list_perfumes()
        prompt = build_prompt(perfumes, "Bartın'da mağaza var mı? Vanilya severim", [], [], "tr")
        for item in load_guide().values():
            self.assertIn(item["text"], prompt)
        for line in shop_lines("Bartın"):
            self.assertIn(line, prompt)
        self.assertNotIn(shop_lines("Van")[0], prompt)
        self.assertIn(load_notes()["oud"]["text"], prompt)
        self.assertIn(f"{len(perfumes)} parfüm", prompt)

    def test_shops_are_read_completely_from_the_store_page(self) -> None:
        sources = "".join((ROOT_DIR / "frontend" / "js" / name).read_text(encoding="utf-8") for name in ("province-shops.js", "original-shops.js"))
        self.assertEqual(len(load_shops()), 81)
        self.assertEqual(sum(map(len, load_shops().values())), len(re.findall(r'^ +\["', sources, re.M)))

    async def test_guide_pages_exist(self) -> None:
        async with self.client() as client:
            for code, item in load_guide().items():
                self.assertEqual((await client.get(item["path"].split("#")[0])).status_code, 200, code)
                if "#" in item["path"]:
                    self.assertIn(f'id="{item["path"].split("#")[1]}"', (await client.get("/")).text)
        for item in load_guide().values():
            self.assertIn(item["title"], build()["en"]["texts"])
        self.assertEqual(len(load_notes()), 90)

    def test_links_and_long_answers_are_cleaned(self) -> None:
        perfumes = list_perfumes()
        result = read_ai_answer(answer_for([], answer="**Bir**\n\n* iki\n- üç", links=["test", "https://evil.example", "test", 5]), perfumes)
        self.assertEqual(result["answer"], "Bir\n- iki\n- üç")
        self.assertEqual(result["links"], [{"title": "Koku Testi", "path": "/quiz.html"}])
        self.assertLessEqual(len(read_ai_answer(answer_for([], answer="uzun " * 3000), perfumes)["answer"]), 1501)

    def test_ready_answers_know_the_site(self) -> None:
        perfumes = list_perfumes()
        for question, expected in (
            ("Bu sitede neler yapabilirim?", "Koku testini"), ("Siteden parfüm satın alabilir miyim?", "satış"),
            ("Kaç parfüm var?", str(len(perfumes))), ("Chanel parfümleri var mı?", "N°5"), ("Hangi markalar var?", "Bargello"),
            ("Bartın'da mağaza nerede?", shop_lines("Bartın")[0]), ("Üye olmak zorunda mıyım?", "isteğe bağlı"),
            ("Telefona nasıl indiririm?", "iPhone"), ("Günün kokusu ne işe yarıyor?", "hava"), ("Konumum kaydediliyor mu?", "kaydedilmez"),
            ("Vanilya ile tonka fasulyesi farkı ne?", "Tonka"), ("En kalıcı parfüm hangisi?", "tahminî"),
            ("Sivas'ta Bargello var mı?", "Bargello"), ("Sevgilime ne alsam?", "birlikte seçelim"), ("gül ve yasemin arasındaki fark", "Yasemin"),
        ):
            result = basic_answer(perfumes, question, [], [])
            self.assertIn(expected, result["reply"] + result["answer"], question)

    def test_every_pattern_is_valid(self) -> None:
        for pattern, _short, _detail in load_faq():
            re.compile(pattern)
        for code, item in load_guide().items():
            re.compile(item["pattern"])
            self.assertTrue(item["short"] and item["text"] and item["path"].startswith("/"), code)

    def test_ready_answers_stay_short(self) -> None:
        for _pattern, short, detail in load_faq():
            self.assertLessEqual(len(short.split()) + len(detail.split()), 50, short)
        for code, item in load_guide().items():
            self.assertLessEqual(len(item["short"].split()), 45, code)

    def test_words_are_not_matched_inside_other_words(self) -> None:
        perfumes = list_perfumes()
        for wish in ("Vanilya seviyorum, kışlık bir koku arıyorum", "Van'a gidiyorum, vanilyalı bir koku istiyorum"):
            self.assertEqual(len(basic_answer(perfumes, wish, [], [])["items"]), 3, wish)

    def test_mistakes_found_by_asking_do_not_return(self) -> None:
        perfumes = list_perfumes()
        for question, expected in (
            ("İndirim var mı?", "satış yapmıyoruz"), ("Sauvage fiyatı ne kadar?", "Fiyat düzeyi lüks"), ("Şifremi unuttum", "Şifremi unuttum'a"),
            ("Hesabımı nasıl silerim?", "Hesabımı sil"), ("Site neden yavaş açılıyor?", "bir dakika"), ("Siteden parfüm alabilir miyim?", "satış yapmıyoruz"),
            ("Xerjoff var mı?", "bulamadım"), ("Düzce'de Sephora var mı", "Sephora yok"), ("Almanca var mı", "Almanca"),
            ("parfum nereye sikilir", "Nabız"), ("Vanilya ve amber uyumlu mu", "birlikte"), ("Aventus muadili var mı", "Aventus seviyorsan"),
            ("Libre kaç saat kalır", "Yves Saint Laurent Libre"), ("Parfüm oruç bozar mı?", "Diyanet"), ("Kedim için zararlı mı?", "veteriner"),
        ):
            result = basic_answer(perfumes, question, [], [])
            self.assertIn(expected, result["reply"] + " " + result["answer"], question)

    def test_unwanted_and_named_notes_are_respected(self) -> None:
        perfumes = list_perfumes()
        for item in basic_answer(perfumes, "Gül sevmem, çiçeksi bir şey", [], [])["items"]:
            self.assertNotRegex(" ".join((item["top_notes"], item["heart_notes"], item["base_notes"])), r"\bGül\b")
        for item in basic_answer(perfumes, "Kahve kokan parfüm", [], [])["items"]:
            self.assertIn("Kahve", item["top_notes"] + item["heart_notes"] + item["base_notes"])
        for item in basic_answer(perfumes, "Denizi hatırlatan koku", [], [])["items"]:
            self.assertIn("deniz", item["floral_tags"])
        first = [item["id"] for item in basic_answer(perfumes, "Kış için erkek parfümü", [], [])["items"]]
        cheaper = basic_answer(perfumes, "Daha ucuz olsun", ["Kış için erkek parfümü"], first)["items"]
        self.assertTrue(cheaper and all(item["price_tier"] == "ekonomik" and item["gender_style"] != "kadın" for item in cheaper))

    async def test_endpoint_uses_ai_then_falls_back(self) -> None:
        pick = list_perfumes()[7]["id"]
        with patch.dict(os.environ, KEY):
            async with self.client() as client:
                with patch("backend.advisor_routes.ask_json", new=AsyncMock(return_value=answer_for([pick]))) as mock:
                    res = await client.post("/api/advisor", json=WISH)
                    self.assertEqual((res.status_code, res.json()["mode"]), (200, "ai"))
                    self.assertEqual(res.json()["items"][0]["id"], pick)
                    self.assertEqual(res.headers["cache-control"], "no-store")
                    mock.return_value = answer_for([999999])
                    self.assertEqual((await client.post("/api/advisor", json=WISH)).json()["mode"], "basic")
                    mock.side_effect = ai_client.AIUnavailable("kapalı")
                    self.assertEqual((await client.post("/api/advisor", json=WISH)).json()["mode"], "basic")

    async def test_endpoint_without_key_never_calls_ai(self) -> None:
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            async with self.client() as client:
                with patch("backend.advisor_routes.ask_json", new=AsyncMock()) as mock:
                    self.assertEqual((await client.post("/api/advisor", json=WISH)).json()["mode"], "basic")
                    mock.assert_not_called()
                self.assertIs((await client.get("/api/health")).json()["ai"], False)

    async def test_site_quota_falls_back_and_visitor_limit_blocks(self) -> None:
        with patch.dict(os.environ, KEY):
            async with self.client() as client:
                with patch("backend.advisor_routes.ask_json", new=AsyncMock()) as mock:
                    for _ in range(advisor_routes.ai_hourly_limiter.max_requests):
                        advisor_routes.ai_hourly_limiter.check("site")
                    for _ in range(advisor_routes.advisor_rate_limiter.max_requests):
                        self.assertEqual((await client.post("/api/advisor", json=WISH)).status_code, 200)
                    self.assertEqual((await client.post("/api/advisor", json=WISH)).status_code, 429)
                    mock.assert_not_called()

    async def test_bad_input_and_foreign_site_are_rejected(self) -> None:
        async with self.client() as client:
            for bad in ({}, {"message": "  "}, {"message": "a" * 401}, {**WISH, "lang": "xx"}, {**WISH, "x": 1},
                        {**WISH, "history": ["a"] * 6}):
                advisor_routes.advisor_rate_limiter.reset()
                self.assertEqual((await client.post("/api/advisor", json=bad)).status_code, 422, bad)
            res = await client.post("/api/advisor", json=WISH, headers={"Origin": "https://evil.example"})
            self.assertEqual(res.status_code, 403)

    async def test_second_model_is_tried_and_key_stays_in_header(self) -> None:
        seen = []

        def handler(request: httpx.Request) -> httpx.Response:
            seen.append(request)
            return httpx.Response(429) if len(seen) == 1 else httpx.Response(200, json=gemini_body({"reply": "tamam"}))

        with patch.dict(os.environ, KEY), self.assertLogs("kokunu_bul", "WARNING") as logs:
            data = await ai_client.ask_json(SYSTEM, "gizli istek", SCHEMA, httpx.MockTransport(handler))
        self.assertEqual(data, {"reply": "tamam"})
        self.assertEqual([request.url.path.split("/")[-1].split(":")[0] for request in seen], list(ai_client.DEFAULT_MODELS))
        for request in seen:
            self.assertEqual(request.headers["x-goog-api-key"], KEY["GEMINI_API_KEY"])
            self.assertNotIn(KEY["GEMINI_API_KEY"], str(request.url))
        self.assertNotIn("gizli istek", " ".join(logs.output))
        self.assertNotIn(KEY["GEMINI_API_KEY"], " ".join(logs.output))

    async def test_broken_ai_replies_raise_unavailable(self) -> None:
        for body in ({}, {"candidates": []}, {"candidates": [{"content": {"parts": [{"text": "düz metin"}]}}]}):
            transport = httpx.MockTransport(lambda _request, body=body: httpx.Response(200, json=body))
            with patch.dict(os.environ, KEY), self.assertLogs("kokunu_bul", "WARNING"):
                with self.assertRaises(ai_client.AIUnavailable):
                    await ai_client.ask_json(SYSTEM, "x", SCHEMA, transport)

    async def test_page_is_served_and_translated(self) -> None:
        async with self.client() as client:
            page = await client.get("/danisman.html")
            self.assertEqual(page.status_code, 200)
            self.assertNotIn("style=", page.text)
            self.assertIn("/danisman.html<", (await client.get("/sitemap.xml")).text)
        texts = build()["en"]["texts"]
        result = basic_answer(list_perfumes(), "asdf", [], [])
        for text in (result["reply"], *result["followups"], result["answer"], "Merak Ettiklerini Sor", "Merak ettiklerini sor, cevabını al"):
            self.assertIn(text, texts)


if __name__ == "__main__":
    unittest.main()
