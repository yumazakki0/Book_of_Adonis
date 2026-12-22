from functools import lru_cache

from fastapi import Security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from server.config import Settings, get_settings
from server.core.errors import AuthenticationError
from server.integrations.firebase import FirebaseUser, get_firebase_auth_verifier
from server.integrations.storage import AvatarStorage, create_avatar_storage
from server.repositories.profile_repository import create_profile_repository
from server.services.profile_service import ProfileService


bearer_scheme = HTTPBearer(auto_error=False)


async def require_firebase_user(
    credentials: HTTPAuthorizationCredentials | None = Security(bearer_scheme),
) -> FirebaseUser:
    if credentials is None:
        raise AuthenticationError()
    verifier = get_firebase_auth_verifier()
    return await verifier.verify(credentials.credentials)


@lru_cache
def get_profile_service() -> ProfileService:
    settings = get_settings()
    return ProfileService(create_profile_repository(settings))


@lru_cache
def get_avatar_storage() -> AvatarStorage:
    return create_avatar_storage(get_settings())


def get_settings_dependency() -> Settings:
    return get_settings()
