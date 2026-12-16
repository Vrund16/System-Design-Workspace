"""Project CRUD orchestration service."""

from datetime import datetime, timezone
import uuid

from app.core.exceptions import NotFoundError
from app.repositories.project_repository import ProjectRecord, ProjectRepository
from app.schemas.project import (
    ArchitectureDocument,
    ProjectCreateRequest,
    ProjectUpdateRequest,
)


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class ProjectService:
    """Service managing project lifecycle and isolation invariants."""

    def __init__(self, repository: ProjectRepository) -> None:
        self._repository = repository

    def list_projects(self, owner_token: str | None = None) -> list[ProjectRecord]:
        """Return projects ordered by most recently updated first."""
        projects = self._repository.list_projects(owner_token=owner_token)
        return sorted(
            projects,
            key=lambda project: (project.updated_at, project.created_at, project.id),
            reverse=True,
        )

    def create_project(
        self,
        payload: ProjectCreateRequest,
        owner_token: str = "",
    ) -> ProjectRecord:
        """Create a new project with a canonical empty architecture document."""
        now = _utc_now()
        default_doc = ArchitectureDocument().model_dump()
        record = ProjectRecord(
            id=str(uuid.uuid4()),
            owner_token=owner_token,
            name=payload.name,
            description=payload.description,
            architecture_json=default_doc,
            created_at=now,
            updated_at=now,
        )
        return self._repository.create_project(record)

    def get_project(
        self,
        project_id: str,
        owner_token: str | None = None,
    ) -> ProjectRecord:
        """Fetch a single project or raise NotFoundError."""
        record = self._repository.get_project(project_id, owner_token=owner_token)
        if record is None:
            raise NotFoundError(
                f"Project '{project_id}' was not found.",
                code="project_not_found",
            )
        return record

    def update_project(
        self,
        project_id: str,
        payload: ProjectUpdateRequest,
        owner_token: str | None = None,
    ) -> ProjectRecord:
        """Update project metadata and/or architecture document and refresh updated_at."""
        existing = self.get_project(project_id, owner_token=owner_token)
        updated_record = ProjectRecord(
            id=existing.id,
            owner_token=existing.owner_token,
            name=payload.name if payload.name is not None else existing.name,
            description=(
                payload.description
                if payload.description is not None
                else existing.description
            ),
            architecture_json=(
                payload.architecture_json.model_dump()
                if payload.architecture_json is not None
                else existing.architecture_json
            ),
            created_at=existing.created_at,
            updated_at=_utc_now(),
        )
        saved = self._repository.update_project(
            updated_record, owner_token=owner_token
        )
        if saved is None:
            raise NotFoundError(
                f"Project '{project_id}' was not found.",
                code="project_not_found",
            )
        return saved

    def delete_project(
        self,
        project_id: str,
        owner_token: str | None = None,
    ) -> None:
        """Delete a project by ID or raise NotFoundError."""
        deleted = self._repository.delete_project(
            project_id, owner_token=owner_token
        )
        if not deleted:
            raise NotFoundError(
                f"Project '{project_id}' was not found.",
                code="project_not_found",
            )