"""Koku danışmanı uç noktası. Yazılanlar veritabanına veya kayıtlara yazılmaz."""

from typing import List, Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator

try:
    from backend.advisor import SCHEMA, SYSTEM, basic_answer, build_prompt, read_ai_answer
    from backend.ai_client import AIUnavailable, ask_json, is_ai_configured
    from backend.auth import require_same_origin
    from backend.database import list_perfumes
    from backend.security import InMemoryRateLimiter, sanitize_text
except ImportError:
    from advisor import SCHEMA, SYSTEM, basic_answer, build_prompt, read_ai_answer
    from ai_client import AIUnavailable, ask_json, is_ai_configured
    from auth import require_same_origin
    from database import list_perfumes
    from security import InMemoryRateLimiter, sanitize_text

MAX_MESSAGE = 400
advisor_rate_limiter = InMemoryRateLimiter(max_requests=8, window_seconds=60)
# Ücretsiz kota tek bir ziyaretçiyle ya da bir anda bitmesin; sınır dolunca yedek yol çalışır
ai_hourly_limiter = InMemoryRateLimiter(max_requests=120, window_seconds=3600)
router = APIRouter(prefix="/api")


class AdvisorRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: str = Field(max_length=MAX_MESSAGE)
    history: List[str] = Field(default_factory=list, max_length=5)
    shown_ids: List[int] = Field(default_factory=list, max_length=30)
    lang: Literal["tr", "en", "de", "ar", "ru"] = "tr"

    @field_validator("message")
    @classmethod
    def _clean_message(cls, value: str) -> str:
        return sanitize_text(value, min_length=3, max_length=MAX_MESSAGE)

    @field_validator("history")
    @classmethod
    def _clean_history(cls, values: List[str]) -> List[str]:
        return [sanitize_text(value, min_length=1, max_length=MAX_MESSAGE) for value in values]


def _ai_has_quota() -> bool:
    try:
        ai_hourly_limiter.check("site")
    except HTTPException:
        return False
    return True


@router.post("/advisor", dependencies=[Depends(require_same_origin), Depends(advisor_rate_limiter)])
async def ask_advisor(payload: AdvisorRequest, response: Response) -> dict:
    """Cümleye uyan en fazla üç parfümü, nedenleriyle döndürür."""
    response.headers["Cache-Control"] = "no-store"
    perfumes = list_perfumes()
    if is_ai_configured() and _ai_has_quota():
        try:
            prompt = build_prompt(perfumes, payload.message, payload.history, payload.shown_ids, payload.lang)
            answer = read_ai_answer(await ask_json(SYSTEM, prompt, SCHEMA), perfumes)
            if answer:
                return answer
        except AIUnavailable:
            pass
    return basic_answer(perfumes, payload.message, payload.history, payload.shown_ids)
