import { useCallback, useMemo, useState, type ReactNode } from "react";

import type { CatalogTemplate } from "../../api/catalog";
import { getApiErrorMessage } from "../../api/client";
import { updateProject, type ProjectDetail } from "../../api/projects";
import {
  validateArchitecture,
  type ValidateArchitectureResponse,
} from "../../api/validation";
import {
  ConfirmDialog,
  ErrorState,
  type BadgeTone,
} from "../../components/ui";
import type { ArchitectureDocument, Position } from "../../types/architecture";
import {
  AdvisorDrawer,
  analyzeArchitecture,
  type AdvisorRecommendation,
} from "../advisor";
import {
  addEdgeToDocument,
  addNodeToDocument,
  deleteEdgesFromDocument,
  deleteNodesFromDocument,
  duplicateNodeInDocument,
  moveNodeInDocument,
  updateEdgeInDocument,
  updateNodeInDocument,
  type UpdateEdgeInput,
  type UpdateNodeInput,
} from "../architecture";
import { ArchitectureCanvas } from "../canvas";
import { computeTidyArchitectureLayout } from "../canvas/autoLayout";
import { CatalogPanel } from "../catalog";
import {
  SnapshotComparatorBar,
  compareWithBaseline,
  createBaselineSnapshot,
  createCustomTargetBaseline,
  type ArchitectureBaselineSnapshot,
  type CustomBaselineTargetInput,
} from "../comparator";
import { CurrencyProvider } from "../currency";
import { DocumentationExportModal } from "../documentation";
import {
  downloadArchitectureJson,
  parseAndValidateArchitectureJson,
} from "../import-export";
import { ComponentInternalsModal } from "../internals";
import {
  getSimulationBottleneckIds,
  GuidedTourOverlay,
  type GuidedTourStep,
} from "../onboarding";
import {
  ARCHITECTURE_PRESETS,
  type ArchitecturePreset,
} from "../presets/architecturePresets";
import { PresetGalleryModal } from "../presets/PresetGalleryModal";
import { PropertiesPanel } from "../properties";
import {
  WorkspaceShell,
  type DiagnosticsSubTab,
  type HealthLoadState,
  type StudioRailTab,
} from "../shell";
import { SimulationDrawer } from "../simulation/SimulationDrawer";
import {
  runArchitectureSimulation,
  type SimulationConfig,
} from "../simulation/simulationEngine";
import {
  PacketTracerBar,
  buildAllRequestTraceJourneys,
  type PacketScenario,
} from "../tracer";
import { ValidationDrawer } from "../validation";

const TOUR_BANNER_DISMISSED_KEY = "aew:onboarding-banner-dismissed:v1";

function buildGuidedTourStarterDocument(): ArchitectureDocument {
  return {
    schema_version: 1,
    canvas_settings: {},
    nodes: [
      {
        id: "tour-client",
        type: "user",
        category: "External",
        name: "Web & Mobile Clients",
        technology: "HTTPS / Browser",
        description: "End-user traffic entering the system.",
        position: { x: 100, y: 200 },
        properties: { template_id: "web-client" },
      },
      {
        id: "tour-gateway",
        type: "gateway",
        category: "Networking",
        name: "API Gateway",
        technology: "Kong / NGINX",
        description: "Routes incoming requests and enforces rate limits.",
        position: { x: 360, y: 200 },
        properties: {
          template_id: "api-gateway",
          replicas: 2,
          capacity_rps: 4000,
          base_latency_ms: 8,
        },
      },
      {
        id: "tour-api",
        type: "service",
        category: "Compute",
        name: "Order & Catalog API",
        technology: "FastAPI",
        description: "Core backend service handling read/write requests.",
        position: { x: 620, y: 200 },
        properties: {
          template_id: "backend-service",
          replicas: 1,
          capacity_rps: 900,
          base_latency_ms: 25,
        },
      },
      {
        id: "tour-db",
        type: "database",
        category: "Data",
        name: "Primary Database",
        technology: "PostgreSQL",
        description: "Transactional relational database.",
        position: { x: 880, y: 200 },
        properties: {
          template_id: "relational-database",
          replicas: 1,
          capacity_rps: 1100,
          base_latency_ms: 18,
        },
      },
    ],
    edges: [
      {
        id: "tour-edge-1",
        source: "tour-client",
        target: "tour-gateway",
        label: "HTTPS",
        type: "http",
        properties: {},
      },
      {
        id: "tour-edge-2",
        source: "tour-gateway",
        target: "tour-api",
        label: "REST / JSON",
        type: "http",
        properties: {},
      },
      {
        id: "tour-edge-3",
        source: "tour-api",
        target: "tour-db",
        label: "SQL",
        type: "sql",
        properties: {},
      },
    ],
  };
}

export interface WorkspacePageProps {
  project: ProjectDetail;
  healthState: HealthLoadState;
  onRecheckHealth: () => void;
  onProjectSaved: (updated: ProjectDetail) => void;
  onNavigateDashboard: () => void;
}

export function WorkspacePage({
  project,
  healthState,
  onRecheckHealth,
  onProjectSaved,
  onNavigateDashboard,
}: WorkspacePageProps) {
  const [document, setDocument] = useState<ArchitectureDocument>(
    project.architecture_json
  );
  const [selectedNodeIds, setSelectedNodeIds] = useState<Set<string>>(
    () => new Set()
  );
  const [selectedEdgeIds, setSelectedEdgeIds] = useState<Set<string>>(
    () => new Set()
  );
  const [inspectedNodeId, setInspectedNodeId] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [importExportError, setImportExportError] = useState<string | null>(
    null
  );
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false);

  const [tourStep, setTourStep] = useState<GuidedTourStep>(0);
  const [isTourBannerDismissed, setIsTourBannerDismissed] = useState<boolean>(
    () => {
      try {
        return window.localStorage.getItem(TOUR_BANNER_DISMISSED_KEY) === "1";
      } catch {
        return false;
      }
    }
  );
  const [requestedStudioTab, setRequestedStudioTab] = useState<{
    rail: StudioRailTab;
    subTab?: DiagnosticsSubTab;
    seq: number;
  } | null>(null);

  const [validationReport, setValidationReport] =
    useState<ValidateArchitectureResponse | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [isSimulating, setIsSimulating] = useState(false);
  const [simConfig, setSimConfig] = useState<SimulationConfig>({
    workload: "web-read",
    incomingRps: 800,
    cacheHitRatio: 0.75,
    failedNodeIds: [],
  });

  const [baselines, setBaselines] = useState<ArchitectureBaselineSnapshot[]>(
    []
  );
  const [activeBaselineId, setActiveBaselineId] = useState<string | null>(null);

  const [isTracing, setIsTracing] = useState(false);
  const [tracerScenario, setTracerScenario] = useState<PacketScenario>("all");
  const [tracerRouteIndex, setTracerRouteIndex] = useState(0);
  const [tracerStepIndex, setTracerStepIndex] = useState(0);
  const [showAllRoutesOnCanvas, setShowAllRoutesOnCanvas] = useState(false);
  const [isTracerPlaying, setIsTracerPlaying] = useState(false);

  const requestPanelTab = useCallback(
    (rail: StudioRailTab, subTab?: DiagnosticsSubTab) => {
      setRequestedStudioTab((prev) => ({
        rail,
        subTab,
        seq: (prev?.seq ?? 0) + 1,
      }));
    },
    []
  );

  const simulationReport = useMemo(
    () =>
      isSimulating ? runArchitectureSimulation(document, simConfig) : null,
    [isSimulating, document, simConfig]
  );

  const activeBaseline = useMemo(() => {
    if (baselines.length === 0) return null;
    return (
      baselines.find((b) => b.id === activeBaselineId) ?? baselines[0] ?? null
    );
  }, [baselines, activeBaselineId]);

  const snapshotComparison = useMemo(
    () =>
      activeBaseline
        ? compareWithBaseline(
          activeBaseline,
          document,
          simConfig,
          simulationReport
        )
        : null,
    [activeBaseline, document, simConfig, simulationReport]
  );

  const tracerJourneys = useMemo(
    () =>
      buildAllRequestTraceJourneys(document, simulationReport, tracerScenario),
    [document, simulationReport, tracerScenario]
  );

  const activeTracerJourney = useMemo(() => {
    if (tracerJourneys.length === 0) return null;
    const idx = Math.min(
      Math.max(0, tracerRouteIndex),
      tracerJourneys.length - 1
    );
    return tracerJourneys[idx] ?? null;
  }, [tracerJourneys, tracerRouteIndex]);

  const activeTracerHop = useMemo(() => {
    if (
      !isTracing ||
      !activeTracerJourney ||
      activeTracerJourney.hops.length === 0
    ) {
      return null;
    }
    const idx = Math.min(
      Math.max(0, tracerStepIndex),
      activeTracerJourney.hops.length - 1
    );
    return activeTracerJourney.hops[idx] ?? null;
  }, [isTracing, activeTracerJourney, tracerStepIndex]);

  const tracerTraversedEdgeIds = useMemo(() => {
    if (!isTracing || tracerJourneys.length === 0) return new Set<string>();
    const ids = new Set<string>();

    if (showAllRoutesOnCanvas) {
      for (const route of tracerJourneys) {
        for (const hop of route.hops) {
          if (hop.incomingEdgeId) ids.add(hop.incomingEdgeId);
        }
      }
      return ids;
    }

    if (!activeTracerJourney || activeTracerJourney.hops.length === 0) {
      return ids;
    }
    const maxIdx = Math.min(
      Math.max(0, tracerStepIndex),
      activeTracerJourney.hops.length - 1
    );
    for (let i = 0; i <= maxIdx; i++) {
      const edgeId = activeTracerJourney.hops[i]?.incomingEdgeId;
      if (edgeId) ids.add(edgeId);
    }
    return ids;
  }, [
    isTracing,
    tracerJourneys,
    showAllRoutesOnCanvas,
    activeTracerJourney,
    tracerStepIndex,
  ]);

  const advisorRecommendations = useMemo(
    () => analyzeArchitecture(document, simulationReport, validationReport),
    [document, simulationReport, validationReport]
  );

  const topAutoFixRecommendation = useMemo(
    () => advisorRecommendations.find((r) => Boolean(r.autoFix)) ?? null,
    [advisorRecommendations]
  );

  const nodesById = useMemo(
    () => new Map(document.nodes.map((node) => [node.id, node])),
    [document.nodes]
  );

  const inspectedNode = useMemo(
    () => (inspectedNodeId ? nodesById.get(inspectedNodeId) ?? null : null),
    [inspectedNodeId, nodesById]
  );

  const inspectedNodeMetric = useMemo(
    () =>
      inspectedNodeId && simulationReport
        ? simulationReport.nodeMetrics[inspectedNodeId] ?? null
        : null,
    [inspectedNodeId, simulationReport]
  );

  const selectedNode = useMemo(() => {
    if (selectedNodeIds.size !== 1 || selectedEdgeIds.size > 0) return null;
    const [onlyId] = Array.from(selectedNodeIds);
    return nodesById.get(onlyId) ?? null;
  }, [selectedNodeIds, selectedEdgeIds, nodesById]);

  const selectedNodeIncomingRps = useMemo(() => {
    if (!selectedNode || !simulationReport) return 0;
    return simulationReport.nodeMetrics[selectedNode.id]?.incomingRps ?? 0;
  }, [selectedNode, simulationReport]);

  const isSelectedNodeFailed = useMemo(() => {
    if (!selectedNode) return false;
    return (simConfig.failedNodeIds ?? []).includes(selectedNode.id);
  }, [selectedNode, simConfig.failedNodeIds]);

  const handleToggleNodeFailure = useCallback((nodeId: string) => {
    setSimConfig((prev) => {
      const current = new Set(prev.failedNodeIds ?? []);
      if (current.has(nodeId)) {
        current.delete(nodeId);
      } else {
        current.add(nodeId);
      }
      return {
        ...prev,
        failedNodeIds: Array.from(current),
      };
    });
    setIsSimulating(true);
  }, []);

  const selectedEdge = useMemo(() => {
    if (selectedEdgeIds.size !== 1 || selectedNodeIds.size > 0) return null;
    const [onlyId] = Array.from(selectedEdgeIds);
    return document.edges.find((edge) => edge.id === onlyId) ?? null;
  }, [selectedEdgeIds, selectedNodeIds, document.edges]);

  const multiSelectionCount = selectedNodeIds.size + selectedEdgeIds.size;

  const handlePinNamedBaseline = useCallback(
    (label = "Baseline A") => {
      const snap = createBaselineSnapshot(
        label,
        document,
        simConfig,
        simulationReport
      );
      setBaselines((prev) => [...prev, snap]);
      setActiveBaselineId(snap.id);
    },
    [document, simConfig, simulationReport]
  );

  const handleSaveCustomTarget = useCallback(
    (input: CustomBaselineTargetInput) => {
      const targetSnap = createCustomTargetBaseline(input, document, simConfig);
      setBaselines((prev) => [...prev, targetSnap]);
      setActiveBaselineId(targetSnap.id);
    },
    [document, simConfig]
  );

  const handleUpdateActiveBaseline = useCallback(() => {
    if (!activeBaseline) return;
    const refreshed = createBaselineSnapshot(
      activeBaseline.label,
      document,
      simConfig,
      simulationReport
    );
    setBaselines((prev) =>
      prev.map((b) =>
        b.id === activeBaseline.id ? { ...refreshed, id: b.id } : b
      )
    );
  }, [activeBaseline, document, simConfig, simulationReport]);

  const handleDeleteBaseline = useCallback((baselineId: string) => {
    setBaselines((prev) => {
      const remaining = prev.filter((b) => b.id !== baselineId);
      setActiveBaselineId((currId) =>
        currId === baselineId ? (remaining[0]?.id ?? null) : currId
      );
      return remaining;
    });
  }, []);

  const handleRestoreBaseline = useCallback(() => {
    if (!activeBaseline || activeBaseline.kind !== "snapshot") return;
    const restoredDoc: ArchitectureDocument = JSON.parse(
      JSON.stringify(activeBaseline.document)
    );
    const restoredConfig: SimulationConfig = JSON.parse(
      JSON.stringify(activeBaseline.config)
    );
    setDocument(restoredDoc);
    setSimConfig(restoredConfig);
    setSelectedNodeIds(new Set());
    setSelectedEdgeIds(new Set());
    setInspectedNodeId(null);
    setValidationReport(null);
    setIsDirty(true);
    setSaveError(null);
  }, [activeBaseline]);

  const handleSelectPreset = useCallback((preset: ArchitecturePreset) => {
    const clonedDoc: ArchitectureDocument = JSON.parse(
      JSON.stringify(preset.document)
    );
    setDocument(clonedDoc);
    setSelectedNodeIds(new Set());
    setSelectedEdgeIds(new Set());
    setInspectedNodeId(null);
    setBaselines([]);
    setActiveBaselineId(null);
    setTracerRouteIndex(0);
    setTracerStepIndex(0);
    setIsTracerPlaying(false);
    setValidationReport(null);
    setSimConfig({
      workload: preset.recommendedWorkload,
      incomingRps: preset.recommendedRps,
      cacheHitRatio: preset.recommendedWorkload === "write-burst" ? 0.1 : 0.75,
      failedNodeIds: [],
    });
    setIsPresetsOpen(false);
    setIsDirty(true);
    setSaveError(null);
  }, []);

  const handleAddStarterNode = useCallback(() => {
    setDocument((prev) => {
      const offset = prev.nodes.length;
      const result = addNodeToDocument(prev, {
        type: "service",
        category: "Compute",
        name: `Service ${offset + 1}`,
        technology: "FastAPI",
        description: "",
        position: {
          x: 120 + (offset % 4) * 220,
          y: 120 + Math.floor(offset / 4) * 140,
        },
        properties: {
          template_id: "backend-service",
        },
      });
      setSelectedNodeIds(new Set([result.createdNode.id]));
      setSelectedEdgeIds(new Set());
      return result.document;
    });
    setIsDirty(true);
    setSaveError(null);
  }, []);

  const handleAddFromCatalog = useCallback(
    (template: CatalogTemplate, dropPosition?: Position) => {
      setDocument((prev) => {
        const offset = prev.nodes.length;
        const result = addNodeToDocument(prev, {
          type: template.type,
          category: template.category,
          name: template.name,
          technology:
            template.technology === "—" || template.technology === "â€”"
              ? ""
              : template.technology,
          description: template.description,
          position: dropPosition ?? {
            x: 120 + (offset % 4) * 220,
            y: 120 + Math.floor(offset / 4) * 140,
          },
          properties: {
            template_id: template.id,
          },
        });
        setSelectedNodeIds(new Set([result.createdNode.id]));
        setSelectedEdgeIds(new Set());
        return result.document;
      });
      setIsDirty(true);
      setSaveError(null);
    },
    []
  );

  const handleUpdateNode = useCallback(
    (nodeId: string, updates: UpdateNodeInput) => {
      setDocument((prev) => {
        const next = updateNodeInDocument(prev, nodeId, updates);
        if (next !== prev) {
          setIsDirty(true);
          setSaveError(null);
        }
        return next;
      });
    },
    []
  );

  const handleMoveNode = useCallback((nodeId: string, position: Position) => {
    setDocument((prev) => {
      const next = moveNodeInDocument(prev, nodeId, position);
      if (next !== prev) {
        setIsDirty(true);
        setSaveError(null);
      }
      return next;
    });
  }, []);

  const handleTidyLayout = useCallback((positions: Record<string, Position>) => {
    setDocument((prev) => {
      let next = prev;
      for (const [nodeId, position] of Object.entries(positions)) {
        next = moveNodeInDocument(next, nodeId, position);
      }
      const nextEdges = next.edges.map((edge) => {
        if (!edge.properties?.waypoints && !edge.properties?.controlPoint) {
          return edge;
        }
        const nextProps = { ...edge.properties };
        delete nextProps.waypoints;
        delete nextProps.controlPoint;
        return { ...edge, properties: nextProps };
      });
      setIsDirty(true);
      setSaveError(null);
      return {
        ...next,
        edges: nextEdges,
      };
    });
  }, []);

  const handleDuplicateNode = useCallback((nodeId: string) => {
    setDocument((prev) => {
      const result = duplicateNodeInDocument(prev, nodeId);
      if (!result) return prev;
      setSelectedNodeIds(new Set([result.duplicatedNode.id]));
      setSelectedEdgeIds(new Set());
      setIsDirty(true);
      setSaveError(null);
      return result.document;
    });
  }, []);

  const handleDeleteNodes = useCallback((nodeIds: string[]) => {
    if (nodeIds.length === 0) return;
    setDocument((prev) => {
      const next = deleteNodesFromDocument(prev, nodeIds);
      if (next !== prev) {
        setIsDirty(true);
        setSaveError(null);
      }
      return next;
    });
    setSimConfig((prev) => {
      if (!prev.failedNodeIds || prev.failedNodeIds.length === 0) return prev;
      return {
        ...prev,
        failedNodeIds: prev.failedNodeIds.filter((id) => !nodeIds.includes(id)),
      };
    });
    setSelectedNodeIds((prev) => {
      const next = new Set(prev);
      for (const id of nodeIds) {
        next.delete(id);
      }
      return next;
    });
    setInspectedNodeId((prev) =>
      prev && nodeIds.includes(prev) ? null : prev
    );
  }, []);

  const handleConnectNodes = useCallback(
    (
      source: string,
      target: string,
      sourceHandle?: string | null,
      targetHandle?: string | null
    ) => {
      setDocument((prev) => {
        const result = addEdgeToDocument(prev, {
          source,
          target,
          label: "",
          type: "http",
        });
        if (!result) return prev;

        const hasExplicitPorts = Boolean(sourceHandle || targetHandle);
        const nextDocument = hasExplicitPorts
          ? {
            ...result.document,
            edges: result.document.edges.map((edge) =>
              edge.id === result.createdEdge.id
                ? {
                  ...edge,
                  properties: {
                    ...(edge.properties ?? {}),
                    ...(sourceHandle ? { sourceHandle } : {}),
                    ...(targetHandle ? { targetHandle } : {}),
                  },
                }
                : edge
            ),
          }
          : result.document;

        setSelectedNodeIds(new Set());
        setSelectedEdgeIds(new Set([result.createdEdge.id]));
        setIsDirty(true);
        setSaveError(null);
        return nextDocument;
      });
    },
    []
  );

  const handleReconnectEdge = useCallback(
    (
      edgeId: string,
      newConnection: {
        source: string;
        target: string;
        sourceHandle?: string | null;
        targetHandle?: string | null;
      }
    ) => {
      setDocument((prev) => {
        let changed = false;
        const nextEdges = prev.edges.map((edge) => {
          if (edge.id !== edgeId) return edge;
          changed = true;
          const nextProps = { ...(edge.properties ?? {}) };
          if (newConnection.sourceHandle) {
            nextProps.sourceHandle = newConnection.sourceHandle;
          }
          if (newConnection.targetHandle) {
            nextProps.targetHandle = newConnection.targetHandle;
          }
          return {
            ...edge,
            source: newConnection.source,
            target: newConnection.target,
            properties: nextProps,
          };
        });

        if (!changed) return prev;
        setIsDirty(true);
        setSaveError(null);
        return {
          ...prev,
          edges: nextEdges,
        };
      });
    },
    []
  );

  const handleUpdateEdge = useCallback(
    (edgeId: string, updates: UpdateEdgeInput) => {
      setDocument((prev) => {
        const next = updateEdgeInDocument(prev, edgeId, updates);
        if (next !== prev) {
          setIsDirty(true);
          setSaveError(null);
        }
        return next;
      });
    },
    []
  );

  const handleChangeEdgeWaypoints = useCallback(
    (edgeId: string, waypoints: Position[]) => {
      setDocument((prev) => {
        let changed = false;
        const nextEdges = prev.edges.map((edge) => {
          if (edge.id !== edgeId) return edge;
          changed = true;
          const nextProps = { ...(edge.properties ?? {}) };
          delete nextProps.controlPoint;
          if (waypoints.length > 0) {
            nextProps.waypoints = waypoints;
          } else {
            delete nextProps.waypoints;
          }
          return {
            ...edge,
            properties: nextProps,
          };
        });

        if (!changed) return prev;
        setIsDirty(true);
        setSaveError(null);
        return {
          ...prev,
          edges: nextEdges,
        };
      });
    },
    []
  );

  const handleDeleteEdges = useCallback((edgeIds: string[]) => {
    if (edgeIds.length === 0) return;
    setDocument((prev) => {
      const next = deleteEdgesFromDocument(prev, edgeIds);
      if (next !== prev) {
        setIsDirty(true);
        setSaveError(null);
      }
      return next;
    });
    setSelectedEdgeIds((prev) => {
      const next = new Set(prev);
      for (const id of edgeIds) {
        next.delete(id);
      }
      return next;
    });
  }, []);

  const handleClearDesign = useCallback(() => {
    setDocument((prev) => ({
      ...prev,
      nodes: [],
      edges: [],
    }));
    setSelectedNodeIds(new Set());
    setSelectedEdgeIds(new Set());
    setInspectedNodeId(null);
    setBaselines([]);
    setActiveBaselineId(null);
    setTracerRouteIndex(0);
    setTracerStepIndex(0);
    setIsTracerPlaying(false);
    setValidationReport(null);
    setIsSimulating(false);
    setSimConfig((prev) => ({
      ...prev,
      failedNodeIds: [],
    }));
    setIsDirty(true);
    setSaveError(null);
  }, []);

  const handleSelectNodes = useCallback(
    (nodeIds: string[]) => {
      setSelectedNodeIds(new Set(nodeIds));
      if (nodeIds.length > 0) {
        setSelectedEdgeIds(new Set());
        requestPanelTab("inspect");
      }
    },
    [requestPanelTab]
  );

  const handleSelectEdges = useCallback(
    (edgeIds: string[]) => {
      setSelectedEdgeIds(new Set(edgeIds));
      if (edgeIds.length > 0) {
        setSelectedNodeIds(new Set());
        requestPanelTab("inspect");
      }
    },
    [requestPanelTab]
  );

  const handleSelectElements = useCallback(
    (nodeIds: string[], edgeIds: string[]) => {
      setSelectedNodeIds(new Set(nodeIds));
      setSelectedEdgeIds(new Set(edgeIds));
    },
    []
  );

  const handleApplyAutoFix = useCallback(
    (recommendation: AdvisorRecommendation) => {
      if (!recommendation.autoFix) return;
      const applyFix = recommendation.autoFix.apply;
      setDocument((prev) => {
        const next = applyFix(prev);
        if (next === prev) return prev;
        setValidationReport(null);
        setIsDirty(true);
        setSaveError(null);
        return next;
      });
    },
    []
  );

  const handleRunValidation = useCallback(async () => {
    setIsValidating(true);
    setValidationError(null);
    try {
      const report = await validateArchitecture(document);

      const paramFindings = [...report.findings];
      for (const node of document.nodes) {
        const props = node.properties ?? {};
        const key =
          `${props.template_id ?? ""} ${node.type} ${node.category}`.toLowerCase();

        if (
          props.replicas === 1 &&
          !key.includes("user") &&
          !key.includes("external")
        ) {
          paramFindings.push({
            rule_id: `param-spof-${node.id}`,
            severity: "warning",
            category: "Reliability",
            title: `Single replica configured on ${node.name}`,
            message: `${node.name} has replicas set to 1, creating a single point of failure under node downtime or maintenance.`,
            evidence: `${node.name} (${node.id}) has replicas = 1`,
            recommendation:
              "Increase Replicas to at least 2 in the component's Capacity & Speed panel.",
            affected_node_ids: [node.id],
            affected_edge_ids: [],
          });
        }

        if (typeof props.hit_ratio_pct === "number" && props.hit_ratio_pct < 40) {
          paramFindings.push({
            rule_id: `param-cache-hit-${node.id}`,
            severity: "warning",
            category: "Performance",
            title: `Low cache hit ratio (${props.hit_ratio_pct}%) on ${node.name}`,
            message:
              "A hit ratio below 40% forwards most requests to origin databases and increases tail latency.",
            evidence: `${node.name} (${node.id}) hit_ratio_pct = ${props.hit_ratio_pct}%`,
            recommendation:
              "Increase Cache Hit Ratio or review TTL/eviction strategy.",
            affected_node_ids: [node.id],
            affected_edge_ids: [],
          });
        }

        if (typeof props.timeout_ms === "number" && props.timeout_ms < 250) {
          paramFindings.push({
            rule_id: `param-timeout-${node.id}`,
            severity: "error",
            category: "Resilience",
            title: `Aggressive timeout (${props.timeout_ms} ms) on ${node.name}`,
            message:
              "Timeouts under 250 ms can trigger premature cascading retries during minor network jitter.",
            evidence: `${node.name} (${node.id}) timeout_ms = ${props.timeout_ms} ms`,
            recommendation: "Raise Timeout to at least 500–2000 ms.",
            affected_node_ids: [node.id],
            affected_edge_ids: [],
          });
        }
      }

      const errors = paramFindings.filter((f) => f.severity === "error").length;
      const warnings = paramFindings.filter(
        (f) => f.severity === "warning"
      ).length;
      const info = paramFindings.filter((f) => f.severity === "info").length;

      setValidationReport({
        ...report,
        valid: errors === 0,
        findings: paramFindings,
        summary: {
          total: paramFindings.length,
          errors,
          warnings,
          info,
        },
      });
    } catch (error) {
      setValidationError(
        getApiErrorMessage(error, "Unable to validate architecture right now.")
      );
    } finally {
      setIsValidating(false);
    }
  }, [document]);

  const handleDismissTourBanner = useCallback(() => {
    setIsTourBannerDismissed(true);
    try {
      window.localStorage.setItem(TOUR_BANNER_DISMISSED_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleStartTour = useCallback(() => {
    setTourStep(1);
  }, []);

  const handleGoToTourStep = useCallback(
    (nextStep: GuidedTourStep) => {
      setTourStep(nextStep);
      if (nextStep === 3 || nextStep === 4) {
        requestPanelTab("diagnostics", "simulation");
      } else if (nextStep === 5) {
        requestPanelTab("diagnostics", "advisor");
      } else if (nextStep === 6) {
        requestPanelTab("diagnostics", "validation");
      }
    },
    [requestPanelTab]
  );

  const handleTourStepLoadStarter = useCallback(() => {
    const starterDoc = buildGuidedTourStarterDocument();
    setDocument(starterDoc);
    setSelectedNodeIds(new Set());
    setSelectedEdgeIds(new Set());
    setInspectedNodeId(null);
    setBaselines([]);
    setActiveBaselineId(null);
    setIsTracing(false);
    setIsTracerPlaying(false);
    setValidationReport(null);
    setIsSimulating(false);
    setSimConfig({
      workload: "web-read",
      incomingRps: 600,
      cacheHitRatio: 0.7,
      failedNodeIds: [],
    });
    setIsDirty(true);
    setSaveError(null);
    setTourStep(2);
  }, []);

  const handleTourStepInspectAndTidy = useCallback(() => {
    const workingDoc =
      document.nodes.length > 0 ? document : buildGuidedTourStarterDocument();
    const layoutPositions = computeTidyArchitectureLayout(workingDoc);
    let arranged = workingDoc;
    for (const [nodeId, position] of Object.entries(layoutPositions)) {
      arranged = moveNodeInDocument(arranged, nodeId, position);
    }
    setDocument(arranged);

    const targetNode =
      arranged.nodes.find((n) => n.id === "tour-api") ??
      arranged.nodes.find((n) => n.type === "service") ??
      arranged.nodes[0];

    if (targetNode) {
      setSelectedNodeIds(new Set([targetNode.id]));
      setSelectedEdgeIds(new Set());
      requestPanelTab("inspect");
    }
    setIsDirty(true);
    setTourStep(3);
  }, [document, requestPanelTab]);

  const handleTourStepTriggerSpike = useCallback(() => {
    const spikeConfig: SimulationConfig = {
      workload: "web-read",
      incomingRps: 2800,
      cacheHitRatio: 0.7,
      failedNodeIds: [],
    };
    setSimConfig(spikeConfig);
    setIsSimulating(true);

    const report = runArchitectureSimulation(document, spikeConfig);
    const bottleneckIds = getSimulationBottleneckIds(report);
    const firstBottleneckId =
      bottleneckIds[0] ??
      document.nodes.find((n) => n.id === "tour-api")?.id ??
      document.nodes[0]?.id;

    if (firstBottleneckId) {
      setSelectedNodeIds(new Set([firstBottleneckId]));
      setSelectedEdgeIds(new Set());
    }

    requestPanelTab("diagnostics", "simulation");
    setTourStep(4);
  }, [document, requestPanelTab]);

  const handleTourStepStartTracerAndBaseline = useCallback(() => {
    const activeConfig = isSimulating
      ? simConfig
      : {
        workload: "web-read" as const,
        incomingRps: 2800,
        cacheHitRatio: 0.7,
        failedNodeIds: [],
      };
    if (!isSimulating) {
      setSimConfig(activeConfig);
      setIsSimulating(true);
    }

    const currentReport = runArchitectureSimulation(document, activeConfig);
    const snap = createBaselineSnapshot(
      "Baseline A (Pre-Fix)",
      document,
      activeConfig,
      currentReport
    );
    setBaselines((prev) => (prev.length > 0 ? prev : [snap]));
    setActiveBaselineId((prev) => prev ?? snap.id);

    setIsTracing(true);
    setTracerScenario("all");
    setTracerRouteIndex(0);
    setTracerStepIndex(0);

    requestPanelTab("diagnostics", "advisor");
    setTourStep(5);
  }, [document, isSimulating, simConfig, requestPanelTab]);

  const handleTourStepApplyAdvisorFix = useCallback(() => {
    if (topAutoFixRecommendation?.autoFix) {
      handleApplyAutoFix(topAutoFixRecommendation);
    }
    requestPanelTab("diagnostics", "validation");
    setTourStep(6);
  }, [topAutoFixRecommendation, handleApplyAutoFix, requestPanelTab]);

  const handleTourStepRunValidation = useCallback(() => {
    void handleRunValidation();
    requestPanelTab("diagnostics", "validation");
    setTourStep(7);
  }, [handleRunValidation, requestPanelTab]);

  const handleTourStepOpenDocsPreview = useCallback(() => {
    setIsDocsModalOpen(true);
  }, []);

  const handleCloseTour = useCallback(() => {
    setTourStep(0);
  }, []);

  const handleImportJsonFile = useCallback(async (file: File) => {
    setImportExportError(null);
    try {
      const text = await file.text();
      const result = parseAndValidateArchitectureJson(text);
      if (!result.ok) {
        setImportExportError(`JSON import failed: ${result.error}`);
        return;
      }
      setDocument(result.document);
      setSelectedNodeIds(new Set());
      setSelectedEdgeIds(new Set());
      setInspectedNodeId(null);
      setBaselines([]);
      setActiveBaselineId(null);
      setTracerRouteIndex(0);
      setTracerStepIndex(0);
      setIsTracerPlaying(false);
      setValidationReport(null);
      setIsDirty(true);
      setSaveError(null);
    } catch {
      setImportExportError("Unable to read the selected JSON file.");
    }
  }, []);

  const handleExportJson = useCallback(() => {
    setImportExportError(null);
    downloadArchitectureJson(document, project.name);
  }, [document, project.name]);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const saved = await updateProject(project.id, {
        architecture_json: document,
      });
      setDocument(saved.architecture_json);
      setIsDirty(false);
      onProjectSaved(saved);
    } catch (error) {
      setSaveError(
        getApiErrorMessage(
          error,
          "Failed to save project. Your local edits have been preserved."
        )
      );
    } finally {
      setIsSaving(false);
    }
  }, [project.id, document, onProjectSaved]);

  const handleBackRequest = useCallback(() => {
    if (isDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    onNavigateDashboard();
  }, [isDirty, onNavigateDashboard]);

  let saveStatusLabel = "Saved";
  let saveStatusTone: BadgeTone = "success";
  if (isSaving) {
    saveStatusLabel = "Saving...";
    saveStatusTone = "info";
  } else if (saveError) {
    saveStatusLabel = "Save failed";
    saveStatusTone = "danger";
  } else if (isDirty) {
    saveStatusLabel = "Unsaved changes";
    saveStatusTone = "warning";
  }

  let validationBadgeLabel = "Not run";
  let validationBadgeTone: BadgeTone = "neutral";
  if (validationReport) {
    const total = validationReport.summary.total;
    validationBadgeLabel = `${total} ${total === 1 ? "finding" : "findings"}`;
    if (validationReport.summary.errors > 0) {
      validationBadgeTone = "danger";
    } else if (validationReport.summary.warnings > 0) {
      validationBadgeTone = "warning";
    } else if (total === 0) {
      validationBadgeTone = "success";
    } else {
      validationBadgeTone = "info";
    }
  }

  let advisorBadgeLabel = `${advisorRecommendations.length}`;
  let advisorBadgeTone: BadgeTone = "success";
  if (advisorRecommendations.some((r) => r.severity === "critical")) {
    advisorBadgeTone = "danger";
  } else if (advisorRecommendations.some((r) => r.severity === "warning")) {
    advisorBadgeTone = "warning";
  } else if (advisorRecommendations.length > 0) {
    advisorBadgeTone = "info";
  }

  const tourOverlay =
    tourStep > 0 ? (
      <GuidedTourOverlay
        step={tourStep}
        hasNodes={document.nodes.length > 0}
        isBannerDismissed={isTourBannerDismissed}
        simulationReport={simulationReport}
        topAutoFixRecommendation={topAutoFixRecommendation}
        hasBaseline={baselines.length > 0}
        isTracing={isTracing}
        hasValidationReport={validationReport !== null}
        onStartTour={handleStartTour}
        onDismissBanner={handleDismissTourBanner}
        onGoToStep={handleGoToTourStep}
        onStepLoadStarter={handleTourStepLoadStarter}
        onStepInspectAndTidy={handleTourStepInspectAndTidy}
        onStepTriggerSpike={handleTourStepTriggerSpike}
        onStepStartTracerAndBaseline={handleTourStepStartTracerAndBaseline}
        onStepApplyAdvisorFix={handleTourStepApplyAdvisorFix}
        onStepRunValidation={handleTourStepRunValidation}
        onStepOpenDocsPreview={handleTourStepOpenDocsPreview}
        onCloseTour={handleCloseTour}
      />
    ) : null;

  let bannerContent: ReactNode = tourOverlay;
  if (saveError) {
    bannerContent = (
      <div className="space-y-2">
        <ErrorState
          title="Save failed"
          message={saveError}
          onRetry={() => void handleSave()}
          retryLabel="Retry Save"
        />
        {tourOverlay}
      </div>
    );
  } else if (importExportError) {
    bannerContent = (
      <div className="space-y-2">
        <ErrorState
          title="Import / Export Error"
          message={importExportError}
          onRetry={() => setImportExportError(null)}
          retryLabel="Dismiss"
        />
        {tourOverlay}
      </div>
    );
  }

  return (
    <CurrencyProvider>
      <WorkspaceShell
        projectName={project.name}
        saveStatusLabel={saveStatusLabel}
        saveStatusTone={saveStatusTone}
        canSave={isDirty}
        isSaving={isSaving}
        onSave={() => void handleSave()}
        onValidate={() => void handleRunValidation()}
        isValidating={isValidating}
        onSimulate={() => {
          setIsSimulating((prev) => {
            const next = !prev;
            if (next) {
              requestPanelTab("diagnostics", "simulation");
            }
            return next;
          });
        }}
        isSimulating={isSimulating}
        onStartTour={handleStartTour}
        isTourActive={tourStep > 0}
        onOpenDocsModal={() => setIsDocsModalOpen(true)}
        onOpenPresets={() => setIsPresetsOpen(true)}
        presetCount={ARCHITECTURE_PRESETS.length}
        onImportJsonFile={(file) => void handleImportJsonFile(file)}
        onExportJson={handleExportJson}
        healthState={healthState}
        onRecheckHealth={onRecheckHealth}
        onNavigateDashboard={handleBackRequest}
        bannerSlot={bannerContent}
        requestedStudioTab={requestedStudioTab}
        hasSelection={selectedNodeIds.size > 0 || selectedEdgeIds.size > 0}
        catalogSlot={<CatalogPanel onAddTemplate={handleAddFromCatalog} />}
        canvasSlot={
          <ArchitectureCanvas
            document={document}
            selectedNodeIds={selectedNodeIds}
            selectedEdgeIds={selectedEdgeIds}
            simulationReport={simulationReport}
            tracerActiveNodeId={activeTracerHop?.nodeId ?? null}
            tracerTraversedEdgeIds={tracerTraversedEdgeIds}
            onSelectNodes={handleSelectNodes}
            onSelectEdges={handleSelectEdges}
            onMoveNode={handleMoveNode}
            onTidyLayout={handleTidyLayout}
            onDuplicateNode={handleDuplicateNode}
            onDeleteNodes={handleDeleteNodes}
            onConnectNodes={handleConnectNodes}
            onReconnectEdge={handleReconnectEdge}
            onDeleteEdges={handleDeleteEdges}
            onChangeEdgeWaypoints={handleChangeEdgeWaypoints}
            onDropTemplate={handleAddFromCatalog}
            onAddStarterNode={handleAddStarterNode}
            onClearCanvas={() => setConfirmClearOpen(true)}
            onInspectNode={setInspectedNodeId}
          />
        }
        propertiesSlot={
          <PropertiesPanel
            selectedNode={selectedNode}
            selectedNodeIncomingRps={selectedNodeIncomingRps}
            isNodeFailed={isSelectedNodeFailed}
            onToggleNodeFailure={handleToggleNodeFailure}
            selectedEdge={selectedEdge}
            nodesById={nodesById}
            multiSelectionCount={multiSelectionCount}
            onUpdateNode={handleUpdateNode}
            onDeleteNode={(id) => handleDeleteNodes([id])}
            onInspectInternals={setInspectedNodeId}
            onUpdateEdge={handleUpdateEdge}
            onDeleteEdge={(id) => handleDeleteEdges([id])}
          />
        }
        validationBadgeLabel={validationBadgeLabel}
        validationBadgeTone={validationBadgeTone}
        validationSlot={
          <ValidationDrawer
            report={validationReport}
            isValidating={isValidating}
            error={validationError}
            onRunValidation={() => void handleRunValidation()}
            onSelectElements={handleSelectElements}
          />
        }
        simulationSlot={
          <SimulationDrawer
            isRunning={isSimulating}
            config={simConfig}
            report={simulationReport}
            hasBaseline={baselines.length > 0}
            onPinBaseline={() => handlePinNamedBaseline("Baseline A")}
            comparatorSlot={
              snapshotComparison && activeBaseline ? (
                <SnapshotComparatorBar
                  baselines={baselines}
                  activeBaselineId={activeBaseline.id}
                  comparison={snapshotComparison}
                  onSelectBaseline={setActiveBaselineId}
                  onSaveNamedBaseline={handlePinNamedBaseline}
                  onSaveCustomTarget={handleSaveCustomTarget}
                  onUpdateBaseline={handleUpdateActiveBaseline}
                  onRestoreBaseline={handleRestoreBaseline}
                  onDeleteBaseline={handleDeleteBaseline}
                />
              ) : null
            }
            isTracing={isTracing}
            onToggleTracer={() => {
              setIsTracing((prev) => {
                const next = !prev;
                if (next) {
                  setTracerRouteIndex(0);
                  setTracerStepIndex(0);
                } else {
                  setIsTracerPlaying(false);
                }
                return next;
              });
            }}
            tracerSlot={
              <PacketTracerBar
                journeys={tracerJourneys}
                activeRouteIndex={tracerRouteIndex}
                activeStepIndex={tracerStepIndex}
                showAllRoutesOnCanvas={showAllRoutesOnCanvas}
                isPlaying={isTracerPlaying}
                scenario={tracerScenario}
                onChangeScenario={(nextScenario) => {
                  setTracerScenario(nextScenario);
                  setTracerRouteIndex(0);
                  setTracerStepIndex(0);
                }}
                onChangeRoute={(nextRouteIdx) => {
                  setTracerRouteIndex(nextRouteIdx);
                  setTracerStepIndex(0);
                }}
                onToggleShowAllRoutes={() =>
                  setShowAllRoutesOnCanvas((prev) => !prev)
                }
                onChangeStep={setTracerStepIndex}
                onTogglePlay={() => setIsTracerPlaying((prev) => !prev)}
                onInspectNode={setInspectedNodeId}
                onClose={() => {
                  setIsTracing(false);
                  setIsTracerPlaying(false);
                }}
              />
            }
            onChangeConfig={setSimConfig}
            onStartSimulation={() => setIsSimulating(true)}
            onStopSimulation={() => setIsSimulating(false)}
            onSelectNode={(nodeId) => handleSelectNodes([nodeId])}
          />
        }
        advisorBadgeLabel={advisorBadgeLabel}
        advisorBadgeTone={advisorBadgeTone}
        advisorSlot={
          <AdvisorDrawer
            recommendations={advisorRecommendations}
            isSimulating={isSimulating}
            nodesById={nodesById}
            onSelectNodes={handleSelectNodes}
            onApplyAutoFix={handleApplyAutoFix}
            onStartSimulation={() => setIsSimulating(true)}
          />
        }
      />

      <ComponentInternalsModal
        node={inspectedNode}
        metric={inspectedNodeMetric}
        onClose={() => setInspectedNodeId(null)}
      />

      <PresetGalleryModal
        open={isPresetsOpen}
        hasExistingNodes={document.nodes.length > 0}
        onSelectPreset={handleSelectPreset}
        onClose={() => setIsPresetsOpen(false)}
      />

      <DocumentationExportModal
        open={isDocsModalOpen}
        onClose={() => setIsDocsModalOpen(false)}
        generatorInput={{
          projectName: project.name,
          document,
          simConfig,
          simulationReport,
          validationReport,
          advisorRecommendations,
          snapshotComparison,
          tracerJourneys,
        }}
      />

      <ConfirmDialog
        open={confirmDiscardOpen}
        destructive
        title="Discard unsaved changes?"
        description="You have unsaved architecture edits. Leaving now will discard changes made since your last save."
        confirmLabel="Discard Changes"
        onConfirm={() => {
          setConfirmDiscardOpen(false);
          onNavigateDashboard();
        }}
        onCancel={() => setConfirmDiscardOpen(false)}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        destructive
        title="Clear entire system design?"
        description={`This will remove all ${document.nodes.length} component${document.nodes.length === 1 ? "" : "s"} and ${document.edges.length} connection${document.edges.length === 1 ? "" : "s"} from the canvas. You can still undo by reloading before saving.`}
        confirmLabel="Clear Everything"
        onConfirm={() => {
          setConfirmClearOpen(false);
          handleClearDesign();
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </CurrencyProvider>
  );
}