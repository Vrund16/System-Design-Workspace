# AEW Decision Log & Changelog

All deviations, clarifications, and baseline architectural choices are recorded here per Section 20 of the AEW MVP Product Specification v1.0.

| Date | Module | Decision | Rationale | Status |
| :--- | :--- | :--- | :--- | :--- |
| 2026-11-29 | Module 1 | Use **Tailwind CSS** (v4 via `@tailwindcss/vite`) for frontend UI styling | Spec Section 7 asks to choose early between Tailwind CSS and a coherent CSS approach; Tailwind v4 provides zero-config utility tokens and consistent spacing across workspace panels. | Adopted |
| 2026-11-29 | Module 1 | Use standard Python `venv` + `pip` for backend dependency management | `uv` is not installed in the local Windows environment (`python 3.13.9` is available). `requirements.txt` + `pyproject.toml` keep tooling portable. | Adopted |
| 2026-11-29 | Module 1 | Defer `sqlalchemy`, `alembic`, `@xyflow/react`, and database wiring to their target modules | Spec Section 20 instructs scaffolding Foundation only without database connection, canvas, catalog, or project CRUD yet. | Adopted |
| 2026-11-29 | Module 3 | Use a `ProjectRepository` protocol backed by atomic local JSON-file storage (`backend/data/projects.json`) until Module 9 (PostgreSQL) | Enables dependable local CRUD persistence across restarts without throwaway DB models; Module 9 swaps in `SqlAlchemyProjectRepository` behind the same interface. | Adopted |
