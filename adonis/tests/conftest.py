from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from server.api.dependencies import (
    get_avatar_storage,
    get_profile_service,
    require_firebase_user,
)
from server.app import app
from server.integrations.firebase import FirebaseUser
from server.integrations.storage import LocalAvatarStorage
from server.repositories.profile_repository import SqliteProfileRepository
from server.services.profile_service import ProfileService


@pytest.fixture
def test_client(tmp_path: Path) -> TestClient:
    repository = SqliteProfileRepository(tmp_path / "profiles.db")
    storage = LocalAvatarStorage(tmp_path / "avatars")
    service = ProfileService(repository)
    user = FirebaseUser(
        uid="test-user",
        email="tripulante@example.com",
        display_name="Tripulante",
        email_verified=True,
    )

    app.dependency_overrides[require_firebase_user] = lambda: user
    app.dependency_overrides[get_profile_service] = lambda: service
    app.dependency_overrides[get_avatar_storage] = lambda: storage

    with TestClient(app) as client:
        yield client

    app.dependency_overrides.clear()
