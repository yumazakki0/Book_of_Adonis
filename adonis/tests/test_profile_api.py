def test_profile_is_created_and_updated(test_client) -> None:
    response = test_client.get("/api/profile")
    assert response.status_code == 200
    assert response.json()["display_name"] == "Tripulante"

    response = test_client.put(
        "/api/profile",
        json={
            "display_name": "Aoi",
            "bio": "Exploradora de Stellia",
            "preferences": {"theme": "light", "accent": "violet"},
        },
    )
    assert response.status_code == 200
    profile = response.json()
    assert profile["display_name"] == "Aoi"
    assert profile["preferences"]["theme"] == "light"
    assert profile["preferences"]["accent"] == "violet"


def test_preferences_patch_preserves_existing_values(test_client) -> None:
    test_client.put(
        "/api/profile",
        json={
            "display_name": "Aoi",
            "preferences": {
                "theme": "dark",
                "notifications": {"email_updates": True},
            },
        },
    )

    response = test_client.patch(
        "/api/profile",
        json={
            "preferences": {
                "notifications": {"email_updates": False},
                "accessibility": {"large_text": True},
            }
        },
    )
    assert response.status_code == 200
    preferences = response.json()["preferences"]
    assert preferences["theme"] == "dark"
    assert preferences["notifications"]["email_updates"] is False
    assert preferences["notifications"]["new_content"] is True
    assert preferences["accessibility"]["large_text"] is True


def test_profile_rejects_invalid_changes(test_client) -> None:
    response = test_client.put("/api/profile", json={"display_name": "A"})
    assert response.status_code == 422

    response = test_client.put("/api/profile", json={})
    assert response.status_code == 422


def test_avatar_upload(test_client) -> None:
    response = test_client.post(
        "/api/profile/avatar",
        files={"file": ("avatar.png", b"\x89PNG\r\n\x1a\n", "image/png")},
    )
    assert response.status_code == 200
    assert response.json()["avatar_url"].startswith("/avatars/")


def test_avatar_upload_rejects_invalid_type(test_client) -> None:
    response = test_client.post(
        "/api/profile/avatar",
        files={"file": ("avatar.svg", b"<svg/>", "image/svg+xml")},
    )
    assert response.status_code == 400


def test_avatar_upload_rejects_spoofed_content(test_client) -> None:
    response = test_client.post(
        "/api/profile/avatar",
        files={"file": ("avatar.png", b"not-a-png", "image/png")},
    )
    assert response.status_code == 400
