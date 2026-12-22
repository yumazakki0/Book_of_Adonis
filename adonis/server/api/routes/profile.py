import asyncio

from fastapi import APIRouter, Depends, File, UploadFile

from server.api.dependencies import (
    get_avatar_storage,
    get_profile_service,
    get_settings_dependency,
    require_firebase_user,
)
from server.config import Settings
from server.core.errors import InvalidInputError
from server.integrations.firebase import FirebaseUser
from server.integrations.storage import AvatarStorage
from server.models.profile import Profile, ProfileUpdate
from server.services.profile_service import ProfileService


router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("")
async def get_profile(
    user: FirebaseUser = Depends(require_firebase_user),
    service: ProfileService = Depends(get_profile_service),
) -> Profile:
    return await service.get_or_create(user)


@router.put("")
async def replace_profile(
    update: ProfileUpdate,
    user: FirebaseUser = Depends(require_firebase_user),
    service: ProfileService = Depends(get_profile_service),
) -> Profile:
    return await service.update(user, update)


@router.patch("")
async def patch_profile(
    update: ProfileUpdate,
    user: FirebaseUser = Depends(require_firebase_user),
    service: ProfileService = Depends(get_profile_service),
) -> Profile:
    return await service.update(user, update)


@router.post("/avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    user: FirebaseUser = Depends(require_firebase_user),
    service: ProfileService = Depends(get_profile_service),
    storage: AvatarStorage = Depends(get_avatar_storage),
    settings: Settings = Depends(get_settings_dependency),
) -> Profile:
    content_type = file.content_type or ""
    if content_type not in settings.allowed_avatar_types:
        raise InvalidInputError("Envie uma imagem JPEG, PNG ou WebP.")

    content = await file.read(settings.max_avatar_bytes + 1)
    if len(content) > settings.max_avatar_bytes:
        raise InvalidInputError("A imagem deve ter no máximo 2 MB.")

    avatar_url = await asyncio.to_thread(storage.save, user.uid, content, content_type)
    return await service.update_avatar(user, avatar_url)
