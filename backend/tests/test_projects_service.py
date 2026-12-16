"""Unit tests for ProjectService and JsonFileProjectRepository (without HTTP)."""

from pathlib import Path
import time

import pytest

from app.core.exceptions import NotFoundError
from app.repositories.project_repository import JsonFileProjectRepository
from app.schemas.project import ProjectCreateRequest, ProjectUpdateRequest
from app.services.project_service import ProjectService


def test_service_crud_ordering_and_persistence_across_reload(tmp_path: Path) -> None:
    db_file = tmp_path / "projects.json"
    repo = JsonFileProjectRepository(db_file)
    service = ProjectService(repo)

    first = service.create_project(
        ProjectCreateRequest(name="  Payments Core  ", description="  Ledger API  ")
    )
    time.sleep(0.01)
    second = service.create_project(ProjectCreateRequest(name="Checkout UI"))

    assert first.name == "Payments Core"
    assert first.description == "Ledger API"
    assert first.architecture_json == {
        "schema_version": 1,
        "nodes": [],
        "edges": [],
        "canvas_settings": {},
    }

    # Most recently created/updated comes first
    listed = service.list_projects()
    assert [p.id for p in listed] == [second.id, first.id]

    # Updating first moves it to the top and preserves created_at + project isolation
    time.sleep(0.01)
    updated_first = service.update_project(
        first.id,
        ProjectUpdateRequest(name="Payments v2"),
    )
    assert updated_first.name == "Payments v2"
    assert updated_first.created_at == first.created_at
    assert updated_first.updated_at > first.updated_at

    # Reload via a brand new repository instance to verify disk persistence
    reloaded_service = ProjectService(JsonFileProjectRepository(db_file))
    reloaded_list = reloaded_service.list_projects()
    assert [p.id for p in reloaded_list] == [first.id, second.id]
    assert reloaded_service.get_project(second.id).name == "Checkout UI"

    # Mutating returned architecture dict does not corrupt stored state
    fetched = reloaded_service.get_project(first.id)
    fetched.architecture_json["nodes"].append({"id": "mutated"})
    assert reloaded_service.get_project(first.id).architecture_json["nodes"] == []

    # Delete removes only the target project
    reloaded_service.delete_project(first.id)
    assert [p.id for p in reloaded_service.list_projects()] == [second.id]

    with pytest.raises(NotFoundError):
        reloaded_service.get_project(first.id)

    with pytest.raises(NotFoundError):
        reloaded_service.delete_project("missing-id")
