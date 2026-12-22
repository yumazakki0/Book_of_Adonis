import json
import sqlite3
import threading
from pathlib import Path
from typing import Protocol

from firebase_admin import firestore

from server.config import Settings
from server.integrations.firebase import get_firebase_app
from server.models.profile import Profile


class ProfileRepository(Protocol):
    def get(self, uid: str) -> Profile | None: ...

    def save(self, profile: Profile) -> None: ...


class SqliteProfileRepository:
    def __init__(self, database_path: Path) -> None:
        self.database_path = database_path
        self.database_path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        with self._connect() as connection:
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS profiles (
                    uid TEXT PRIMARY KEY,
                    data TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )

    def _connect(self) -> sqlite3.Connection:
        return sqlite3.connect(self.database_path, timeout=10)

    def get(self, uid: str) -> Profile | None:
        with self._lock, self._connect() as connection:
            row = connection.execute(
                "SELECT data FROM profiles WHERE uid = ?",
                (uid,),
            ).fetchone()
        return Profile.model_validate_json(row[0]) if row else None

    def save(self, profile: Profile) -> None:
        payload = profile.model_dump_json()
        with self._lock, self._connect() as connection:
            connection.execute(
                """
                INSERT INTO profiles (uid, data, updated_at)
                VALUES (?, ?, ?)
                ON CONFLICT(uid) DO UPDATE SET
                    data = excluded.data,
                    updated_at = excluded.updated_at
                """,
                (profile.uid, payload, profile.updated_at.isoformat()),
            )


class FirestoreProfileRepository:
    def __init__(self, settings: Settings) -> None:
        self.app = get_firebase_app(settings)

    def get(self, uid: str) -> Profile | None:
        document = firestore.client(app=self.app).collection("profiles").document(uid).get()
        return Profile.model_validate(document.to_dict()) if document.exists else None

    def save(self, profile: Profile) -> None:
        payload = json.loads(profile.model_dump_json())
        firestore.client(app=self.app).collection("profiles").document(profile.uid).set(payload)


def create_profile_repository(settings: Settings) -> ProfileRepository:
    if settings.profile_storage == "firestore":
        return FirestoreProfileRepository(settings)
    return SqliteProfileRepository(settings.profile_sqlite_path)
