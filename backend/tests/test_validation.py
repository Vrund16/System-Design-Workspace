"""Tests for Module 10 (`POST /api/validate` deterministic rules)."""

from fastapi.testclient import TestClient

from app.main import create_app

client = TestClient(create_app())


def test_validate_empty_architecture_returns_info_finding() -> None:
    resp = client.post(
        "/api/validate",
        json={
            "architecture_json": {
                "schema_version": 1,
                "nodes": [],
                "edges": [],
                "canvas_settings": {},
            }
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["valid"] is True
    assert body["summary"]["total"] == 1
    assert body["findings"][0]["rule_id"] == "ARCH-001"


def test_validate_detects_direct_client_to_database_error() -> None:
    resp = client.post(
        "/api/validate",
        json={
            "architecture_json": {
                "schema_version": 1,
                "nodes": [
                    {
                        "id": "node-001",
                        "type": "frontend",
                        "category": "Frontend",
                        "name": "React SPA",
                        "technology": "React",
                        "position": {"x": 100, "y": 100},
                    },
                    {
                        "id": "node-002",
                        "type": "database",
                        "category": "Data",
                        "name": "Primary DB",
                        "technology": "PostgreSQL",
                        "position": {"x": 400, "y": 100},
                    },
                ],
                "edges": [
                    {
                        "id": "edge-001",
                        "source": "node-001",
                        "target": "node-002",
                        "label": "SQL",
                        "type": "sql",
                    }
                ],
                "canvas_settings": {},
            }
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["valid"] is False
    assert body["summary"]["errors"] == 1
    rule_ids = [f["rule_id"] for f in body["findings"]]
    assert "ARCH-003" in rule_ids


def test_validate_detects_disconnected_nodes_and_dependency_cycles() -> None:
    resp = client.post(
        "/api/validate",
        json={
            "architecture_json": {
                "schema_version": 1,
                "nodes": [
                    {
                        "id": "node-001",
                        "type": "service",
                        "category": "Compute",
                        "name": "Service A",
                        "technology": "FastAPI",
                        "position": {"x": 100, "y": 100},
                    },
                    {
                        "id": "node-002",
                        "type": "service",
                        "category": "Compute",
                        "name": "Service B",
                        "technology": "Go",
                        "position": {"x": 300, "y": 100},
                    },
                    {
                        "id": "node-003",
                        "type": "service",
                        "category": "Compute",
                        "name": "Orphan Worker",
                        "technology": "Python",
                        "position": {"x": 500, "y": 100},
                    },
                ],
                "edges": [
                    {"id": "edge-001", "source": "node-001", "target": "node-002"},
                    {"id": "edge-002", "source": "node-002", "target": "node-001"},
                ],
                "canvas_settings": {},
            }
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["valid"] is True
    rule_ids = {f["rule_id"] for f in body["findings"]}
    assert "ARCH-002" in rule_ids  # Orphan Worker
    assert "ARCH-004" in rule_ids  # Cycle between Service A <-> Service B


def test_validate_clean_layered_architecture_has_zero_errors_or_warnings() -> None:
    resp = client.post(
        "/api/validate",
        json={
            "architecture_json": {
                "schema_version": 1,
                "nodes": [
                    {
                        "id": "node-001",
                        "type": "frontend",
                        "category": "Frontend",
                        "name": "Web Client",
                        "technology": "React",
                        "position": {"x": 100, "y": 100},
                    },
                    {
                        "id": "node-002",
                        "type": "service",
                        "category": "Compute",
                        "name": "Core API",
                        "technology": "FastAPI",
                        "position": {"x": 320, "y": 100},
                    },
                    {
                        "id": "node-003",
                        "type": "database",
                        "category": "Data",
                        "name": "App DB",
                        "technology": "PostgreSQL",
                        "position": {"x": 540, "y": 100},
                    },
                ],
                "edges": [
                    {"id": "edge-001", "source": "node-001", "target": "node-002"},
                    {"id": "edge-002", "source": "node-002", "target": "node-003"},
                ],
                "canvas_settings": {},
            }
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["valid"] is True
    assert body["summary"] == {"total": 0, "errors": 0, "warnings": 0, "info": 0}