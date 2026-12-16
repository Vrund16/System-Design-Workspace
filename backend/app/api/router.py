"""Top-level API router aggregating all versioned/unversioned `/api` routes."""

from fastapi import APIRouter

from app.api import catalog, health, projects, validation

api_router = APIRouter(prefix="/api")
api_router.include_router(health.router)
api_router.include_router(projects.router)
api_router.include_router(catalog.router)
api_router.include_router(validation.router)