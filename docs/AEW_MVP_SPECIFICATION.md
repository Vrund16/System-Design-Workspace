# AEW — Product & MVP Specification (v1.0 Baseline Summary)

Source baseline: `AEW_MVP_Product_Specification_v1.0 (1).pdf` (Version 1.0 — Approved development baseline).

## Core Principles

- Modular monolith: one React + TypeScript + Vite frontend and one FastAPI + Python backend.
- Canonical architecture model (schema-versioned JSON) is the single source of truth; PostgreSQL `JSONB` is the MVP persistence target.
- Core functionality must remain free to use and require no paid APIs or AI services.
- Implement strictly module by module; changes to baseline scope or contracts require review and recording in [docs/DECISION_LOG.md](DECISION_LOG.md).

## Module Roadmap

1. **Foundation** — Repo setup, frontend/backend scaffold, env, Git, `/api/health`, test setup.
2. **UI shell** — Workspace layout, navigation/panels, design primitives.
3. **Dashboard** — Project CRUD UI/API.
4. **Canvas** — `@xyflow/react` integration, node interactions, state adapter.
5. **Catalog** — Templates, categories, search, add-to-canvas.
6. **Connections** — Directed edge interaction and editing.
7. **Properties** — Selection-driven property editing.
8. **Architecture model** — Canonical schema, operations, and invariants.
9. **Persistence** — Local PostgreSQL, SQLAlchemy, Alembic, save/load/reopen, error states.
10. **Validator** — Deterministic rule engine, finding contract, navigation, tests.
11. **Import/export** — Validated JSON import/export and PNG export.
12. **QA/polish** — Critical workflow, regression, UX, performance baseline, bug fixes.
13. **AWS DB migration** — Backup/restore, RDS configuration, migration, cost guardrails.
14. **Optional deployment** — Hosting, HTTPS, secure DB access, monitoring.
