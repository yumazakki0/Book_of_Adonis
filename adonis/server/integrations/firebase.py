import json
from functools import lru_cache

import firebase_admin
from firebase_admin import auth, credentials
from firebase_admin.exceptions import FirebaseError
from pydantic import BaseModel

from server.config import Settings, get_settings
from server.core.errors import FirebaseUnavailableError, InvalidTokenError


class FirebaseUser(BaseModel):
    uid: str
    email: str | None = None
    display_name: str | None = None
    picture: str | None = None
    email_verified: bool = False


def _build_credentials(settings: Settings) -> credentials.Certificate | None:
    if settings.firebase_service_account_json:
        payload = json.loads(settings.firebase_service_account_json)
        return credentials.Certificate(payload)
    if settings.firebase_service_account_path:
        return credentials.Certificate(str(settings.firebase_service_account_path))
    return None


def get_firebase_app(settings: Settings | None = None) -> firebase_admin.App:
    settings = settings or get_settings()
    if firebase_admin._apps:
        return firebase_admin.get_app()

    options = {"projectId": settings.firebase_project_id}
    if settings.firebase_storage_bucket:
        options["storageBucket"] = settings.firebase_storage_bucket

    credential = _build_credentials(settings)
    try:
        return firebase_admin.initialize_app(credential, options)
    except (ValueError, FirebaseError) as error:
        raise FirebaseUnavailableError() from error


class FirebaseAuthVerifier:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    async def verify(self, token: str) -> FirebaseUser:
        try:
            app = get_firebase_app(self.settings)
            decoded = auth.verify_id_token(token, app=app, check_revoked=False)
            return FirebaseUser(
                uid=decoded["uid"],
                email=decoded.get("email"),
                display_name=decoded.get("name"),
                picture=decoded.get("picture"),
                email_verified=decoded.get("email_verified", False),
            )
        except (auth.InvalidIdTokenError, auth.ExpiredIdTokenError, auth.RevokedIdTokenError):
            raise InvalidTokenError()
        except (auth.UserDisabledError, FirebaseError, ValueError) as error:
            raise FirebaseUnavailableError() from error


@lru_cache
def get_firebase_auth_verifier() -> FirebaseAuthVerifier:
    return FirebaseAuthVerifier(get_settings())
