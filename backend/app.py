from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

load_dotenv(BASE_DIR / ".env")

try:
    from backend.database import get_perfume_count, init_db, list_perfumes
    from backend.recommender import QuizAnswers, recommend_perfumes
    from backend.security import (
        InMemoryRateLimiter,
        SecurityHeadersMiddleware,
        get_allowed_origins,
    )
    from backend.seed_data import seed_perfumes
except ImportError:
    from database import get_perfume_count, init_db, list_perfumes
    from recommender import QuizAnswers, recommend_perfumes
    from security import (
        InMemoryRateLimiter,
        SecurityHeadersMiddleware,
        get_allowed_origins,
    )
    from seed_data import seed_perfumes

api_rate_limiter = InMemoryRateLimiter(max_requests=100, window_seconds=60)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    seed_perfumes()
    yield


app = FastAPI(
    title="Kokunu Bul API",
    version="0.1.0",
    description="Kişiye özel parfüm öneri platformu API servisi.",
    lifespan=lifespan,
)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


@app.get("/api/health")
def health_check() -> dict:
    """Verify server and database readiness."""
    return {
        "status": "ok",
        "service": "kokunu-bul",
        "perfume_count": get_perfume_count(),
    }


@app.get("/api/perfumes", dependencies=[Depends(api_rate_limiter)])
def get_perfumes(
    response: Response,
    limit: Optional[int] = Query(default=None, ge=1, le=100),
    gender_style: Optional[str] = Query(default=None, pattern="^(kadın|erkek|unisex)$"),
    price_tier: Optional[str] = Query(default=None, pattern="^(ekonomik|orta|lüks)$"),
) -> dict:
    """Return catalog perfumes with optional filters and short cache."""
    items = list_perfumes(limit=limit, gender_style=gender_style, price_tier=price_tier)
    response.headers["Cache-Control"] = "public, max-age=120"
    return {"items": items, "total": len(items)}


@app.post("/api/recommend", dependencies=[Depends(api_rate_limiter)])
def recommend_scents(answers: QuizAnswers) -> dict:
    """Calculate personalized perfume recommendations from validated quiz answers."""
    catalog = list_perfumes()
    return recommend_perfumes(catalog, answers)


if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
