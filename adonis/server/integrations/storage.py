import hashlib
import re
from pathlib import Path
from typing import Protocol

from firebase_admin import storage
from google.cloud.exceptions import GoogleCloudError

from server.config import Settings
from server.core.errors import InvalidInputError, StorageUnavailableError
from server.integrations.firebase import get_firebase_app


class AvatarStorage(Protocol):
    def save(self, uid: str, content: bytes, content_type: str) -> str: ...


def _validate_image(content: bytes, content_type: str) -> None:
    signatures = {
        "image/jpeg": (b"\xff\xd8\xff",),
        "image/png": (b"\x89PNG\r\n\x1a\n",),
        "image/webp": (b"RIFF",),
    }
    if content_type not in signatures or not content.startswith(signatures[content_type]):
        raise InvalidInputError("O conteúdo enviado não é uma imagem válida.")
    if content_type == "image/webp" and content[8:12] != b"WEBP":
        raise InvalidInputError("O conteúdo enviado não é uma imagem WebP válida.")


class LocalAvatarStorage:
    def __init__(self, directory: Path) -> None:
        self.directory = directory
        self.directory.mkdir(parents=True, exist_ok=True)

    def save(self, uid: str, content: bytes, content_type: str) -> str:
        _validate_image(content, content_type)
        extension = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
        }.get(content_type)
        if extension is None:
            raise InvalidInputError("Formato de imagem não suportado.")

        safe_uid = hashlib.sha256(uid.encode("utf-8")).hexdigest()
        destination = self.directory / f"{safe_uid}.{extension}"
        temporary = destination.with_suffix(".tmp")
        temporary.write_bytes(content)
        temporary.replace(destination)
        return f"/avatars/{destination.name}"


class FirebaseAvatarStorage:
    def __init__(self, settings: Settings) -> None:
        self.app = get_firebase_app(settings)
        self.bucket = storage.bucket(app=self.app)

    def save(self, uid: str, content: bytes, content_type: str) -> str:
        _validate_image(content, content_type)
        extension = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
        }.get(content_type)
        if extension is None:
            raise InvalidInputError("Formato de imagem não suportado.")

        safe_uid = re.sub(r"[^a-zA-Z0-9_-]", "_", uid)
        blob = self.bucket.blob(f"avatars/{safe_uid}.{extension}")
        try:
            blob.upload_from_string(content, content_type=content_type)
            blob.make_public()
            return blob.public_url
        except (GoogleCloudError, ValueError) as error:
            raise StorageUnavailableError() from error


def create_avatar_storage(settings: Settings) -> AvatarStorage:
    if settings.avatar_storage == "firebase":
        return FirebaseAvatarStorage(settings)
    return LocalAvatarStorage(settings.avatar_local_dir)
