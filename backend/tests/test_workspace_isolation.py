"""Tests verifying per-browser workspace isolation via X-Workspace-Token."""

from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def _build_client(tmp_path: Path) -> TestClient:
    settings = Settings(
        data_file_path=str(tmp_path / "isolated_projects.json"),
        database_url="",
    )
    return TestClient(create_app(settings=settings))


def test_workspace_tokens_isolate_projects_between_users(tmp_path: Path) -> None:
    client = _build_client(tmp_path)
    user_a = {"X-Workspace-Token": "user-a-token-1234567890"}
    user_b = {"X-Workspace-Token": "user-b-token-0987654321"}

    # User A creates a project
    create_res = client.post(
        "/api/projects",
        json={"name": "User A Secret Architecture", "description": "Private"},
        headers=user_a,
    )
    assert create_res.status_code == 201
    project_id = create_res.json()["id"]

    # User A sees their project
    list_a = client.get("/api/projects", headers=user_a).json()
    assert len(list_a["projects"]) == 1
    assert list_a["projects"][0]["id"] == project_id

    # User B sees an empty workspace
    list_b = client.get("/api/projects", headers=user_b).json()
    assert list_b["projects"] == []

    # User B gets 404 when trying to read, update, or delete User A's project
    assert client.get(f"/api/projects/{project_id}", headers=user_b).status_code == 404
    assert (
        client.put(
            f"/api/projects/{project_id}",
            json={"name": "Hacked"},
            headers=user_b,
        ).status_code
        == 404
    )
    assert client.delete(f"/api/projects/{project_id}", headers=user_b).status_code == 404

    # User A's project remains untouched
    get_a = client.get(f"/api/projects/{project_id}", headers=user_a)
    assert get_a.status_code == 200
    assert get_a.json()["name"] == "User A Secret Architecture"