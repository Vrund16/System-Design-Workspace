# System Design Workspace

An interactive **Architecture Engineering Workspace** for designing, simulating, auditing, and documenting distributed systems. Build diagrams visually, stress-test traffic and outage scenarios in real time, trace packet journeys hop-by-hop, and export validated JSON architectures or Markdown ADRs and runbooks.

---

## Features

- **Visual Architecture Canvas**
  - Drag-and-drop components from a categorized catalog or start from built-in blueprints.
  - Auto-layout (**Tidy Diagram**), custom edge waypoints, protocol labels (`HTTPS`, `gRPC`, `SQL`, `Redis`, `Async`), and layered label pills that stay crisp above connection lines.
- **Live Traffic & Chaos Simulation**
  - Workload presets (`Read-Heavy Web`, `Write Ingestion`, `Spike Stress`) with adjustable incoming RPS and cache hit ratio.
  - Adaptive **Smart Routing** toggle, real-time throughput/dropped RPS, critical-path latency waterfall, bottleneck detection, and estimated monthly cost (`USD` / `INR`).
  - Per-node **Kill / Heal** outage toggles to test failover behavior.
- **Packet Tracer**
  - Step-by-step hop visualization across traced routes (`All Paths`, `Cache Hit`, `Cache Miss`, `Async`).
  - Auto-play mode, route highlighting on canvas, cumulative latency tracking, and direct X-Ray inspection.
- **Snapshot Comparator (Baselines)**
  - Pin named baselines or define custom SLA targets (max latency, target RPS, max monthly cost).
  - Side-by-side 2×2 comparison grid for latency, throughput, bottlenecks, and cost, with one-click baseline restore.
- **Architecture Audit & Smart Advisor**
  - Severity-filtered validation findings (`error`, `warning`, `info`) covering SPOFs, cache hit ratios, and aggressive timeouts, with canvas element selection.
  - Actionable advisor recommendations with one-click auto-fixes (such as scaling replicas).
- **Element Inspector & X-Ray**
  - Live capacity math, replica steppers and quick presets (`1×`, `2×`, `3×`, `5×`), live RPS load bar, SPOF indicators, and cache hit ratio sliders.
- **Import / Export & Documentation**
  - Validated JSON diagram import/export (`schema_version: 1`) and Markdown ADR / Runbook generation.

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Flow (`@xyflow/react`), Lucide React
- **Backend:** Python, FastAPI, Alembic (database migrations), Pytest
- **Testing:** Vitest (frontend), Pytest (backend)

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

- **Node.js** (v18+ recommended)
- **Python** (v3.10+ recommended)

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

Contributions are welcome. Feel free to open an issue to report a bug or suggest a feature, or submit a pull request with your improvements.
