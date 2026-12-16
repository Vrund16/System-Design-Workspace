"""API integration tests for `/api/projects` endpoints."""

from pathlib import Path
import time

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.repositories.project_repository import JsonFileProjectRepository


def _create_test_client(tmp_path: Path) -> TestClient:
    repo = JsonFileProjectRepository(tmp_path / "projects.json")
    app = create_app(Settings(env="test"), project_repository=repo)
    return TestClient(app)


def test_projects_crud_lifecycle(tmp_path: Path) -> None:
    client = _create_test_client(tmp_path)

    empty_resp = client.get("/api/projects")
    assert empty_resp.status_code == 200
    assert empty_resp.json() == {"projects": []}

    create_resp = client.post(
        "/api/projects",
        json={"name": "E-Commerce Platform", "description": "Core web and API"},
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    project_id = created["id"]
    assert created["name"] == "E-Commerce Platform"
    assert created["description"] == "Core web and API"
    assert created["architecture_json"] == {
        "schema_version": 1,
        "nodes": [],
        "edges": [],
        "canvas_settings": {},
    }

    time.sleep(0.01)
    second_resp = client.post("/api/projects", json={"name": "Analytics Pipeline"})
    assert second_resp.status_code == 201
    second_id = second_resp.json()["id"]

    # Second project is newer so appears first
    list_resp = client.get("/api/projects")
    assert list_resp.status_code == 200
    assert [p["id"] for p in list_resp.json()["projects"]] == [second_id, project_id]

    # Rename first project -> moves to top
    time.sleep(0.01)
    rename_resp = client.put(
        f"/api/projects/{project_id}",
        json={"name": "E-Commerce v2"},
    )
    assert rename_resp.status_code == 200
    assert rename_resp.json()["name"] == "E-Commerce v2"

    list_after_rename = client.get("/api/projects")
    assert [p["id"] for p in list_after_rename.json()["projects"]] == [
        project_id,
        second_id,
    ]

    # Get project detail
    get_resp = client.get(f"/api/projects/{project_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["name"] == "E-Commerce v2"

    # Delete project
    del_resp = client.delete(f"/api/projects/{project_id}")
    assert del_resp.status_code == 204

    missing_resp = client.get(f"/api/projects/{project_id}")
    assert missing_resp.status_code == 404
    assert missing_resp.json()["error"]["code"] == "project_not_found"


def test_projects_validation_and_not_found_errors(tmp_path: Path) -> None:
    client = _create_test_client(tmp_path)

    blank_name = client.post("/api/projects", json={"name": "   "})
    assert blank_name.status_code == 422
    assert blank_name.json()["error"]["code"] == "validation_error"

    missing_update = client.put("/api/projects/non-existent", json={"name": "Valid"})
    assert missing_update.status_code == 404
    assert missing_update.json()["error"]["code"] == "project_not_found"

    missing_delete = client.delete("/api/projects/non-existent")
    assert missing_delete.status_code == 404
    assert missing_delete.json()["error"]["code"] == "project_not_found"
