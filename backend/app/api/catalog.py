"""Catalog API — exposes the static component template registry."""

from __future__ import annotations

from fastapi import APIRouter, Query

from app.schemas.catalog import CatalogListResponse, CatalogTemplateResponse
from app.services.catalog_registry import CATALOG

router = APIRouter(prefix="/catalog", tags=["catalog"])


@router.get(
    "/templates",
    response_model=CatalogListResponse,
    summary="List all catalog templates",
    description=(
        "Returns the full registry of architecture component templates. "
        "Optionally filter by category or search by name/technology substring."
    ),
)
def list_templates(
    category: str | None = Query(
        default=None,
        description="Filter by category name (case-insensitive exact match).",
    ),
    q: str | None = Query(
        default=None,
        description="Search substring matched against name and technology (case-insensitive).",
    ),
) -> CatalogListResponse:
    templates: list[CatalogTemplateResponse] = CATALOG

    if category:
        lower_cat = category.lower()
        templates = [t for t in templates if t.category.lower() == lower_cat]

    if q:
        lower_q = q.lower()
        templates = [
            t
            for t in templates
            if lower_q in t.name.lower() or lower_q in t.technology.lower()
        ]

    return CatalogListResponse(templates=templates, total=len(templates))


@router.get(
    "/templates/{template_id}",
    response_model=CatalogTemplateResponse,
    summary="Get a single catalog template by ID",
)
def get_template(template_id: str) -> CatalogTemplateResponse:
    for template in CATALOG:
        if template.id == template_id:
            return template
    from fastapi import HTTPException, status

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "TEMPLATE_NOT_FOUND", "message": f"No template with id '{template_id}'."},
    )
