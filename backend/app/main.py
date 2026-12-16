"""FastAPI application entrypoint and middleware configuration."""

import logging
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import api_router
from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.core.logging import configure_logging
from app.repositories.project_repository import (
    JsonFileProjectRepository,
    ProjectRepository,
)

logger = logging.getLogger(__name__)


def _error_response(status_code: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"error": {"code": code, "message": message}},
    )


def create_app(
    settings: Settings | None = None,
    project_repository: ProjectRepository | None = None,
) -> FastAPI:
    """Create and configure the AEW FastAPI application."""
    resolved_settings = settings or get_settings()
    configure_logging(resolved_settings.log_level)

    app = FastAPI(
        title=resolved_settings.app_name,
        version=resolved_settings.app_version,
    )

    if settings is not None:
        app.dependency_overrides[get_settings] = lambda: settings

    if project_repository is not None:
        app.state.project_repository = project_repository
    elif resolved_settings.database_url:
        from sqlalchemy import inspect, text

        from app.db.models import Base
        from app.db.session import build_engine, build_session_factory
        from app.repositories.sqlalchemy_repository import (
            SqlAlchemyProjectRepository,
        )

        engine = build_engine(resolved_settings.database_url)
        Base.metadata.create_all(engine)
        inspector = inspect(engine)
        if inspector.has_table("projects"):
            cols = {col["name"] for col in inspector.get_columns("projects")}
            if "owner_token" not in cols:
                with engine.begin() as conn:
                    conn.execute(
                        text(
                            "ALTER TABLE projects ADD COLUMN owner_token VARCHAR(128) NOT NULL DEFAULT ''"
                        )
                    )
        session_factory = build_session_factory(engine)
        app.state.db_engine = engine
        app.state.project_repository = SqlAlchemyProjectRepository(session_factory)
    else:
        app.state.project_repository = JsonFileProjectRepository(
            Path(resolved_settings.data_file_path)
        )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Accept", "X-Workspace-Token"],
    )

    @app.exception_handler(AppError)
    async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
        return _error_response(exc.status_code, exc.code, exc.message)

    @app.exception_handler(RequestValidationError)
    async def request_validation_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        errors = exc.errors()
        first_msg = "Invalid request payload."
        if errors:
            raw_msg = str(errors[0].get("msg", first_msg))
            first_msg = raw_msg.removeprefix("Value error, ").strip() or first_msg
        return _error_response(422, "validation_error", first_msg)

    @app.exception_handler(HTTPException)
    async def http_exception_handler(
        request: Request, exc: HTTPException
    ) -> JSONResponse:
        detail = exc.detail if isinstance(exc.detail, str) else "Request failed."
        return _error_response(exc.status_code, "http_error", detail)

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(
        request: Request, exc: Exception
    ) -> JSONResponse:
        """Return an actionable, non-leaking error envelope on unexpected server errors."""
        logger.exception(
            "Unhandled error while processing %s %s", request.method, request.url.path
        )
        return _error_response(
            500,
            "internal_server_error",
            "An unexpected server error occurred. Please try again.",
        )

    app.include_router(api_router)
    return app


app = create_app()