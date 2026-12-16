"""API route for deterministic architecture validation (`POST /api/validate`)."""

from fastapi import APIRouter

from app.schemas.validation import (
    ValidateArchitectureRequest,
    ValidateArchitectureResponse,
)
from app.services.validation_engine import evaluate_architecture

router = APIRouter(tags=["validation"])


@router.post("/validate", response_model=ValidateArchitectureResponse)
def validate_architecture(
    payload: ValidateArchitectureRequest,
) -> ValidateArchitectureResponse:
    """Validate a canonical architecture document and return structured findings."""
    return evaluate_architecture(payload.architecture_json)