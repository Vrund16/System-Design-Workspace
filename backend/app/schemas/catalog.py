"""Pydantic schemas for the Catalog API."""

from __future__ import annotations

from pydantic import BaseModel, Field


class CatalogTemplateResponse(BaseModel):
    """A single architecture component template from the catalog."""

    id: str = Field(..., description="Unique template identifier, e.g. 'backend-service'")
    type: str = Field(..., description="Node type key used in the architecture document")
    category: str = Field(..., description="High-level grouping, e.g. 'Compute'")
    name: str = Field(..., description="Human-readable display name")
    technology: str = Field(..., description="Default technology hint, e.g. 'FastAPI'")
    description: str = Field(..., description="Short description of the component's role")
    icon: str = Field(..., description="Emoji or short icon token for the component")


class CatalogListResponse(BaseModel):
    """Paginated list of catalog templates."""

    templates: list[CatalogTemplateResponse]
    total: int
