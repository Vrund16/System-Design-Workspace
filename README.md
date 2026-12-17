# System Design Workspace

**An interactive Architecture Engineering Workspace for designing, simulating, auditing, and documenting distributed systems.**

![React](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)

> Build diagrams visually · Stress-test traffic & outages live · Trace packet journeys · Export ADRs & JSON

---

## Table of Contents

- [Overview](#overview)
- [Core Capabilities](#core-capabilities)
- [How It Works](#how-it-works)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment & Data Notes](#environment--data-notes)
- [Testing & Build](#testing--build)
- [Contributing](#contributing)

---

## Overview

**System Design Workspace** turns static architecture diagrams into live engineering environments. Drag and drop distributed system components onto an interactive canvas, simulate realistic traffic spikes and node failures, inspect latency bottlenecks hop-by-hop, and audit your architecture with one-click fixes—all before writing a single line of infrastructure code.

---

## Core Capabilities

| Module | What It Does |
| :--- | :--- |
| **Visual Architecture Canvas** | Drag-and-drop component catalog, starter blueprints, auto-layout (**Tidy Diagram**), custom edge waypoints, and crisp protocol badges (`HTTPS`, `gRPC`, `SQL`, `Redis`, `Async`) layered cleanly above connection lines. |
| **Live Traffic & Chaos Simulation** | Workload presets (`Read-Heavy Web`, `Write Ingestion`, `Spike Stress`), adjustable incoming RPS, adaptive **Smart Routing**, critical-path latency waterfall, bottleneck detection, `USD` / `INR` cost estimates, and per-node **Kill / Heal** outage toggles. |
| **Packet Tracer** | Step-by-step hop visualization across routes (`All Paths`, `Cache Hit`, `Cache Miss`, `Async`) with auto-play mode, canvas route highlighting, cumulative latency tracking, and direct X-Ray inspection. |
| **Snapshot Comparator** | Pin named baselines or define custom SLA targets (max latency, target RPS, max monthly cost) with a side-by-side 2×2 comparison grid for latency, throughput, bottlenecks, and cost, plus one-click restore. |
| **Architecture Audit & Smart Advisor** | Severity-filtered findings (`error`, `warning`, `info`) for SPOFs, cache hit ratios, and aggressive timeouts—paired with actionable recommendations and one-click auto-fixes (e.g., scaling replicas). |
| **Element Inspector & X-Ray** | Live capacity math, replica steppers and quick presets (`1×`, `2×`, `3×`, `5×`), real-time RPS load bar, SPOF indicators, and cache hit ratio sliders. |
| **Import / Export & Documentation** | Validated JSON diagram import/export (`schema_version: 1`) and automatic Markdown ADR / Runbook generation. |

---

## How It Works

```text
1. Design    ──►  Drop components, connect edges with protocols, or load a blueprint
2. Simulate  ──►  Pick a workload preset, tune RPS, toggle Smart Routing & chaos faults
3. Trace     ──►  Step through packet journeys and inspect per-node X-Ray internals
4. Compare   ──►  Pin a baseline and benchmark latency, throughput, and cost against SLAs
5. Audit     ──►  Review SPOF/timeout findings and apply Smart Advisor auto-fixes
6. Document  ──►  Export validated JSON or generate Markdown ADRs & runbooks
```

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Flow (`@xyflow/react`), Lucide React, Vitest
- **Backend:** Python, FastAPI, Alembic (database migrations), Pytest
- **Data Format:** Canonical `ArchitectureDocument` JSON (`schema_version: 1`)

---

## Project Structure

```text
System-Design-Workspace-/
├── backend/
│   ├── alembic/              # Database migration scripts
│   ├── app/                  # FastAPI application source code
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
│       ├── features/
│       │   ├── advisor/      # Smart recommendations & auto-fixes
│       │   ├── architecture/ # Immutable document mutations
│       │   ├── canvas/       # React Flow canvas & auto-layout
│       │   ├── catalog/      # Component template browser
│       │   ├── comparator/   # Baseline snapshots & SLA comparison
│       │   ├── currency/     # USD / INR conversion & formatting
│       │   ├── documentation/# ADR / Runbook Markdown generator
│       │   ├── import-export/# JSON codec, validator & exporter
│       │   ├── internals/    # Node X-Ray internals modal
│       │   ├── onboarding/   # Guided interactive tour
│       │   ├── presets/      # Starter blueprint gallery
│       │   ├── properties/   # Element Inspector
│       │   ├── shell/        # Top bar & workspace shell layout
│       │   ├── simulation/   # Traffic & chaos simulation engine
│       │   ├── tracer/       # Packet Tracer journeys & bar
│       │   └── validation/   # Audit report & findings drawer
│       └── types/            # Canonical ArchitectureDocument types
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** `v18+`
- **Python** `v3.10+`

### 1. Clone the Repository

```bash
git clone [https://github.com/Vrund16/System-Design-Workspace-.git](https://github.com/Vrund16/System-Design-Workspace-.git)
cd System-Design-Workspace-
```

### 2. Backend Setup

```bash
cd backend
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

---

## Environment & Data Notes

- Copy `backend/.env.example` to `backend/.env` and configure your local environment variables. Never commit `.env` files to Git.
- Keep `data/projects.json` initialized as an empty JSON array (`[]`) in version control so local user projects stay private and the app parses cleanly on startup.

---

## Testing & Build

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

Contributions are welcome. Feel free to open an issue to report a bug or suggest a feature, or submit a pull request with your improvements.
