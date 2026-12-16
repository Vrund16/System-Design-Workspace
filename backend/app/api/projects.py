"""Project CRUD HTTP endpoints."""

from fastapi import APIRouter, Depends, Header, Response, status

from app.api.dependencies import get_project_service
from app.repositories.project_repository import ProjectRecord
from app.schemas.project import (
    ArchitectureDocument,
    ProjectCreateRequest,
    ProjectDetailResponse,
    ProjectListResponse,
    ProjectSummaryResponse,
    ProjectUpdateRequest,
)
from app.services.project_service import ProjectService

router = APIRouter(prefix="/projects", tags=["projects"])


def _normalize_workspace_token(
    x_workspace_token: str | None = Header(default=None, alias="X-Workspace-Token"),
) -> str:
    if not x_workspace_token:
        return ""
    return x_workspace_token.strip()[:128]


def _to_summary(record: ProjectRecord) -> ProjectSummaryResponse:
    doc = record.architecture_json
    return ProjectSummaryResponse(
        id=record.id,
        name=record.name,
        description=record.description,
        node_count=len(doc.get("nodes", [])),
        edge_count=len(doc.get("edges", [])),
        created_at=record.created_at,
        updated_at=record.updated_at,
    )


def _to_detail(record: ProjectRecord) -> ProjectDetailResponse:
    return ProjectDetailResponse(
        id=record.id,
        name=record.name,
        description=record.description,
        architecture_json=ArchitectureDocument.model_validate(record.architecture_json),
        created_at=record.created_at,
        updated_at=record.updated_at,
    )


@router.get("", response_model=ProjectListResponse, summary="List projects")
def list_projects(
    owner_token: str = Depends(_normalize_workspace_token),
    service: ProjectService = Depends(get_project_service),
) -> ProjectListResponse:
    records = service.list_projects(owner_token=owner_token)
    return ProjectListResponse(projects=[_to_summary(record) for record in records])


@router.post(
    "",
    response_model=ProjectDetailResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create project",
)
def create_project(
    payload: ProjectCreateRequest,
    owner_token: str = Depends(_normalize_workspace_token),
    service: ProjectService = Depends(get_project_service),
) -> ProjectDetailResponse:
    record = service.create_project(payload, owner_token=owner_token)
    return _to_detail(record)


@router.get("/{project_id}", response_model=ProjectDetailResponse, summary="Get project")
def get_project(
    project_id: str,
    owner_token: str = Depends(_normalize_workspace_token),
    service: ProjectService = Depends(get_project_service),
) -> ProjectDetailResponse:
    record = service.get_project(project_id, owner_token=owner_token)
    return _to_detail(record)


@router.put("/{project_id}", response_model=ProjectDetailResponse, summary="Update project")
def update_project(
    project_id: str,
    payload: ProjectUpdateRequest,
    owner_token: str = Depends(_normalize_workspace_token),
    service: ProjectService = Depends(get_project_service),
) -> ProjectDetailResponse:
    record = service.update_project(project_id, payload, owner_token=owner_token)
    return _to_detail(record)


@router.delete(
    "/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete project",
)
def delete_project(
    project_id: str,
    owner_token: str = Depends(_normalize_workspace_token),
    service: ProjectService = Depends(get_project_service),
) -> Response:
    service.delete_project(project_id, owner_token=owner_token)
    return Response(status_code=status.HTTP_204_NO_CONTENT)