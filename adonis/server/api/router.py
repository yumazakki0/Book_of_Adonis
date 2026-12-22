from fastapi import APIRouter

from server.api.routes import auth, profile


api_router = APIRouter(prefix="/api")
api_router.include_router(auth.router)
api_router.include_router(profile.router)
