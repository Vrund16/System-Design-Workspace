import { describe, expect, it } from "vitest";

import type { ArchitectureDocument } from "../../types/architecture";
import {
  extractFinitePosition,
  toFlowEdge,
  toFlowElements,
  toFlowNode,
} from "./adapter";

const SAMPLE_DOC: ArchitectureDocument = {
  schema_version: 1,
  nodes: [
    {
      id: "node-001",
      type: "backend",
      category: "backend",
      name: "Order Service",
      technology: "FastAPI",
      description: "Core orders",
      position: { x: 100, y: 200 },
      properties: {},
    },
    {
      id: "node-002",
      type: "frontend",
      category: "frontend",
      name: "Order UI",
      technology: "React",
      description: "",
      position: { x: 400, y: 200 },
      properties: {},
    },
  ],
  edges: [
    {
      id: "edge-001",
      source: "node-001",
      target: "node-002",
      label: "REST",
      type: "default",
      properties: {},
    },
  ],
  canvas_settings: {},
};

describe("toFlowNode", () => {
  it("maps canonical node to React Flow node with correct shape", () => {
    const node = SAMPLE_DOC.nodes[0];
    const flowNode = toFlowNode(node, false);
    expect(flowNode.id).toBe("node-001");
    expect(flowNode.type).toBe("architectureNode");
    expect(flowNode.selected).toBe(false);
    expect(flowNode.data.label).toBe("Order Service");
    expect(flowNode.data.technology).toBe("FastAPI");
    expect(flowNode.position).toEqual({ x: 100, y: 200 });
  });

  it("sets selected=true when passed true", () => {
    const flowNode = toFlowNode(SAMPLE_DOC.nodes[0], true);
    expect(flowNode.selected).toBe(true);
  });
});

describe("toFlowEdge", () => {
  it("maps canonical edge to React Flow edge", () => {
    const edge = SAMPLE_DOC.edges[0];
    const flowEdge = toFlowEdge(edge, false);
    expect(flowEdge.id).toBe("edge-001");
    expect(flowEdge.source).toBe("node-001");
    expect(flowEdge.target).toBe("node-002");
    expect(flowEdge.label).toBe("REST");
  });
});

describe("toFlowElements", () => {
  it("produces correct node and edge counts for a valid document", () => {
    const { nodes, edges } = toFlowElements(SAMPLE_DOC, new Set(["node-001"]));
    expect(nodes).toHaveLength(2);
    expect(edges).toHaveLength(1);
    expect(nodes[0].selected).toBe(true);
    expect(nodes[1].selected).toBe(false);
  });

  it("filters out edges that reference missing nodes", () => {
    const brokenDoc: ArchitectureDocument = {
      ...SAMPLE_DOC,
      nodes: [SAMPLE_DOC.nodes[0]],
    };
    const { edges } = toFlowElements(brokenDoc, new Set());
    expect(edges).toHaveLength(0);
  });
});

describe("extractFinitePosition", () => {
  it("returns valid positions unchanged", () => {
    expect(extractFinitePosition({ x: 50, y: 75 })).toEqual({ x: 50, y: 75 });
  });

  it("returns null for Infinity and NaN", () => {
    expect(extractFinitePosition({ x: Infinity, y: 0 })).toBeNull();
    expect(extractFinitePosition({ x: 0, y: NaN })).toBeNull();
    expect(extractFinitePosition(undefined)).toBeNull();
  });
});

describe("canvas chaos visuals mapping", () => {
  it("marks failed nodes and stops animations / dashes broken paths", () => {
    const { nodes, edges } = toFlowElements(SAMPLE_DOC, new Set(), new Set(), {
      simulationReport: {
        config: {
          incomingRps: 1000,
          workload: "web-read",
          cacheHitRatio: 0.75,
          failedNodeIds: ["node-002"],
        },
        smartRedirectsCount: 0,
        totalIncomingRps: 1000,
        deliveredRps: 0,
        droppedRps: 1000,
        endToEndLatencyMs: 10,
        syncEndToEndLatencyMs: 10,
        asyncPipelineLatencyMs: 0,
        queueBacklogRps: 0,
        monthlyCostUsd: 145,
        entryNodeIds: ["node-001"],
        nodeMetrics: {
          "node-001": {
            nodeId: "node-001",
            name: "Order Service",
            category: "backend",
            incomingRps: 1000,
            capacityRps: 1400,
            utilization: 0.71,
            latencyMs: 18,
            baseLatencyMs: 14,
            queueingDelayMs: 4,
            droppedRps: 0,
            monthlyCostUsd: 95,
            isAsync: false,
            isFailed: false,
            status: "active",
          },
          "node-002": {
            nodeId: "node-002",
            name: "Order UI",
            category: "frontend",
            incomingRps: 1000,
            capacityRps: 0,
            utilization: 1,
            latencyMs: 0,
            baseLatencyMs: 7,
            queueingDelayMs: 0,
            droppedRps: 1000,
            monthlyCostUsd: 50,
            isAsync: false,
            isFailed: true,
            status: "failed",
          },
        },
        edgeMetrics: {
          "edge-001": {
            edgeId: "edge-001",
            source: "node-001",
            target: "node-002",
            throughputRps: 0,
            latencyMs: 5,
            isAsync: false,
            congested: false,
          },
        },
        latencyWaterfall: [],
        bottlenecks: [],
        observations: [],
      },
    });

    expect(nodes[1].data.simStatus).toBe("failed");
    expect(edges[0].animated).toBe(false);
    expect(edges[0].data?.isBrokenPath).toBe(true);
    expect(edges[0].data?.simRps).toBe(0);
    expect(edges[0].style?.strokeDasharray).toBe("6 4");
  });
});
