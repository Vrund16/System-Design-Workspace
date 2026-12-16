"""Tests for the Catalog API endpoints."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_list_all_catalog_templates() -> None:
    response = client.get("/api/catalog/templates")
    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] == len(payload["templates"])
    assert payload["total"] >= 10
    first = payload["templates"][0]
    assert {"id", "type", "category", "name", "technology", "description", "icon"} <= set(
        first.keys()
    )


def test_filter_catalog_by_category_case_insensitive() -> None:
    response = client.get("/api/catalog/templates", params={"category": "compute"})
    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] > 0
    assert all(t["category"] == "Compute" for t in payload["templates"])


def test_search_catalog_by_query() -> None:
    response = client.get("/api/catalog/templates", params={"q": "postgres"})
    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] >= 1
    assert any(
        "postgres" in (item["name"] + " " + item["technology"] + " " + item["description"]).lower()
        for item in payload["templates"]
    )


def test_get_single_catalog_template() -> None:
    response = client.get("/api/catalog/templates/backend-service")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "backend-service"
    assert data["type"] == "service"
    assert data["category"] == "Compute"


def test_get_missing_catalog_template_returns_404() -> None:
    response = client.get("/api/catalog/templates/non-existent-template")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "http_error"