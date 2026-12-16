"""Project repository interface and local JSON-file implementation."""

from copy import deepcopy
from dataclasses import dataclass
from datetime import datetime
import json
import os
from pathlib import Path
import tempfile
import threading
from typing import Any, Protocol


@dataclass(slots=True)
class ProjectRecord:
    """Internal persistence record mirroring the `projects` table schema."""

    id: str
    name: str
    description: str
    architecture_json: dict[str, Any]
    created_at: datetime
    updated_at: datetime
    owner_token: str = ""


class ProjectRepository(Protocol):
    """Persistence contract shared between local storage and PostgreSQL (Module 9)."""

    def list_projects(self, owner_token: str | None = None) -> list[ProjectRecord]:
        """Return stored projects (scoped to `owner_token` when provided)."""

    def get_project(
        self, project_id: str, owner_token: str | None = None
    ) -> ProjectRecord | None:
        """Return a single project by ID (and owner when provided), or None."""

    def create_project(self, record: ProjectRecord) -> ProjectRecord:
        """Persist a new project record."""

    def update_project(
        self, record: ProjectRecord, owner_token: str | None = None
    ) -> ProjectRecord | None:
        """Update an existing project record, returning None if missing/unauthorized."""

    def delete_project(
        self, project_id: str, owner_token: str | None = None
    ) -> bool:
        """Delete a project by ID (and owner when provided), returning True if deleted."""


def _matches_owner(record: ProjectRecord, owner_token: str | None) -> bool:
    if owner_token is None:
        return True
    return record.owner_token == owner_token


def _serialize_record(record: ProjectRecord) -> dict[str, Any]:
    return {
        "id": record.id,
        "owner_token": record.owner_token,
        "name": record.name,
        "description": record.description,
        "architecture_json": deepcopy(record.architecture_json),
        "created_at": record.created_at.isoformat(),
        "updated_at": record.updated_at.isoformat(),
    }


def _deserialize_record(raw: dict[str, Any]) -> ProjectRecord:
    return ProjectRecord(
        id=str(raw["id"]),
        owner_token=str(raw.get("owner_token", "")),
        name=str(raw["name"]),
        description=str(raw.get("description", "")),
        architecture_json=deepcopy(raw["architecture_json"]),
        created_at=datetime.fromisoformat(str(raw["created_at"])),
        updated_at=datetime.fromisoformat(str(raw["updated_at"])),
    )


def _clone_record(record: ProjectRecord) -> ProjectRecord:
    return ProjectRecord(
        id=record.id,
        owner_token=record.owner_token,
        name=record.name,
        description=record.description,
        architecture_json=deepcopy(record.architecture_json),
        created_at=record.created_at,
        updated_at=record.updated_at,
    )


class JsonFileProjectRepository:
    """Thread-safe local JSON-file implementation of `ProjectRepository`."""

    def __init__(self, file_path: Path) -> None:
        self._file_path = file_path
        self._lock = threading.Lock()

    def _read_all_unlocked(self) -> dict[str, ProjectRecord]:
        if not self._file_path.exists():
            return {}
        raw_text = self._file_path.read_text(encoding="utf-8").strip()
        if not raw_text:
            return {}
        payload = json.loads(raw_text)
        items = payload.get("projects", [])
        return {
            str(item["id"]): _deserialize_record(item)
            for item in items
        }

    def _write_all_unlocked(self, records: dict[str, ProjectRecord]) -> None:
        self._file_path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "projects": [_serialize_record(record) for record in records.values()]
        }
        fd, temp_name = tempfile.mkstemp(
            dir=str(self._file_path.parent),
            prefix=".projects-",
            suffix=".tmp",
        )
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                json.dump(payload, handle, indent=2)
            os.replace(temp_name, self._file_path)
        except Exception:
            if os.path.exists(temp_name):
                os.unlink(temp_name)
            raise

    def list_projects(self, owner_token: str | None = None) -> list[ProjectRecord]:
        with self._lock:
            records = self._read_all_unlocked()
            return [
                _clone_record(record)
                for record in records.values()
                if _matches_owner(record, owner_token)
            ]

    def get_project(
        self, project_id: str, owner_token: str | None = None
    ) -> ProjectRecord | None:
        with self._lock:
            records = self._read_all_unlocked()
            record = records.get(project_id)
            if record is None or not _matches_owner(record, owner_token):
                return None
            return _clone_record(record)

    def create_project(self, record: ProjectRecord) -> ProjectRecord:
        with self._lock:
            records = self._read_all_unlocked()
            stored = _clone_record(record)
            records[stored.id] = stored
            self._write_all_unlocked(records)
            return _clone_record(stored)

    def update_project(
        self, record: ProjectRecord, owner_token: str | None = None
    ) -> ProjectRecord | None:
        with self._lock:
            records = self._read_all_unlocked()
            existing = records.get(record.id)
            if existing is None or not _matches_owner(existing, owner_token):
                return None
            stored = _clone_record(record)
            stored.owner_token = existing.owner_token
            records[stored.id] = stored
            self._write_all_unlocked(records)
            return _clone_record(stored)

    def delete_project(
        self, project_id: str, owner_token: str | None = None
    ) -> bool:
        with self._lock:
            records = self._read_all_unlocked()
            existing = records.get(project_id)
            if existing is None or not _matches_owner(existing, owner_token):
                return False
            del records[project_id]
            self._write_all_unlocked(records)
            return True