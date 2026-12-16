"""Tests for Module 8 (Canonical Model Invariants) and Module 9 (SQLAlchemy Persistence)."""

from pathlib import Path

from fastapi.testclient import TestClient
import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.db.models import Base
from app.db.session import build_engine, build_session_factory
from app.main import create_app
from app.repositories.sqlalchemy_repository import SqlAlchemyProjectRepository
from app.schemas.project import ArchitectureDocument


def test_architecture_document_rejects_duplicate_node_ids() -> None:
    with pytest.raises(ValidationError, match="Duplicate node id"):
        ArchitectureDocument(
            schema_version=1,
            nodes=[
                {
                    "id": "node-001",
                    "type": "service",
                    "category": "Compute",
                    "name": "API 1",
                    "position": {"x": 10, "y": 20},
                },
                {
                    "id": "node-001",
                    "type": "service",
                    "category": "Compute",
                    "name": "API 2",
                    "position": {"x": 50, "y": 60},
                },
            ],
            edges=[],
        )


def test_architecture_document_rejects_dangling_and_self_loop_edges() -> None:
    base_node = {
        "id": "node-001",
        "type": "service",
        "category": "Compute",
        "name": "API",
        "position": {"x": 100, "y": 100},
    }

    with pytest.raises(ValidationError, match="missing target node"):
        ArchitectureDocument(
            schema_version=1,
            nodes=[base_node],
            edges=[
                {
                    "id": "edge-001",
                    "source": "node-001",
                    "target": "node-999",
                }
            ],
        )

    with pytest.raises(ValidationError, match="cannot connect node"):
        ArchitectureDocument(
            schema_version=1,
            nodes=[base_node],
            edges=[
                {
                    "id": "edge-001",
                    "source": "node-001",
                    "target": "node-001",
                }
            ],
        )


def test_architecture_document_rejects_non_finite_positions() -> None:
    with pytest.raises(ValidationError, match="finite"):
        ArchitectureDocument(
            schema_version=1,
            nodes=[
                {
                    "id": "node-001",
                    "type": "service",
                    "category": "Compute",
                    "name": "API",
                    "position": {"x": float("nan"), "y": 100},
                }
            ],
        )


def test_sqlalchemy_repository_full_api_crud_and_reload(tmp_path: Path) -> None:
    db_path = tmp_path / "aew_test.db"
    db_url = f"sqlite:///{db_path.as_posix()}"

    engine = build_engine(db_url)
    Base.metadata.create_all(engine)
    repo = SqlAlchemyProjectRepository(build_session_factory(engine))

    app = create_app(
        settings=Settings(database_url=db_url),
        project_repository=repo,
    )
    client = TestClient(app)

    # Create project
    created = client.post(
        "/api/projects",
        json={"name": "DB Backed System", "description": "SQLAlchemy test"},
    )
    assert created.status_code == 201
    project_id = created.json()["id"]

    # Update with valid canonical graph
    valid_doc = {
        "schema_version": 1,
        "nodes": [
            {
                "id": "node-001",
                "type": "service",
                "category": "Compute",
                "name": "Orders API",
                "technology": "FastAPI",
                "description": "",
                "position": {"x": 120, "y": 140},
                "properties": {"port": "8000"},
            },
            {
                "id": "node-002",
                "type": "database",
                "category": "Data",
                "name": "Orders DB",
                "technology": "PostgreSQL",
                "description": "",
                "position": {"x": 420, "y": 140},
                "properties": {},
            },
        ],
        "edges": [
            {
                "id": "edge-001",
                "source": "node-001",
                "target": "node-002",
                "label": "SQL",
                "type": "sql",
                "properties": {},
            }
        ],
        "canvas_settings": {},
    }

    updated = client.put(
        f"/api/projects/{project_id}",
        json={"architecture_json": valid_doc},
    )
    assert updated.status_code == 200
    assert len(updated.json()["architecture_json"]["nodes"]) == 2
    assert len(updated.json()["architecture_json"]["edges"]) == 1

    # Invalid update is rejected with 422 and leaves stored state intact
    bad_update = client.put(
        f"/api/projects/{project_id}",
        json={
            "architecture_json": {
                "schema_version": 1,
                "nodes": [],
                "edges": [
                    {"id": "edge-001", "source": "a", "target": "b"}
                ],
                "canvas_settings": {},
            }
        },
    )
    assert bad_update.status_code == 422

    # Fresh app/session instance reads persisted graph cleanly
    reloaded_repo = SqlAlchemyProjectRepository(build_session_factory(engine))
    reloaded_app = create_app(
        settings=Settings(database_url=db_url),
        project_repository=reloaded_repo,
    )
    reloaded_client = TestClient(reloaded_app)
    fetched = reloaded_client.get(f"/api/projects/{project_id}")
    assert fetched.status_code == 200
    assert fetched.json()["architecture_json"]["nodes"][0]["name"] == "Orders API"
    assert fetched.json()["architecture_json"]["edges"][0]["id"] == "edge-001"