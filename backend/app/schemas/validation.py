"""Pydantic schemas for deterministic architecture validation (`POST /api/validate`)."""

from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.project import ArchitectureDocument

ValidationSeverity = Literal["error", "warning", "info"]
ValidationCategory = Literal[
    "topology",
    "security",
    "reliability",
    "performance",
    "completeness",
]


class ValidationFinding(BaseModel):
    """A single deterministic, evidence-backed architectural finding."""

    rule_id: str
    severity: ValidationSeverity
    category: ValidationCategory
    title: str
    message: str
    evidence: str
    recommendation: str
    affected_node_ids: list[str] = Field(default_factory=list)
    affected_edge_ids: list[str] = Field(default_factory=list)


class ValidationSummary(BaseModel):
    """Counts of findings grouped by severity."""

    total: int
    errors: int
    warnings: int
    info: int


class ValidateArchitectureRequest(BaseModel):
    """Payload accepted by `POST /api/validate`."""

    architecture_json: ArchitectureDocument


class ValidateArchitectureResponse(BaseModel):
    """Deterministic validation report returned by `POST /api/validate`."""

    valid: bool
    summary: ValidationSummary
    findings: list[ValidationFinding]