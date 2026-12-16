"""Pydantic schemas for project CRUD and canonical architecture document."""

from datetime import datetime
import math
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator, model_validator


def _normalize_project_name(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("Project name cannot be blank.")
    return cleaned


def _require_non_blank_id(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} cannot be blank.")
    return cleaned


class Position(BaseModel):
    """Finite 2D canvas coordinate."""

    x: float
    y: float

    @field_validator("x", "y")
    @classmethod
    def validate_finite(cls, value: float) -> float:
        if not math.isfinite(value):
            raise ValueError("Position coordinates must be finite numbers.")
        return value


class ArchitectureNode(BaseModel):
    """Canonical architecture component node."""

    id: str = Field(min_length=1, max_length=120)
    type: str = Field(min_length=1, max_length=80)
    category: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=160)
    technology: str = Field(default="", max_length=160)
    description: str = Field(default="", max_length=2000)
    position: Position
    properties: dict[str, Any] = Field(default_factory=dict)

    @field_validator("id")
    @classmethod
    def validate_id(cls, value: str) -> str:
        return _require_non_blank_id(value, "Node id")

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Node name cannot be blank.")
        return cleaned


class ArchitectureEdge(BaseModel):
    """Canonical directed connection between two distinct nodes."""

    id: str = Field(min_length=1, max_length=120)
    source: str = Field(min_length=1, max_length=120)
    target: str = Field(min_length=1, max_length=120)
    label: str = Field(default="", max_length=160)
    type: str = Field(default="http", min_length=1, max_length=80)
    properties: dict[str, Any] = Field(default_factory=dict)

    @field_validator("id")
    @classmethod
    def validate_id(cls, value: str) -> str:
        return _require_non_blank_id(value, "Edge id")

    @field_validator("source", "target")
    @classmethod
    def validate_endpoints(cls, value: str) -> str:
        return _require_non_blank_id(value, "Edge endpoint")

    @model_validator(mode="after")
    def validate_not_self_loop(self) -> "ArchitectureEdge":
        if self.source == self.target:
            raise ValueError(
                f"Edge '{self.id}' cannot connect node '{self.source}' to itself."
            )
        return self


class ArchitectureDocument(BaseModel):
    """Canonical schema-versioned architecture document with graph invariants."""

    schema_version: Literal[1] = 1
    nodes: list[ArchitectureNode] = Field(default_factory=list)
    edges: list[ArchitectureEdge] = Field(default_factory=list)
    canvas_settings: dict[str, Any] = Field(default_factory=dict)

    @model_validator(mode="after")
    def validate_graph_invariants(self) -> "ArchitectureDocument":
        node_ids: set[str] = set()
        for node in self.nodes:
            if node.id in node_ids:
                raise ValueError(f"Duplicate node id '{node.id}' is not allowed.")
            node_ids.add(node.id)

        edge_ids: set[str] = set()
        for edge in self.edges:
            if edge.id in edge_ids:
                raise ValueError(f"Duplicate edge id '{edge.id}' is not allowed.")
            edge_ids.add(edge.id)

            if edge.source not in node_ids:
                raise ValueError(
                    f"Edge '{edge.id}' references missing source node '{edge.source}'."
                )
            if edge.target not in node_ids:
                raise ValueError(
                    f"Edge '{edge.id}' references missing target node '{edge.target}'."
                )

        return self


class ProjectCreateRequest(BaseModel):
    """Payload to create a new architecture project."""

    name: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=500)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _normalize_project_name(value)

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str) -> str:
        return value.strip()


class ProjectUpdateRequest(BaseModel):
    """Payload to update project metadata or its canonical architecture document."""

    name: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=500)
    architecture_json: ArchitectureDocument | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _normalize_project_name(value)

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip()


class ProjectSummaryResponse(BaseModel):
    """Compact project metadata for dashboard listing."""

    id: str
    name: str
    description: str
    node_count: int
    edge_count: int
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    """Full project record including canonical architecture document."""

    id: str
    name: str
    description: str
    architecture_json: ArchitectureDocument
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    """Response envelope for `GET /api/projects`."""

    projects: list[ProjectSummaryResponse]