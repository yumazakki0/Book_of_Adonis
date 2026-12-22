from datetime import datetime, timezone
from typing import Literal
from urllib.parse import urlparse

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


Theme = Literal["stellia", "dark", "light"]
Accent = Literal["teal", "blue", "violet", "gold"]
Density = Literal["comfortable", "compact"]
AvatarStyle = Literal["initials", "orb", "star"]


class NotificationPreferences(BaseModel):
    email_updates: bool = True
    new_content: bool = True
    community: bool = False


class PrivacyPreferences(BaseModel):
    public_profile: bool = False
    show_activity: bool = False


class AccessibilityPreferences(BaseModel):
    reduce_motion: bool = False
    high_contrast: bool = False
    large_text: bool = False


class UserPreferences(BaseModel):
    theme: Theme = "stellia"
    accent: Accent = "teal"
    density: Density = "comfortable"
    notifications: NotificationPreferences = Field(default_factory=NotificationPreferences)
    privacy: PrivacyPreferences = Field(default_factory=PrivacyPreferences)
    accessibility: AccessibilityPreferences = Field(default_factory=AccessibilityPreferences)


class NotificationPreferencesUpdate(BaseModel):
    email_updates: bool | None = None
    new_content: bool | None = None
    community: bool | None = None


class PrivacyPreferencesUpdate(BaseModel):
    public_profile: bool | None = None
    show_activity: bool | None = None


class AccessibilityPreferencesUpdate(BaseModel):
    reduce_motion: bool | None = None
    high_contrast: bool | None = None
    large_text: bool | None = None


class PreferencesUpdate(BaseModel):
    theme: Theme | None = None
    accent: Accent | None = None
    density: Density | None = None
    notifications: NotificationPreferencesUpdate | None = None
    privacy: PrivacyPreferencesUpdate | None = None
    accessibility: AccessibilityPreferencesUpdate | None = None


class ProfileUpdate(BaseModel):
    display_name: str | None = Field(default=None, min_length=2, max_length=60)
    bio: str | None = Field(default=None, max_length=280)
    avatar_url: str | None = None
    avatar_style: AvatarStyle | None = None
    locale: str | None = Field(default=None, min_length=2, max_length=10)
    preferences: PreferencesUpdate | None = None

    @field_validator("display_name", "bio")
    @classmethod
    def strip_text(cls, value: str | None) -> str | None:
        stripped = value.strip() if value is not None else None
        if stripped == "":
            raise ValueError("O texto não pode ficar vazio.")
        return stripped

    @field_validator("avatar_url")
    @classmethod
    def validate_avatar_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        parsed = urlparse(value)
        if value.startswith("/") or parsed.scheme in {"http", "https"}:
            return value
        raise ValueError("A foto deve usar uma URL http(s) ou um caminho local.")

    @model_validator(mode="after")
    def require_change(self) -> "ProfileUpdate":
        if not self.model_fields_set:
            raise ValueError("Informe pelo menos uma alteração.")
        return self


class Profile(BaseModel):
    model_config = ConfigDict(extra="forbid")

    uid: str
    display_name: str
    bio: str = ""
    avatar_url: str | None = None
    avatar_style: AvatarStyle = "initials"
    locale: str = "pt-BR"
    preferences: UserPreferences = Field(default_factory=UserPreferences)
    created_at: datetime
    updated_at: datetime

    @classmethod
    def create_default(cls, uid: str, display_name: str, avatar_url: str | None) -> "Profile":
        now = datetime.now(timezone.utc)
        return cls(
            uid=uid,
            display_name=display_name,
            avatar_url=avatar_url,
            created_at=now,
            updated_at=now,
        )
