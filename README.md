<div align="center">

# System Design Workspace

**An interactive Architecture Engineering Workspace for designing, simulating, auditing, and documenting distributed systems.**

![React](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)

*Build diagrams visually · Stress-test traffic & outages live · Trace packet journeys · Export ADRs & JSON*

</div>

---

## Overview

**System Design Workspace** turns static architecture diagrams into live engineering environments. Drag and drop distributed system components onto an interactive canvas, simulate realistic traffic spikes and node failures, inspect latency bottlenecks hop-by-hop, and audit your architecture with one-click fixes—all before writing a single line of infrastructure code.

---

## Key Features

| Module | What It Does |
| :--- | :--- |
| **Visual Architecture Canvas** | Drag-and-drop catalog, starter blueprints, auto-layout (**Tidy Diagram**), custom edge waypoints, and crisp protocol badges (`HTTPS`, `gRPC`, `SQL`, `Redis`, `Async`). |
| **Traffic & Chaos Simulation** | Workload presets (`Read-Heavy Web`, `Write Ingestion`, `Spike Stress`), adjustable RPS, adaptive **Smart Routing**, latency waterfall, bottleneck detection, `USD`/`INR` cost estimates, and per-node **Kill / Heal** outage toggles. |
| **Packet Tracer** | Step-by-step hop visualization across routes (`All Paths`, `Cache Hit`, `Cache Miss`, `Async`) with auto-play, canvas highlighting, cumulative latency, and X-Ray inspection. |
| **Snapshot Comparator** | Pin named baselines or custom SLA targets (max latency, target RPS, max monthly cost) with a side-by-side 2×2 comparison grid and one-click restore. |
| **Audit & Smart Advisor** | Severity-filtered findings (`error`, `warning`, `info`) for SPOFs, cache hit ratios, and timeouts—paired with actionable recommendations and one-click auto-fixes. |
| **Element Inspector & X-Ray** | Live capacity math, replica steppers (`1×`, `2×`, `3×`, `5×`), real-time RPS load bar, SPOF indicators, and cache hit ratio controls. |
| **Import / Export & Docs** | Validated JSON import/export (`schema_version: 1`) and automatic Markdown ADR / Runbook generation. |

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Flow (`@xyflow/react`), Lucide React, Vitest
- **Backend:** Python, FastAPI, Alembic (database migrations), Pytest

---

## Project Structure

```text
System-Design-Workspace-/
├── backend/
│   ├── alembic/              # Database migration scripts
│   ├── app/                  # API application source code
│   ├── tests/                # Backend test suite
│   ├── .env.example          # Environment variable template
│   ├── alembic.ini           # Alembic configuration
│   ├── pyproject.toml        # Python project configuration
│   └── requirements.txt      # Python dependencies
├── data/
│   └── projects.json         # Local project storage (keep empty [] in git)
├── frontend/
│   └── src/
│       ├── api/              # Backend API client (projects, catalog, validation)
│       ├── components/ui/    # Shared UI primitives
│       ├── features/         # Canvas, simulation, tracer, comparator, advisor, docs
│       └── types/            # Canonical ArchitectureDocument types
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** `v18+`
- **Python** `v3.10+`

### 1. Backend Setup

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

### 3. Build & Test

**Frontend:**

```bash
cd frontend
npm run build
npm test
```

**Backend:**

```bash
cd backend
pytest
```

---

## Contributing

Contributions are welcome! Feel free to open an issue to report a bug or suggest a feature, or submit a pull request with your improvements.
