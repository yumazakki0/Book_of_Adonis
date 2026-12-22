from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.base import BaseHTTPMiddleware

from server.api.router import api_router
from server.config import get_settings
from server.core.errors import AppError


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self'; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com; "
            "img-src 'self' data: blob: https:; "
            "connect-src 'self' https://identitytoolkit.googleapis.com "
            "https://securetoken.googleapis.com https://*.googleapis.com; "
            "object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
        )
        return response


class RequestSizeLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, max_bytes: int) -> None:
        super().__init__(app)
        self.max_bytes = max_bytes

    async def dispatch(self, request: Request, call_next):
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > self.max_bytes:
            return JSONResponse(
                status_code=413,
                content={"error": {"code": "request_too_large", "message": "Requisição muito grande."}},
            )
        return await call_next(request)


settings = get_settings()
app = FastAPI(title=settings.app_name, docs_url=None, redoc_url=None)
app.state.settings = settings

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "PUT", "PATCH", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestSizeLimitMiddleware, max_bytes=10 * 1024 * 1024)


@app.exception_handler(AppError)
async def app_error_handler(_request: Request, error: AppError) -> JSONResponse:
    return JSONResponse(
        status_code=error.status_code,
        content={"error": {"code": error.code, "message": error.message}},
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_request: Request, _error: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={"error": {"code": "validation_error", "message": "Dados inválidos."}},
    )


@app.exception_handler(HTTPException)
async def http_error_handler(_request: Request, error: HTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=error.status_code,
        content={"error": {"code": "http_error", "message": str(error.detail)}},
    )


app.include_router(api_router)


@app.get("/api/health")
async def health() -> dict:
    return {"status": "ok"}


static_dir = settings.get_static_dir()
if settings.avatar_storage == "local":
    settings.avatar_local_dir.mkdir(parents=True, exist_ok=True)


def static_file(name: str) -> FileResponse:
    path = static_dir / name
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Página não encontrada.")
    return FileResponse(path)


@app.get("/login")
async def login_page() -> FileResponse:
    return static_file("login.html")


@app.get("/verificar")
async def verification_page() -> FileResponse:
    return static_file("verificar.html")


@app.get("/profile")
async def profile_page() -> FileResponse:
    return static_file("profile.html")


if settings.avatar_storage == "local":
    app.mount(
        "/avatars",
        StaticFiles(directory=settings.avatar_local_dir),
        name="avatars",
    )
if static_dir.is_dir():
    app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")