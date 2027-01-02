from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
import httpx
from fastapi import Depends, FastAPI, HTTPException, Path as PathParam, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

load_dotenv(BASE_DIR / ".env")

try:
    from backend.admin import router as admin_router
    from backend.admin_bootstrap import ensure_admin
    from backend.advisor_routes import router as advisor_router
    from backend.ai_client import is_ai_configured
    from backend.auth import COOKIE_NAME, require_same_origin, router as auth_router
    from backend.auth_store import get_session_user
    from backend.body_limit import BodyLimitMiddleware
    from backend.cache import CachedStaticFiles
    from backend.catalog_query import recommended_order
    from backend.cloud_backup import from_env as cloud_backup_from_env
    from backend.contact import router as contact_router
    from backend.daily_routes import router as daily_router
    from backend.database import get_perfume_count, init_db, list_perfumes, perfume_exists
    from backend.diary import router as diary_router
    from backend.errors import register_error_handlers
    from backend.my_reviews import router as my_reviews_router
    from backend.notes import router as notes_router
    from backend.osm_search import find_place
    from backend.pages import _base_url, router as pages_router
    from backend.pairings import get_perfume_pairings
    from backend.password_reset import router as password_reset_router
    from backend.qr import generate_qr_svg
    from backend.recipe import build_perfume_recipe
    from backend.recommender import QuizAnswers, recommend_perfumes
    from backend.taste_profile import TasteProfileRequest, build_taste_profile
    from backend.reviews import (
        ReviewCreate,
        list_latest_reviews,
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
    from backend.seed_reviews import remove_sample_reviews
    from backend.shops import find_nearby_shops
    from backend.telemetry import router as telemetry_router
except ImportError:
    from admin import router as admin_router
    from admin_bootstrap import ensure_admin
    from advisor_routes import router as advisor_router
    from ai_client import is_ai_configured
    from auth import COOKIE_NAME, require_same_origin, router as auth_router
    from auth_store import get_session_user
    from body_limit import BodyLimitMiddleware
    from cache import CachedStaticFiles
    from catalog_query import recommended_order
    from cloud_backup import from_env as cloud_backup_from_env
    from contact import router as contact_router
    from daily_routes import router as daily_router
    from database import get_perfume_count, init_db, list_perfumes, perfume_exists
    from diary import router as diary_router
    from errors import register_error_handlers
    from my_reviews import router as my_reviews_router
    from notes import router as notes_router
    from osm_search import find_place
    from pages import _base_url, router as pages_router
    from pairings import get_perfume_pairings
    from password_reset import router as password_reset_router
    from qr import generate_qr_svg
    from recipe import build_perfume_recipe
    from recommender import QuizAnswers, recommend_perfumes
    from taste_profile import TasteProfileRequest, build_taste_profile
    from reviews import (
        ReviewCreate,
        list_latest_reviews,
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
    from seed_reviews import remove_sample_reviews
    from shops import find_nearby_shops
    from telemetry import router as telemetry_router

api_rate_limiter = InMemoryRateLimiter(max_requests=100, window_seconds=60)
shops_rate_limiter = InMemoryRateLimiter(max_requests=30, window_seconds=60)
reviews_post_rate_limiter = InMemoryRateLimiter(max_requests=3, window_seconds=60)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    backup = cloud_backup_from_env()
    if backup:
        backup.restore()
    init_db()
    seed_perfumes()
    remove_sample_reviews()
    ensure_admin()
    if backup:
        backup.start()
    _app.state.backup = backup
    yield
    if backup:
        backup.stop()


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
app.add_middleware(BodyLimitMiddleware)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


@app.get("/api/health")
def health_check(request: Request) -> dict:
    """Verify server and database readiness."""
    return {
        "status": "ok",
        "service": "kokunu-bul",
        "perfume_count": get_perfume_count(),
        "persistent": bool(getattr(getattr(request.app.state, "backup", None), "ready", False)),
        "ai": is_ai_configured(),
    }


@app.get("/api/perfumes", dependencies=[Depends(api_rate_limiter)])
def get_perfumes(
    response: Response,
    limit: Optional[int] = Query(default=None, ge=1, le=300),
    offset: int = Query(default=0, ge=0, le=5000),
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
        gender_style=gender_style,
        price_tier=price_tier,
        q=q,
        season=season,
        note=note,
        min_rating=min_rating,
        sort=sort,
    )
    response.headers["Cache-Control"] = "public, max-age=120"
    if sort == "default":
        items = recommended_order(items)
    page = items[offset : offset + limit] if limit else items[offset:]
    return {"items": page, "total": len(items), "reviewed": sum(1 for item in items if item["review_count"])}


@app.get("/api/perfumes/{perfume_id}", dependencies=[Depends(api_rate_limiter)])
def get_perfume(perfume_id: int = PathParam(..., ge=1)) -> dict:
    """Tek parfümün güncel bilgisi."""
    for item in list_perfumes():
        if item["id"] == perfume_id:
            return item
    raise HTTPException(status_code=404, detail="Parfüm bulunamadı.")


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

    base = _base_url(request)  # Host başlığını istemci değiştirebilir; ayarlı site adresi kullanılır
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
    dependencies=[Depends(require_same_origin), Depends(reviews_post_rate_limiter)],
)
def post_perfume_review(perfume_id: int, payload: ReviewCreate, request: Request) -> dict:
    """Create a validated, sanitized perfume review with rate limit and honeypot."""
    user = get_session_user(request.cookies.get(COOKIE_NAME))
    return create_perfume_review(perfume_id=perfume_id, payload=payload, user_id=user["id"] if user else None)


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


@app.get("/api/konum-ara", dependencies=[Depends(shops_rate_limiter)])
async def search_place(
    response: Response, q: str = Query(..., min_length=2, max_length=120)
) -> dict:
    """Yazılan mahalle, ilçe veya caddeyi konuma çevirir."""
    response.headers["Cache-Control"] = "no-store"
    try:
        return {"items": await find_place(q.strip())}
    except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
        raise HTTPException(
            status_code=503, detail="Adres araması şu an yanıt vermiyor. Listeden şehir seçebilirsin."
        ) from exc


@app.get("/api/reviews/latest", dependencies=[Depends(api_rate_limiter)])
def get_latest_reviews(response: Response, limit: int = Query(default=6, ge=1, le=12)) -> dict:
    """Ana sayfada gösterilen en yeni gerçek yorumlar."""
    response.headers["Cache-Control"] = "no-store"
    return {"items": list_latest_reviews(limit)}


for api_router in (
    auth_router, password_reset_router, my_reviews_router, diary_router, daily_router, advisor_router, admin_router,
    contact_router, telemetry_router, notes_router, pages_router,
):
    app.include_router(api_router)

if FRONTEND_DIR.exists():
    app.mount("/", CachedStaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
