from fastapi.testclient import TestClient

from server.app import app


def test_auth_me_requires_bearer_token() -> None:
    app.dependency_overrides.clear()
    with TestClient(app) as client:
        response = client.get("/api/auth/me")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "authentication_required"
