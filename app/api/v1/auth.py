"""
Auth Endpoint'leri
==================
PRD §12 — ``/api/v1/auth/*`` ve ``/api/v1/me``.

Rate Limiting (PRD §12.1)::

    auth.register, auth.login, auth.refresh, auth.logout  → 300 req/dk
    me                                                    → 300 req/dk

Auth uçları kullanıcı kimliği henüz oluşmadığında IP bazlı çalışır;
``rate_limit`` dependency otomatik olarak ``X-Forwarded-For`` veya
``request.client.host`` üzerinden anahtarlar.
"""

from __future__ import annotations

from fastapi import APIRouter, BackgroundTasks, Depends, Request, Response, status

from app.api.deps import DbSession
from app.api.rate_limit import rate_limit
from app.core.config import settings
from app.schemas.auth import (
    EmailVerificationRequest,
    LoginRequest,
    LogoutRequest,
    RefreshRequest,
    RegisterRequest,
    RegisterResponse,
    ResendVerificationRequest,
    TokenPair,
)
from app.services import auth_service, email_service

AUTH_LIMIT = settings.RATE_LIMIT_AUTH_PER_MIN


def _dispatch_verification_email(
    background_tasks: BackgroundTasks,
    response: RegisterResponse,
    *,
    username: str | None = None,
) -> RegisterResponse:
    """SMTP aktifse doğrulama mailini arka planda gönder.

    Üretimde (DEBUG=False) token API yanıtından çıkarılır — PRD §17.3:
    "Üretimde verification_token istemciye gönderilmez." SMTP yapılandırılmamışsa
    geliştirme kolaylığı için token yanıt içinde kalır (demo modu).
    """
    if settings.EMAIL_ENABLED and response.verification_token:
        background_tasks.add_task(
            email_service.send_verification_email,
            to_email=response.email,
            verification_url=response.verification_url,
            username=username,
            expires_at=response.expires_at,
        )
        if not settings.DEBUG:
            response.verification_token = ""
            response.verification_url = ""
    return response

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Yeni kullanıcı kaydı (18+ + KVKK + e-posta doğrulama)",
    description=(
        "PRD §17.3 / D3: 18 yaş kontrolü hem uygulama (Pydantic) hem de DB "
        "(CHECK constraint) seviyesinde yapılır. KVKK açık rıza zorunludur.\n\n"
        "Bu uç doğrudan oturum açmaz; kullanıcıya bir doğrulama bağlantısı "
        "iletir. Oturum açmak için `POST /v1/auth/verify-email` çağrılmalıdır."
    ),
    dependencies=[Depends(rate_limit("auth.register", limit=AUTH_LIMIT))],
)
def register(
    payload: RegisterRequest,
    db: DbSession,
    request: Request,
    background_tasks: BackgroundTasks,
) -> RegisterResponse:
    user, response = auth_service.register_user(db, payload, request=request)
    return _dispatch_verification_email(
        background_tasks, response, username=user.username
    )


@router.post(
    "/verify-email",
    response_model=TokenPair,
    summary="E-posta doğrulama (ilk oturum açma)",
    description=(
        "Kayıt sırasında oluşturulan doğrulama token'ını işler ve "
        "kullanıcıya ilk access + refresh çiftini verir. Token tek "
        "kullanımlık ve 24 saat geçerlidir."
    ),
    dependencies=[Depends(rate_limit("auth.verify_email", limit=AUTH_LIMIT))],
)
def verify_email(
    payload: EmailVerificationRequest,
    db: DbSession,
    request: Request,
) -> TokenPair:
    _, tokens = auth_service.verify_email(db, payload.token, request=request)
    return tokens


@router.post(
    "/resend-verification",
    response_model=RegisterResponse,
    summary="Doğrulama bağlantısını yeniden gönder",
    description=(
        "Geçerli e-posta adresine yeni bir doğrulama bağlantısı üretir. "
        "Account enumeration koruması nedeniyle e-posta sistemde olsa da "
        "olmasa da aynı yanıt döner; bağlantı yanıtta yer almaz. Yalnızca "
        "SMTP kapalıyken (demo modu) doğru şifre gönderilirse bağlantı döner."
    ),
    dependencies=[Depends(rate_limit("auth.resend_verification", limit=AUTH_LIMIT))],
)
def resend_verification(
    payload: ResendVerificationRequest,
    db: DbSession,
    background_tasks: BackgroundTasks,
) -> RegisterResponse:
    public, private = auth_service.resend_verification(
        db, payload.email, password=payload.password
    )
    if private is not None:
        # Kopya: gönderim yardımcısı üretimde token'ı yanıttan siler.
        _dispatch_verification_email(background_tasks, private.model_copy())
    return public


@router.post(
    "/login",
    response_model=TokenPair,
    summary="E-posta veya kullanıcı adı ile giriş",
    dependencies=[Depends(rate_limit("auth.login", limit=AUTH_LIMIT))],
)
def login(
    payload: LoginRequest,
    db: DbSession,
    request: Request,
) -> TokenPair:
    _, tokens = auth_service.login_user(db, payload, request=request)
    return tokens


@router.post(
    "/refresh",
    response_model=TokenPair,
    summary="Rotating refresh token (PRD §17.2)",
    description=(
        "Verilen refresh token revoke edilip yeni access+refresh çifti "
        "üretilir. Aynı token ikinci kez gelirse reuse detection devreye "
        "girer ve kullanıcının tüm aktif token'ları kapatılır."
    ),
    dependencies=[Depends(rate_limit("auth.refresh", limit=AUTH_LIMIT))],
)
def refresh(
    payload: RefreshRequest,
    db: DbSession,
    request: Request,
) -> TokenPair:
    return auth_service.refresh_tokens(db, payload.refresh_token, request=request)


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Refresh token'ı revoke et",
    dependencies=[Depends(rate_limit("auth.logout", limit=AUTH_LIMIT))],
    response_class=Response,
)
def logout(payload: LogoutRequest, db: DbSession) -> Response:
    auth_service.logout(db, payload.refresh_token)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
