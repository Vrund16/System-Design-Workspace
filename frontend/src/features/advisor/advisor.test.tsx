import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ArchitectureDocument } from "../../types/architecture";
import { runArchitectureSimulation } from "../simulation/simulationEngine";
import { AdvisorDrawer } from "./AdvisorDrawer";
import { analyzeArchitecture } from "./architectureAdvisor";

function buildBaseDoc(): ArchitectureDocument {
  return {
    schema_version: 1,
    nodes: [
      {
        id: "node-gw",
        type: "gateway",
        category: "Networking",
        name: "API Gateway",
        technology: "AWS API Gateway",
        description: "",
        position: { x: 80, y: 200 },
        properties: { template_id: "api-gateway", capacity_rps: 4500, replicas: 2 },
      },
      {
        id: "node-api",
        type: "service",
        category: "Compute",
        name: "Core API",
        technology: "FastAPI",
        description: "",
        position: { x: 340, y: 200 },
        properties: {
          template_id: "backend-service",
          capacity_rps: 1000,
          replicas: 1,
          base_latency_ms: 12,
        },
      },
      {
        id: "node-db",
        type: "database",
        category: "Data",
        name: "Orders DB",
        technology: "PostgreSQL",
        description: "",
        position: { x: 640, y: 200 },
        properties: {
          template_id: "relational-database",
          capacity_rps: 700,
          replicas: 1,
          base_latency_ms: 18,
        },
      },
      {
        id: "node-worker",
        type: "worker",
        category: "Compute",
        name: "Email Worker",
        technology: "Celery",
        description: "",
        position: { x: 640, y: 360 },
        properties: {
          template_id: "worker",
          capacity_rps: 1500,
          replicas: 2,
          base_latency_ms: 25,
        },
      },
    ],
    edges: [
      {
        id: "edge-1",
        source: "node-gw",
        target: "node-api",
        label: "HTTP",
        type: "http",
        properties: {},
      },
      {
        id: "edge-2",
        source: "node-api",
        target: "node-db",
        label: "SQL",
        type: "sql",
        properties: {},
      },
      {
        id: "edge-3",
        source: "node-api",
        target: "node-worker",
        label: "Notify",
        type: "http",
        properties: {},
      },
    ],
    canvas_settings: {},
  };
}

describe("analyzeArchitecture", () => {
  it("flags saturated nodes, uncached DB, sync worker call, and SPOFs with working auto-fixes", () => {
    const doc = buildBaseDoc();
    const simReport = runArchitectureSimulation(doc, {
      incomingRps: 1000,
      workload: "web-read",
      cacheHitRatio: 0.75,
    });

    const recs = analyzeArchitecture(doc, simReport, null);

    const satApi = recs.find((r) => r.id === "sat-node-api");
    const cacheRec = recs.find((r) => r.id === "cache-node-api-node-db");
    const asyncRec = recs.find((r) => r.id === "async-edge-3");
    const spofApi = recs.find((r) => r.id === "spof-node-api");

    expect(satApi).toBeDefined();
    expect(cacheRec).toBeDefined();
    expect(asyncRec).toBeDefined();
    expect(spofApi).toBeDefined();

    // Apply Redis cache auto-fix and verify Redis node + cache edge reduce DB RPS
    const cachedDoc = cacheRec!.autoFix!.apply(doc);
    expect(cachedDoc.nodes).toHaveLength(doc.nodes.length + 1);
    const cacheNode = cachedDoc.nodes.find((n) => n.type === "cache");
    expect(cacheNode).toBeDefined();
    const afterCacheReport = runArchitectureSimulation(cachedDoc, {
      incomingRps: 1000,
      workload: "web-read",
      cacheHitRatio: 0.75,
    });
    expect(afterCacheReport.nodeMetrics["node-db"].incomingRps).toBeLessThan(
      simReport.nodeMetrics["node-db"].incomingRps
    );

    // Apply scale auto-fix on saturated API
    const scaledDoc = satApi!.autoFix!.apply(doc);
    const scaledApi = scaledDoc.nodes.find((n) => n.id === "node-api");
    expect(scaledApi?.properties.replicas).toBeGreaterThan(1);

    // Apply async-event edge auto-fix
    const asyncDoc = asyncRec!.autoFix!.apply(doc);
    const fixedEdge = asyncDoc.edges.find((e) => e.id === "edge-3");
    expect(fixedEdge?.type).toBe("async-event");
  });

  it("flags over-provisioned multi-replica nodes (<15% util) and chaos outages without failover", () => {
    const doc = buildBaseDoc();
    const lowLoadReport = runArchitectureSimulation(doc, {
      incomingRps: 50,
      workload: "web-read",
      cacheHitRatio: 0.75,
    });

    const lowLoadRecs = analyzeArchitecture(doc, lowLoadReport, null);
    const costRec = lowLoadRecs.find((r) => r.id === "cost-node-gw");
    expect(costRec).toBeDefined();
    expect(costRec?.category).toBe("Cost & Sizing");

    const downsized = costRec!.autoFix!.apply(doc);
    const gwAfter = downsized.nodes.find((n) => n.id === "node-gw");
    expect(gwAfter?.properties.replicas).toBe(1);

    const chaosReport = runArchitectureSimulation(doc, {
      incomingRps: 1000,
      workload: "web-read",
      cacheHitRatio: 0.75,
      failedNodeIds: ["node-api"],
    });
    const chaosRecs = analyzeArchitecture(doc, chaosReport, null);
    const chaosRec = chaosRecs.find((r) => r.id === "chaos-node-api");
    expect(chaosRec).toBeDefined();
    expect(chaosRec?.severity).toBe("critical");
  });
});

describe("AdvisorDrawer", () => {
  it("renders summary, click-to-select, and Apply Fix action", () => {
    const doc = buildBaseDoc();
    const simReport = runArchitectureSimulation(doc, {
      incomingRps: 1000,
      workload: "web-read",
      cacheHitRatio: 0.75,
    });
    const recs = analyzeArchitecture(doc, simReport, null);
    const nodesById = new Map(doc.nodes.map((n) => [n.id, n]));
    const onSelectNodes = vi.fn();
    const onApplyAutoFix = vi.fn();

    render(
      <AdvisorDrawer
        recommendations={recs}
        isSimulating={true}
        nodesById={nodesById}
        onSelectNodes={onSelectNodes}
        onApplyAutoFix={onApplyAutoFix}
        onStartSimulation={vi.fn()}
      />
    );

    expect(screen.getByText(`${recs.length} total`)).toBeInTheDocument();
    expect(screen.getByText(/Live telemetry active/i)).toBeInTheDocument();

    const applyButtons = screen.getAllByRole("button", { name: /apply fix/i });
    expect(applyButtons.length).toBeGreaterThan(0);
    fireEvent.click(applyButtons[0]);
    expect(onApplyAutoFix).toHaveBeenCalledTimes(1);

    const selectButtons = screen.getAllByRole("button", { name: /select /i });
    fireEvent.click(selectButtons[0]);
    expect(onSelectNodes).toHaveBeenCalledTimes(1);
  });
});
