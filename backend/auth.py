"""Kayıt, giriş ve hesap uç noktaları."""

from typing import Any, Dict, List, Literal
from urllib.parse import urlsplit

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field

try:
    from backend import auth_store as store
    from backend.database import invalidate_perfume_cache, list_perfumes
    from backend.password_rules import PASSWORD_MAX, password_problem
    from backend.security import CONTROL_CHAR_RE, InMemoryRateLimiter, is_production
    from backend.taste_profile import TasteProfileRequest
    from backend.verification import consume_verify_token, is_verification_available, send_verification
except ImportError:
    import auth_store as store
    from database import invalidate_perfume_cache, list_perfumes
    from password_rules import PASSWORD_MAX, password_problem
    from security import CONTROL_CHAR_RE, InMemoryRateLimiter, is_production
    from taste_profile import TasteProfileRequest
    from verification import consume_verify_token, is_verification_available, send_verification

COOKIE_NAME = "kokunu_bul_session"

auth_rate_limiter = InMemoryRateLimiter(max_requests=10, window_seconds=60)
email_rate_limiter = InMemoryRateLimiter(max_requests=20, window_seconds=15 * 60)
confirm_rate_limiter = InMemoryRateLimiter(max_requests=15, window_seconds=15 * 60)
verify_send_limiter = InMemoryRateLimiter(max_requests=3, window_seconds=15 * 60)
account_rate_limiter = InMemoryRateLimiter(max_requests=120, window_seconds=60)


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(max_length=254)
    password: str = Field(max_length=PASSWORD_MAX)


class RegisterRequest(LoginRequest):
    name: str = Field(max_length=60)
    accept_storage: bool


class PasswordChangeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    current_password: str = Field(max_length=PASSWORD_MAX)
    new_password: str = Field(max_length=PASSWORD_MAX)


class DeleteAccountRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    password: str = Field(max_length=PASSWORD_MAX)


class VerifyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    token: str = Field(min_length=20, max_length=128)


class FavoriteItem(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: int = Field(ge=1)
    shelf: Literal["gunluk", "gece", "yaz", "kis"] = "gunluk"


class AccountData(TasteProfileRequest):
    favorites: List[FavoriteItem] = Field(default_factory=list, max_length=200)


def require_same_origin(request: Request) -> None:
    """Başka bir siteden gönderilen istekleri reddeder (CSRF)."""
    if request.headers.get("sec-fetch-site") == "cross-site":
        raise HTTPException(status_code=403, detail="Bu istek kabul edilmedi. Sayfayı yenileyip tekrar dene.")
    origin = request.headers.get("origin")
    if origin and urlsplit(origin).netloc != request.headers.get("host", ""):
        raise HTTPException(status_code=403, detail="Bu istek kabul edilmedi. Sayfayı yenileyip tekrar dene.")


def no_store(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


def current_user(request: Request) -> Dict[str, Any]:
    user = store.get_session_user(request.cookies.get(COOKIE_NAME))
    if user is None:
        raise HTTPException(status_code=401, detail="Bu işlem için giriş yapmalısın.")
    return user


def _parse_email(value: str) -> str:
    try:
        return store.normalize_email(value)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


def _check_new_password(password: str, *personal: str) -> None:
    problem = password_problem(password, *personal)
    if problem:
        raise HTTPException(status_code=422, detail=problem)


def _confirm_password(user: Dict[str, Any], password: str, message: str) -> None:
    """Açık kalmış bir oturumu ele geçiren kişi şifreyi deneyerek bulamasın diye üyeye göre sınırlanır."""
    confirm_rate_limiter.check(str(user["id"]))
    if store.authenticate(user["email"], password) is None:
        raise HTTPException(status_code=403, detail=message)


def _start_session(response: Response, user_id: int) -> None:
    response.set_cookie(
        COOKIE_NAME,
        store.create_session(user_id),
        max_age=store.SESSION_SECONDS,
        path="/",
        httponly=True,
        secure=is_production(),
        samesite="lax",
    )


def _account_payload(user_id: int) -> Dict[str, Any]:
    """Favorileri güncel katalog bilgisiyle tamamlar."""
    data, exists = store.load_user_data(user_id)
    by_id = {item["id"]: item for item in list_perfumes()}
    favorites = [
        {**{key: by_id[fav["id"]][key] for key in ("id", "name", "brand", "price_tier")}, "shelf": fav["shelf"]}
        for fav in data.get("favorites", [])
        if fav["id"] in by_id
    ]
    return {
        "favorites": favorites,
        "loved_perfume_ids": data.get("loved_perfume_ids", []),
        "liked_perfume_ids": data.get("liked_perfume_ids", []),
        "disliked_perfume_ids": data.get("disliked_perfume_ids", []),
        "is_new": not exists,
    }


router = APIRouter(prefix="/api", dependencies=[Depends(require_same_origin), Depends(no_store)])


@router.get("/auth/me", dependencies=[Depends(account_rate_limiter)])
def get_me(request: Request) -> dict:
    return {
        "user": store.get_session_user(request.cookies.get(COOKIE_NAME)),
        "can_verify_email": is_verification_available(),
    }


@router.post("/auth/register", status_code=201, dependencies=[Depends(auth_rate_limiter)])
def register(payload: RegisterRequest, response: Response, tasks: BackgroundTasks) -> dict:
    name = " ".join(CONTROL_CHAR_RE.sub("", payload.name).split())
    if not 2 <= len(name) <= 40:
        raise HTTPException(status_code=422, detail="Adın 2 ile 40 karakter arasında olmalı.")
    email = _parse_email(payload.email)
    _check_new_password(payload.password, name, email, email.split("@")[0])
    if not payload.accept_storage:
        raise HTTPException(status_code=422, detail="Üye olmak için bilgilerinin saklanmasını onaylamalısın.")
    try:
        user = store.create_user(name, email, payload.password)
    except store.EmailTakenError as exc:
        raise HTTPException(
            status_code=409, detail="Bu e-posta ile bir hesap var. Giriş yapmayı dene."
        ) from exc
    _start_session(response, user["id"])
    tasks.add_task(send_verification, user)
    return {"user": user}


@router.post("/auth/verify/send", dependencies=[Depends(auth_rate_limiter)])
def resend_verification(tasks: BackgroundTasks, user: Dict[str, Any] = Depends(current_user)) -> dict:
    if not is_verification_available():
        raise HTTPException(status_code=503, detail="E-posta gönderimi şu an kullanılamıyor.")
    verify_send_limiter.check(str(user["id"]))
    if not user["email_verified"]:
        tasks.add_task(send_verification, user)
    return {"status": "ok"}


@router.post("/auth/verify", dependencies=[Depends(auth_rate_limiter)])
def verify_email(payload: VerifyRequest) -> dict:
    if not consume_verify_token(payload.token):
        raise HTTPException(status_code=400, detail="Bağlantının süresi dolmuş veya kullanılmış. Yeni bir bağlantı iste.")
    return {"status": "ok"}


@router.post("/auth/login", dependencies=[Depends(auth_rate_limiter)])
def login(payload: LoginRequest, response: Response) -> dict:
    email = _parse_email(payload.email)
    email_rate_limiter.check(email)
    user = store.authenticate(email, payload.password)
    if user is None:
        raise HTTPException(status_code=401, detail="E-posta veya şifre yanlış.")
    _start_session(response, user["id"])
    return {"user": user}


@router.post("/auth/logout")
def logout(request: Request, response: Response) -> dict:
    store.delete_session(request.cookies.get(COOKIE_NAME))
    response.delete_cookie(COOKIE_NAME, path="/")
    return {"status": "ok"}


@router.post("/auth/password", dependencies=[Depends(auth_rate_limiter)])
def update_password(
    payload: PasswordChangeRequest, response: Response, user: Dict[str, Any] = Depends(current_user)
) -> dict:
    _check_new_password(payload.new_password, user["name"], user["email"], user["email"].split("@")[0])
    _confirm_password(user, payload.current_password, "Şu anki şifren yanlış.")
    store.change_password(user["id"], payload.new_password)
    _start_session(response, user["id"])
    return {"status": "ok"}


@router.get("/me/data", dependencies=[Depends(account_rate_limiter)])
def get_account_data(user: Dict[str, Any] = Depends(current_user)) -> dict:
    return _account_payload(user["id"])


@router.put("/me/data", dependencies=[Depends(account_rate_limiter)])
def put_account_data(payload: AccountData, user: Dict[str, Any] = Depends(current_user)) -> dict:
    data = payload.model_dump()
    data["favorites"] = list({fav["id"]: fav for fav in data["favorites"]}.values())
    store.save_user_data(user["id"], data)
    return _account_payload(user["id"])


@router.post("/me/delete", dependencies=[Depends(auth_rate_limiter)])
def delete_account(
    payload: DeleteAccountRequest, response: Response, user: Dict[str, Any] = Depends(current_user)
) -> dict:
    _confirm_password(user, payload.password, "Şifren yanlış.")
    store.delete_user(user["id"])
    invalidate_perfume_cache()  # Üyenin yorumları da silindi, puanlar değişti
    response.delete_cookie(COOKIE_NAME, path="/")
    return {"status": "deleted"}
