"""Gemini bağlantısı. GEMINI_API_KEY yoksa kapalıdır; anahtar yalnızca sunucuda durur, tarayıcıya gitmez."""

import json
import logging
import os
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger("kokunu_bul")

API_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
# Hızlı olan önce denenir; yanıt vermezse (yoğunluk, kota, kaldırılmış model) büyük model devreye girer
DEFAULT_MODELS = ("gemini-3.5-flash-lite", "gemini-3.8-flash")
TIMEOUT_SECONDS = 15.0
MAX_OUTPUT_TOKENS = 2048


class AIUnavailable(Exception):
    """Yapay zekâdan kullanılabilir bir cevap alınamadı."""


def api_key() -> str:
    return os.getenv("GEMINI_API_KEY", "").strip()


def is_ai_configured() -> bool:
    return bool(api_key())


def model_names() -> List[str]:
    """GEMINI_MODEL yazılırsa önce o denenir."""
    chosen = os.getenv("GEMINI_MODEL", "").strip()
    return list(dict.fromkeys(name for name in (chosen, *DEFAULT_MODELS) if name))


def _read_json(body: Dict[str, Any]) -> Dict[str, Any]:
    parts = body["candidates"][0]["content"]["parts"]
    text = "".join(part.get("text", "") for part in parts if not part.get("thought"))
    data = json.loads(text)
    if not isinstance(data, dict):
        raise ValueError("JSON nesnesi bekleniyordu")
    return data


async def ask_json(
    system: str, prompt: str, schema: Dict[str, Any], transport: Optional[httpx.AsyncBaseTransport] = None
) -> Dict[str, Any]:
    """Modelden verilen şemada JSON ister. Ziyaretçinin yazdığı metin kayıtlara düşmez."""
    key = api_key()
    if not key:
        raise AIUnavailable("anahtar yok")
    payload = {
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "responseSchema": schema,
            "maxOutputTokens": MAX_OUTPUT_TOKENS,
            "thinkingConfig": {"thinkingLevel": "low"},
        },
    }
    async with httpx.AsyncClient(timeout=TIMEOUT_SECONDS, transport=transport) as client:
        for model in model_names():
            try:
                response = await client.post(API_URL.format(model=model), headers={"x-goog-api-key": key}, json=payload)
                response.raise_for_status()
                return _read_json(response.json())
            except httpx.HTTPStatusError as exc:
                logger.warning("Yapay zekâ %s: HTTP %s", model, exc.response.status_code)
            except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError, AttributeError) as exc:
                logger.warning("Yapay zekâ %s: %s", model, exc.__class__.__name__)
    raise AIUnavailable("modeller yanıt vermedi")
