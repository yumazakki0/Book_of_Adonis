from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    app_name: str = "ADONIS API"
    environment: Literal["development", "test", "production"] = "development"
    host: str = "0.0.0.0"
    port: int = 8000
    static_dir: Path = BASE_DIR / "public"
    cors_origins: list[str] = ["http://localhost:8000", "http://localhost:5173"]

    firebase_project_id: str = "adonis-book"
    firebase_service_account_json: str | None = None
    firebase_service_account_path: Path | None = None
    firebase_storage_bucket: str | None = None

    profile_storage: Literal["sqlite", "firestore"] = "sqlite"
    profile_sqlite_path: Path = BASE_DIR / "server" / "data" / "profiles.db"
    avatar_storage: Literal["local", "firebase"] = "local"
    avatar_local_dir: Path = BASE_DIR / "server" / "data" / "avatars"
    max_avatar_bytes: int = 2 * 1024 * 1024
    allowed_avatar_types: list[str] = ["image/jpeg", "image/png", "image/webp"]

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    def get_static_dir(self) -> Path:
        return self.static_dir.resolve()


@lru_cache
def get_settings() -> Settings:
    return Settings()
