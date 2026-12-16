"""SQLAlchemy ORM models for AEW persistence."""

from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, JSON, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    """Declarative base for AEW database models."""


_ArchitectureJsonType = JSON().with_variant(JSONB(), "postgresql")


class ProjectModel(Base):
    """Persistent `projects` table storing canonical architecture documents."""

    __tablename__ = "projects"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    owner_token: Mapped[str] = mapped_column(
        String(128), nullable=False, default="", index=True
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    architecture_json: Mapped[dict[str, Any]] = mapped_column(
        _ArchitectureJsonType, nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )