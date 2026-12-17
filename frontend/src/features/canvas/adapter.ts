import { MarkerType, type Edge, type Node } from "@xyflow/react";

import type {
  ArchitectureDocument,
  ArchitectureEdge,
  ArchitectureNode,
  Position,
} from "../../types/architecture";
import { isFinitePosition } from "../architecture";
import type { SimulationReport } from "../simulation/simulationEngine";

export interface ArchitectureFlowNodeData extends Record<string, unknown> {
  label: string;
  category: string;
  nodeType: string;
  technology: string;
  description: string;
  templateId?: string;
  isConnectSource?: boolean;
  isConnectCandidate?: boolean;
  isTracerActiveNode?: boolean;
  simStatus?: "idle" | "active" | "bottleneck" | "failed";
  simRps?: number;
  simLatencyMs?: number;
}

export interface ArchitectureFlowEdgeData extends Record<string, unknown> {
  edgeType: string;
  parallelIndex?: number;
  parallelCount?: number;
  simRps?: number;
  simCongested?: boolean;
  isSimulationActive?: boolean;
  isBrokenPath?: boolean;
  isTracerEdge?: boolean;
  waypoints?: Position[];
  controlPoint?: Position | null;
  onChangeEdgeWaypoints?: (edgeId: string, waypoints: Position[]) => void;
}

export type ArchitectureFlowNode = Node<
  ArchitectureFlowNodeData,
  "architectureNode"
>;
export type ArchitectureFlowEdge = Edge<ArchitectureFlowEdgeData>;

export interface FlowElementOptions {
  connectSourceId?: string | null;
  simulationReport?: SimulationReport | null;
  tracerActiveNodeId?: string | null;
  tracerTraversedEdgeIds?: ReadonlySet<string>;
  onChangeEdgeWaypoints?: (edgeId: string, waypoints: Position[]) => void;
}

const VALID_HANDLES = new Set(["top", "right", "bottom", "left"]);

function resolveBestHandles(
  sourceNode: ArchitectureNode | undefined,
  targetNode: ArchitectureNode | undefined
): { sourceHandle: string; targetHandle: string } {
  if (!sourceNode || !targetNode) {
    return { sourceHandle: "right", targetHandle: "left" };
  }

  const dx = targetNode.position.x - sourceNode.position.x;
  const dy = targetNode.position.y - sourceNode.position.y;

  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0
      ? { sourceHandle: "right", targetHandle: "left" }
      : { sourceHandle: "left", targetHandle: "right" };
  }

  return dy >= 0
    ? { sourceHandle: "bottom", targetHandle: "top" }
    : { sourceHandle: "top", targetHandle: "bottom" };
}

function resolveEdgeHandles(
  edge: ArchitectureEdge,
  sourceNode: ArchitectureNode | undefined,
  targetNode: ArchitectureNode | undefined
): { sourceHandle: string; targetHandle: string } {
  const fallback = resolveBestHandles(sourceNode, targetNode);

  const rawSourceHandle = edge.properties?.sourceHandle;
  const rawTargetHandle = edge.properties?.targetHandle;

  const sourceHandle =
    typeof rawSourceHandle === "string" && VALID_HANDLES.has(rawSourceHandle)
      ? rawSourceHandle
      : fallback.sourceHandle;

  const targetHandle =
    typeof rawTargetHandle === "string" && VALID_HANDLES.has(rawTargetHandle)
      ? rawTargetHandle
      : fallback.targetHandle;

  return { sourceHandle, targetHandle };
}

/** Map a canonical ArchitectureNode into a React Flow view-model node. */
export function toFlowNode(
  node: ArchitectureNode,
  selected: boolean,
  options?: FlowElementOptions
): ArchitectureFlowNode {
  const rawTemplateId = node.properties?.template_id;
  const templateId =
    typeof rawTemplateId === "string" && rawTemplateId.trim()
      ? rawTemplateId.trim()
      : undefined;

  const connectSourceId = options?.connectSourceId ?? null;
  const isConnectSource = connectSourceId === node.id;
  const isConnectCandidate =
    Boolean(connectSourceId) && connectSourceId !== node.id;
  const isTracerActiveNode = options?.tracerActiveNodeId === node.id;

  const simMetric = options?.simulationReport?.nodeMetrics[node.id];

  return {
    id: node.id,
    type: "architectureNode",
    position: isFinitePosition(node.position)
      ? { x: node.position.x, y: node.position.y }
      : { x: 0, y: 0 },
    selected,
    data: {
      label: node.name,
      category: node.category,
      nodeType: node.type,
      technology: node.technology,
      description: node.description,
      templateId,
      isConnectSource,
      isConnectCandidate,
      isTracerActiveNode,
      simStatus: simMetric?.status,
      simRps: simMetric?.incomingRps,
      simLatencyMs: simMetric?.latencyMs,
    },
  };
}

/** Map a canonical ArchitectureEdge into a React Flow view-model edge. */
export function toFlowEdge(
  edge: ArchitectureEdge,
  selected: boolean,
  parallelIndex = 0,
  parallelCount = 1,
  handles?: { sourceHandle: string; targetHandle: string },
  simulationReport?: SimulationReport | null,
  onChangeEdgeWaypoints?: (edgeId: string, waypoints: Position[]) => void,
  isBrokenPath = false,
  isTracerEdge = false
): ArchitectureFlowEdge {
  const isSimulationActive = Boolean(simulationReport);
  const simMetric = simulationReport?.edgeMetrics[edge.id] as
    | {
      throughputRps?: number;
      rps?: number;
      congested?: boolean;
      isBottleneck?: boolean;
      status?: string;
    }
    | undefined;

  const sourceMetric = simulationReport?.nodeMetrics[edge.source];
  const targetMetric = simulationReport?.nodeMetrics[edge.target];

  const simRps = isBrokenPath
    ? 0
    : (simMetric?.throughputRps ?? simMetric?.rps ?? 0);

  // Edge turns red whenever edge itself is congested/bottlenecked OR either endpoint node is overloaded
  const simCongested = Boolean(
    simMetric?.congested ||
    simMetric?.isBottleneck ||
    simMetric?.status === "bottleneck" ||
    sourceMetric?.status === "bottleneck" ||
    targetMetric?.status === "bottleneck" ||
    (typeof sourceMetric?.utilization === "number" &&
      sourceMetric.utilization > 0.85) ||
    (typeof targetMetric?.utilization === "number" &&
      targetMetric.utilization > 0.85)
  );

  let displayLabel: string | undefined = edge.label.trim()
    ? edge.label.trim()
    : undefined;
  if (isSimulationActive && !isBrokenPath && simRps > 0) {
    const rpsTag = `${Math.round(simRps)} rps`;
    displayLabel = displayLabel ? `${displayLabel} · ${rpsTag}` : rpsTag;
  }

  let strokeColor = selected ? "#38bdf8" : "#94a3b8";
  if (isTracerEdge) {
    strokeColor = "#0284c7";
  } else if (isBrokenPath) {
    strokeColor = selected ? "#fb7185" : "#f43f5e";
  } else if (isSimulationActive && simRps > 0) {
    strokeColor = simCongested ? "#f43f5e" : "#34d399";
  } else if (isSimulationActive && simRps === 0) {
    strokeColor = selected ? "#38bdf8" : "#64748b";
  }

  const rawWaypoints = edge.properties?.waypoints;
  const waypoints = Array.isArray(rawWaypoints)
    ? rawWaypoints.filter(
      (wp): wp is Position =>
        Boolean(wp) &&
        typeof wp === "object" &&
        isFinitePosition(wp as Position)
    )
    : undefined;

  const rawControl = edge.properties?.controlPoint;
  const controlPoint =
    rawControl &&
      typeof rawControl === "object" &&
      isFinitePosition(rawControl as Position)
      ? (rawControl as Position)
      : null;

  return {
    id: edge.id,
    type: "architectureEdge",
    source: edge.source,
    target: edge.target,
    sourceHandle: handles?.sourceHandle ?? "right",
    targetHandle: handles?.targetHandle ?? "left",
    label: displayLabel,
    selected,
    reconnectable: true,
    animated:
      isTracerEdge || (isSimulationActive && !isBrokenPath && simRps > 0),
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 14,
      height: 14,
      color: strokeColor,
    },
    style: {
      stroke: strokeColor,
      strokeWidth:
        isTracerEdge || selected || (!isBrokenPath && simRps > 0) ? 2.5 : 1.75,
      strokeDasharray: isBrokenPath && !isTracerEdge ? "6 4" : undefined,
      opacity:
        isBrokenPath && !isTracerEdge
          ? 0.8
          : isSimulationActive && simRps === 0 && !isTracerEdge
            ? 0.65
            : 1,
    },
    data: {
      edgeType: edge.type,
      parallelIndex,
      parallelCount,
      simRps,
      simCongested,
      isSimulationActive,
      isBrokenPath,
      isTracerEdge,
      waypoints,
      controlPoint,
      onChangeEdgeWaypoints,
    },
  };
}

/** Derive React Flow nodes and edges from the canonical ArchitectureDocument. */
export function toFlowElements(
  document: ArchitectureDocument,
  selectedNodeIds: ReadonlySet<string>,
  selectedEdgeIds: ReadonlySet<string> = new Set(),
  options?: FlowElementOptions
): { nodes: ArchitectureFlowNode[]; edges: ArchitectureFlowEdge[] } {
  const nodesById = new Map(document.nodes.map((node) => [node.id, node]));

  const nodes = document.nodes.map((node) =>
    toFlowNode(node, selectedNodeIds.has(node.id), options)
  );

  const validEdges = document.edges.filter(
    (edge) => nodesById.has(edge.source) && nodesById.has(edge.target)
  );

  const resolvedHandlesById = new Map<
    string,
    { sourceHandle: string; targetHandle: string }
  >();
  // Group all edges connecting the same unordered pair of nodes (regardless of port)
  // so multi-port links between two nodes always receive unique lane indices.
  const nodePairGroups = new Map<string, ArchitectureEdge[]>();

  for (const edge of validEdges) {
    const handles = resolveEdgeHandles(
      edge,
      nodesById.get(edge.source),
      nodesById.get(edge.target)
    );
    resolvedHandlesById.set(edge.id, handles);

    const pairKey = [edge.source, edge.target].sort().join("::");
    const group = nodePairGroups.get(pairKey) ?? [];
    group.push(edge);
    nodePairGroups.set(pairKey, group);
  }

  const edges = validEdges.map((edge) => {
    const handles = resolvedHandlesById.get(edge.id) ?? {
      sourceHandle: "right",
      targetHandle: "left",
    };
    const pairKey = [edge.source, edge.target].sort().join("::");

    const group = nodePairGroups.get(pairKey) ?? [edge];
    const parallelIndex = group.findIndex((item) => item.id === edge.id);

    const sourceFailed = Boolean(
      options?.simulationReport?.nodeMetrics[edge.source]?.isFailed
    );
    const targetFailed = Boolean(
      options?.simulationReport?.nodeMetrics[edge.target]?.isFailed
    );
    const isBrokenPath = sourceFailed || targetFailed;
    const isTracerEdge = Boolean(options?.tracerTraversedEdgeIds?.has(edge.id));

    return toFlowEdge(
      edge,
      selectedEdgeIds.has(edge.id),
      parallelIndex >= 0 ? parallelIndex : 0,
      group.length,
      handles,
      options?.simulationReport,
      options?.onChangeEdgeWaypoints,
      isBrokenPath,
      isTracerEdge
    );
  });

  return { nodes, edges };
}

export function extractFinitePosition(
  position: { x: number; y: number } | undefined
): Position | null {
  if (!position) return null;
  if (!isFinitePosition(position)) return null;
  return { x: position.x, y: position.y };
}