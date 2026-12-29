"""Günün Kokusu uç noktası."""

from typing import List, Optional

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, ConfigDict, Field, model_validator

try:
    from backend.daily_scent import pick_daily_scents, turkey_today
    from backend.database import list_perfumes
    from backend.security import InMemoryRateLimiter
    from backend.weather import get_weather
except ImportError:
    from daily_scent import pick_daily_scents, turkey_today
    from database import list_perfumes
    from security import InMemoryRateLimiter
    from weather import get_weather

daily_rate_limiter = InMemoryRateLimiter(max_requests=40, window_seconds=60)
router = APIRouter(prefix="/api")


class DailyScentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    owned_ids: List[int] = Field(default_factory=list, max_length=240)
    disliked_ids: List[int] = Field(default_factory=list, max_length=20)
    lat: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    lng: Optional[float] = Field(default=None, ge=-180.0, le=180.0)

    @model_validator(mode="after")
    def _check_location(self) -> "DailyScentRequest":
        if (self.lat is None) != (self.lng is None):
            raise ValueError("Enlem ve boylam birlikte gönderilmelidir.")
        return self


@router.post("/daily-scent", dependencies=[Depends(daily_rate_limiter)])
async def get_daily_scent(payload: DailyScentRequest, response: Response) -> dict:
    """Konum gövdede taşınır; adres satırına ve sunucu kayıtlarına düşmez."""
    weather = None
    if payload.lat is not None and payload.lng is not None:
        weather = await get_weather(payload.lat, payload.lng)
    result = pick_daily_scents(list_perfumes(), payload.owned_ids, payload.disliked_ids, turkey_today(), weather)
    response.headers["Cache-Control"] = "no-store"
    return {**result, "weather": weather}
