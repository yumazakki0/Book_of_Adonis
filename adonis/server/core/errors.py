from dataclasses import dataclass


@dataclass
class AppError(Exception):
    message: str
    status_code: int = 400
    code: str = "application_error"

    def __str__(self) -> str:
        return self.message


class AuthenticationError(AppError):
    def __init__(self, message: str = "Autenticação necessária.") -> None:
        super().__init__(message=message, status_code=401, code="authentication_required")


class InvalidTokenError(AppError):
    def __init__(self) -> None:
        super().__init__(
            message="Sessão inválida ou expirada.",
            status_code=401,
            code="invalid_token",
        )


class FirebaseUnavailableError(AppError):
    def __init__(self) -> None:
        super().__init__(
            message="Serviço de autenticação temporariamente indisponível.",
            status_code=503,
            code="firebase_unavailable",
        )


class InvalidInputError(AppError):
    def __init__(self, message: str) -> None:
        super().__init__(message=message, status_code=400, code="invalid_input")


class StorageUnavailableError(AppError):
    def __init__(self) -> None:
        super().__init__(
            message="Armazenamento temporariamente indisponível.",
            status_code=503,
            code="storage_unavailable",
        )
