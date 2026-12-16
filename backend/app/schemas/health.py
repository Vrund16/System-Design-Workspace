"""Health endpoint response schema."""

from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Structured response payload for `GET /api/health`."""

    status: Literal["ok"]
    service: str
    version: str
    environment: str
