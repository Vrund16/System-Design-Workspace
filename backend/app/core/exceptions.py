"""Application-level domain exceptions mapped to consistent HTTP responses."""


class AppError(Exception):
    """Base error raised by service/repository layers."""

    def __init__(self, message: str, *, code: str = "app_error", status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code


class NotFoundError(AppError):
    """Raised when a requested entity does not exist."""

    def __init__(self, message: str, *, code: str = "not_found") -> None:
        super().__init__(message, code=code, status_code=404)


class ValidationError(AppError):
    """Raised when domain or model validation fails."""

    def __init__(self, message: str, *, code: str = "validation_error") -> None:
        super().__init__(message, code=code, status_code=422)
