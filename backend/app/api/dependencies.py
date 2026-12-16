"""FastAPI dependency providers."""

from fastapi import Request

from app.services.project_service import ProjectService


def get_project_service(request: Request) -> ProjectService:
    """Resolve the application's ProjectService from app state."""
    return ProjectService(request.app.state.project_repository)
