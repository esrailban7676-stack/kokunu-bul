from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Path as PathParam, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

load_dotenv(BASE_DIR / ".env")

try:
    from backend.cache import CachedStaticFiles
    from backend.database import get_perfume_count, init_db, list_perfumes, perfume_exists
    from backend.errors import register_error_handlers
    from backend.pairings import get_perfume_pairings
    from backend.qr import generate_qr_svg
    from backend.recipe import build_perfume_recipe
    from backend.recommender import QuizAnswers, recommend_perfumes
    from backend.taste_profile import TasteProfileRequest, build_taste_profile
    from backend.reviews import (
        ReviewCreate,
        create_perfume_review,
        list_perfume_reviews,
    )
    from backend.security import (
        InMemoryRateLimiter,
        SecurityHeadersMiddleware,
        get_allowed_origins,
        is_production,
    )
    from backend.seed_data import seed_perfumes
    from backend.seed_reviews import seed_reviews
    from backend.shops import find_nearby_shops
except ImportError:
    from cache import CachedStaticFiles
    from database import get_perfume_count, init_db, list_perfumes, perfume_exists
    from errors import register_error_handlers
    from pairings import get_perfume_pairings
    from qr import generate_qr_svg
    from recipe import build_perfume_recipe
    from recommender import QuizAnswers, recommend_perfumes
    from taste_profile import TasteProfileRequest, build_taste_profile
    from reviews import (
        ReviewCreate,
        create_perfume_review,
        list_perfume_reviews,
    )
    from security import (
        InMemoryRateLimiter,
        SecurityHeadersMiddleware,
        get_allowed_origins,
        is_production,
    )
    from seed_data import seed_perfumes
    from seed_reviews import seed_reviews
    from shops import find_nearby_shops

api_rate_limiter = InMemoryRateLimiter(max_requests=100, window_seconds=60)
shops_rate_limiter = InMemoryRateLimiter(max_requests=30, window_seconds=60)
reviews_post_rate_limiter = InMemoryRateLimiter(max_requests=3, window_seconds=60)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    seed_perfumes()
    seed_reviews()
    yield


_PROD_MODE = is_production()

app = FastAPI(
    title="Kokunu Bul API",
    version="1.0.0",
    description="Kişiye özel parfüm öneri platformu API servisi.",
    docs_url=None if _PROD_MODE else "/docs",
    redoc_url=None if _PROD_MODE else "/redoc",
    openapi_url=None if _PROD_MODE else "/openapi.json",
    lifespan=lifespan,
)

register_error_handlers(app, FRONTEND_DIR)

app.add_middleware(GZipMiddleware, minimum_size=500)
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
    q: Optional[str] = Query(default=None, max_length=80),
    season: Optional[str] = Query(default=None, pattern="^(ilkbahar|yaz|sonbahar|kış)$"),
    note: Optional[str] = Query(default=None, max_length=40, pattern=r"^[a-zA-ZçğıöşüÇĞİÖŞÜ\s\-]+$"),
    min_rating: Optional[float] = Query(default=None, ge=0.0, le=5.0),
    sort: str = Query(default="default", pattern="^(default|popular|highest_rated|newest)$"),
) -> dict:
    """Return catalog perfumes with parameterized search, filters, sorting, and cache."""
    items = list_perfumes(
        limit=limit,
        gender_style=gender_style,
        price_tier=price_tier,
        q=q,
        season=season,
        note=note,
        min_rating=min_rating,
        sort=sort,
    )
    response.headers["Cache-Control"] = "public, max-age=120"
    return {"items": items, "total": len(items)}


@app.post("/api/recommend", dependencies=[Depends(api_rate_limiter)])
def recommend_scents(answers: QuizAnswers) -> dict:
    """Calculate personalized perfume recommendations from validated quiz answers."""
    catalog = list_perfumes()
    return recommend_perfumes(catalog, answers)


@app.post("/api/taste-profile", dependencies=[Depends(api_rate_limiter)])
def calculate_taste_profile(payload: TasteProfileRequest) -> dict:
    """Calibrate new perfume discoveries from user's past liked/disliked perfumes."""
    catalog = list_perfumes()
    return build_taste_profile(catalog, payload)


@app.get("/api/perfumes/{perfume_id}/pairings", dependencies=[Depends(api_rate_limiter)])
def get_pairings(
    response: Response,
    perfume_id: int = PathParam(..., ge=1),
) -> dict:
    """Return layering partners and similar/dupe perfume suggestions."""
    catalog = list_perfumes()
    result = get_perfume_pairings(catalog, perfume_id)
    response.headers["Cache-Control"] = "public, max-age=120"
    return result


@app.get("/api/perfumes/{perfume_id}/recipe", dependencies=[Depends(api_rate_limiter)])
def get_perfume_recipe(
    response: Response,
    perfume_id: int = PathParam(..., ge=1),
    skin: Optional[str] = Query(default=None, pattern="^(kuru|karma|yağlı)$"),
    intensity: Optional[str] = Query(default=None, pattern="^(hafif|dengeli|yoğun)$"),
) -> dict:
    """Return KVKK-compliant perfumer recipe card with note percentages and alternatives."""
    catalog = list_perfumes()
    result = build_perfume_recipe(catalog, perfume_id, skin=skin, intensity=intensity)
    response.headers["Cache-Control"] = "no-store"
    return result


@app.get("/api/perfumes/{perfume_id}/qr.svg", dependencies=[Depends(api_rate_limiter)])
def get_perfume_qr_svg(
    request: Request,
    perfume_id: int = PathParam(..., ge=1),
    skin: Optional[str] = Query(default=None, pattern="^(kuru|karma|yağlı)$"),
    intensity: Optional[str] = Query(default=None, pattern="^(hafif|dengeli|yoğun)$"),
) -> Response:
    """Generate a local, zero-external-API SVG QR code for the perfumer recipe URL."""
    if not perfume_exists(perfume_id):
        raise HTTPException(status_code=404, detail="Parfüm bulunamadı.")

    base = str(request.base_url).rstrip("/")
    params = [f"id={perfume_id}"]
    if skin:
        params.append(f"skin={skin}")
    if intensity:
        params.append(f"intensity={intensity}")
    recipe_url = f"{base}/recipe.html?{'&'.join(params)}"
    svg = generate_qr_svg(recipe_url)
    return Response(
        content=svg,
        media_type="image/svg+xml",
        headers={"Cache-Control": "public, max-age=300"},
    )


@app.get("/api/perfumes/{perfume_id}/reviews", dependencies=[Depends(api_rate_limiter)])
def get_perfume_reviews(
    perfume_id: int,
    response: Response,
    page: int = Query(default=1, ge=1, le=500),
    limit: int = Query(default=10, ge=1, le=50),
    sort: str = Query(default="newest", pattern="^(newest|highest)$"),
    skin_type: Optional[str] = Query(default=None, pattern="^(kuru|karma|yağlı)$"),
) -> dict:
    """Return paginated reviews and average score summary for a perfume."""
    response.headers["Cache-Control"] = "no-store"
    return list_perfume_reviews(
        perfume_id=perfume_id,
        page=page,
        limit=limit,
        sort=sort,
        skin_type=skin_type,
    )


@app.post(
    "/api/perfumes/{perfume_id}/reviews",
    status_code=201,
    dependencies=[Depends(reviews_post_rate_limiter)],
)
def post_perfume_review(perfume_id: int, payload: ReviewCreate) -> dict:
    """Create a validated, sanitized perfume review with rate limit and honeypot."""
    return create_perfume_review(perfume_id=perfume_id, payload=payload)


@app.get("/api/nearby-shops", dependencies=[Depends(shops_rate_limiter)])
async def get_nearby_shops(
    response: Response,
    lat: float = Query(..., ge=-90.0, le=90.0),
    lng: float = Query(..., ge=-180.0, le=180.0),
    radius: int = Query(default=5000, ge=500, le=25000),
) -> dict:
    """Return nearby perfumery and cosmetics shops without storing user coordinates."""
    result = await find_nearby_shops(lat=lat, lng=lng, radius=radius)
    response.headers["Cache-Control"] = "no-store"
    return result


if FRONTEND_DIR.exists():
    app.mount("/", CachedStaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
