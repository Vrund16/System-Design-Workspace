"""Tests for the `/api/health` endpoint and baseline app configuration."""

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def test_health_endpoint_returns_ok() -> None:
    app = create_app(Settings(env="test", app_version="0.1.0"))
    client = TestClient(app)

    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "Architecture Engineering Workspace API",
        "version": "0.1.0",
        "environment": "test",
    }


def test_cors_allows_configured_origin_and_blocks_unknown_origin() -> None:
    app = create_app(Settings(cors_origins=["http://localhost:5173"]))
    client = TestClient(app)

    allowed = client.get("/api/health", headers={"Origin": "http://localhost:5173"})
    assert allowed.status_code == 200
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"

    disallowed = client.get("/api/health", headers={"Origin": "https://untrusted.example"})
    assert disallowed.status_code == 200
    assert "access-control-allow-origin" not in disallowed.headers
