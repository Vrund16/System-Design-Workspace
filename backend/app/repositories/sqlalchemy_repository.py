"""SQLAlchemy implementation of `ProjectRepository` (PostgreSQL / SQLite)."""

from copy import deepcopy
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.db.models import ProjectModel
from app.repositories.project_repository import ProjectRecord


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _to_record(model: ProjectModel) -> ProjectRecord:
    return ProjectRecord(
        id=model.id,
        owner_token=model.owner_token or "",
        name=model.name,
        description=model.description,
        architecture_json=deepcopy(model.architecture_json),
        created_at=_ensure_utc(model.created_at),
        updated_at=_ensure_utc(model.updated_at),
    )


class SqlAlchemyProjectRepository:
    """Database-backed `ProjectRepository` using SQLAlchemy 2.0 sessions."""

    def __init__(self, session_factory: sessionmaker[Session]) -> None:
        self._session_factory = session_factory

    def list_projects(self, owner_token: str | None = None) -> list[ProjectRecord]:
        with self._session_factory() as session:
            stmt = select(ProjectModel)
            if owner_token is not None:
                stmt = stmt.where(ProjectModel.owner_token == owner_token)
            rows = session.scalars(stmt).all()
            return [_to_record(row) for row in rows]

    def get_project(
        self, project_id: str, owner_token: str | None = None
    ) -> ProjectRecord | None:
        with self._session_factory() as session:
            row = session.get(ProjectModel, project_id)
            if row is None:
                return None
            if owner_token is not None and (row.owner_token or "") != owner_token:
                return None
            return _to_record(row)

    def create_project(self, record: ProjectRecord) -> ProjectRecord:
        with self._session_factory() as session:
            model = ProjectModel(
                id=record.id,
                owner_token=record.owner_token or "",
                name=record.name,
                description=record.description,
                architecture_json=deepcopy(record.architecture_json),
                created_at=_ensure_utc(record.created_at),
                updated_at=_ensure_utc(record.updated_at),
            )
            session.add(model)
            session.commit()
            session.refresh(model)
            return _to_record(model)

    def update_project(
        self, record: ProjectRecord, owner_token: str | None = None
    ) -> ProjectRecord | None:
        with self._session_factory() as session:
            model = session.get(ProjectModel, record.id)
            if model is None:
                return None
            if owner_token is not None and (model.owner_token or "") != owner_token:
                return None
            model.name = record.name
            model.description = record.description
            model.architecture_json = deepcopy(record.architecture_json)
            model.updated_at = _ensure_utc(record.updated_at)
            session.commit()
            session.refresh(model)
            return _to_record(model)

    def delete_project(
        self, project_id: str, owner_token: str | None = None
    ) -> bool:
        with self._session_factory() as session:
            model = session.get(ProjectModel, project_id)
            if model is None:
                return False
            if owner_token is not None and (model.owner_token or "") != owner_token:
                return False
            session.delete(model)
            session.commit()
            return True