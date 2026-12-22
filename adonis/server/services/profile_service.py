import asyncio
from datetime import datetime, timezone
from typing import Any

from server.integrations.firebase import FirebaseUser
from server.models.profile import Profile, ProfileUpdate, UserPreferences
from server.repositories.profile_repository import ProfileRepository


def _deep_merge(base: dict[str, Any], update: dict[str, Any]) -> dict[str, Any]:
    merged = dict(base)
    for key, value in update.items():
        if isinstance(value, dict) and isinstance(merged.get(key), dict):
            merged[key] = _deep_merge(merged[key], value)
        else:
            merged[key] = value
    return merged


class ProfileService:
    def __init__(self, repository: ProfileRepository) -> None:
        self.repository = repository

    async def get_or_create(self, user: FirebaseUser) -> Profile:
        profile = await asyncio.to_thread(self.repository.get, user.uid)
        if profile:
            return profile

        display_name = user.display_name or (user.email or "Viajante").split("@")[0]
        profile = Profile.create_default(user.uid, display_name, user.picture)
        await asyncio.to_thread(self.repository.save, profile)
        return profile

    async def update(self, user: FirebaseUser, update: ProfileUpdate) -> Profile:
        profile = await self.get_or_create(user)
        values = update.model_dump(exclude_unset=True)
        preferences_update = values.pop("preferences", None)

        if preferences_update is not None:
            preferences = _deep_merge(
                profile.preferences.model_dump(),
                preferences_update,
            )
            values["preferences"] = UserPreferences.model_validate(preferences)

        values["updated_at"] = datetime.now(timezone.utc)
        updated = profile.model_copy(update=values)
        await asyncio.to_thread(self.repository.save, updated)
        return updated

    async def update_avatar(self, user: FirebaseUser, avatar_url: str) -> Profile:
        profile = await self.get_or_create(user)
        updated = profile.model_copy(
            update={
                "avatar_url": avatar_url,
                "updated_at": datetime.now(timezone.utc),
            }
        )
        await asyncio.to_thread(self.repository.save, updated)
        return updated
