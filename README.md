# Architecture Engineering Workspace (AEW)

An interactive system architecture canvas for designing, simulating, auditing, and documenting distributed systems. Build diagrams visually, stress-test traffic and outage scenarios in real time, trace packet journeys hop-by-hop, and export clean JSON architectures or Markdown ADRs/runbooks.

---

## Key Features

- **Visual Architecture Canvas**
  - Drag-and-drop components from a categorized catalog or load starter blueprints.
  - Auto-layout ("Tidy Diagram"), custom edge waypoints, protocol labels (`HTTPS`, `gRPC`, `SQL`, `Redis`, `Async`), and layered edge label pills that stay crisp above connection lines.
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
  - Severity-filtered validation findings (`error`, `warning`, `info`) covering SPOFs, cache hit ratios, and aggressive timeouts, with evidence and canvas selection.
  - Actionable advisor recommendations with one-click auto-fixes (e.g., scaling replicas to 2).
- **Element Inspector & X-Ray**
  - Live capacity math, replica steppers and quick presets (`1×`, `2×`, `3×`, `5×`), live RPS load bar, SPOF indicators, and cache hit ratio sliders.
- **Import / Export & Documentation**
  - Validated JSON diagram import/export (`schema_version: 1`) and Markdown ADR / Runbook generation.

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Flow (`@xyflow/react`), Lucide React
- **Testing:** Vitest
- **Backend:** REST API for project persistence (`/api/projects`) and architecture validation (`/api/validation`)

---

## Project Structure

```text
frontend/src/
├── api/                  # Backend API client (projects, catalog, validation)
├── components/ui/        # Shared UI primitives (Badge, Button, ConfirmDialog, etc.)
├── features/
│   ├── advisor/          # Smart recommendations & auto-fixes (AdvisorDrawer)
│   ├── architecture/     # Immutable document mutations (nodes, edges, move, duplicate)
│   ├── canvas/           # React Flow canvas & auto-layout
│   ├── catalog/          # Component template browser
│   ├── comparator/       # Baseline snapshots & SLA comparison (SnapshotComparatorBar)
│   ├── currency/         # USD / INR conversion & formatting
│   ├── documentation/    # ADR / Runbook Markdown generator modal
│   ├── import-export/    # JSON codec, validator & exporter
│   ├── internals/        # Node X-Ray internals modal
│   ├── onboarding/       # Guided 7-step interactive tour
│   ├── presets/          # Starter blueprint gallery
│   ├── properties/       # Element Inspector (PropertiesPanel)
│   ├── shell/            # WorkspaceTopBar & WorkspaceShell layout
│   ├── simulation/       # Traffic & chaos simulation engine & drawer
│   ├── tracer/           # Packet Tracer journeys & bar
│   └── validation/       # Audit report & findings drawer
└── types/                # Canonical ArchitectureDocument types
