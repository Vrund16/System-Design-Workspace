import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type EdgeTypes,
  type NodeMouseHandler,
  type NodeTypes,
  type OnEdgesChange,
  type OnNodesChange,
  type OnReconnect,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRightLeft,
  Copy,
  Eraser,
  LayoutGrid,
  Maximize2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type DragEvent,
} from "react";

import type { CatalogTemplate } from "../../api/catalog";
import { Button } from "../../components/ui";
import type { ArchitectureDocument, Position } from "../../types/architecture";
import { CATALOG_DND_MIME } from "../catalog/CatalogPanel";
import type { SimulationReport } from "../simulation/simulationEngine";
import {
  extractFinitePosition,
  toFlowElements,
  type ArchitectureFlowEdge,
  type ArchitectureFlowNode,
} from "./adapter";
import { ArchitectureEdgeLine } from "./ArchitectureEdgeLine";
import { ArchitectureNodeCard } from "./ArchitectureNodeCard";
import { computeTidyArchitectureLayout } from "./autoLayout";

const NODE_TYPES: NodeTypes = {
  architectureNode: ArchitectureNodeCard,
};

const EDGE_TYPES: EdgeTypes = {
  architectureEdge: ArchitectureEdgeLine,
};

function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("[contenteditable='true']"));
}

export interface ArchitectureCanvasProps {
  document: ArchitectureDocument;
  selectedNodeIds: ReadonlySet<string>;
  selectedEdgeIds: ReadonlySet<string>;
  simulationReport?: SimulationReport | null;
  tracerActiveNodeId?: string | null;
  tracerTraversedEdgeIds?: ReadonlySet<string>;
  onSelectNodes: (nodeIds: string[]) => void;
  onSelectEdges: (edgeIds: string[]) => void;
  onMoveNode: (nodeId: string, position: Position) => void;
  onTidyLayout?: (positions: Record<string, Position>) => void;
  onDuplicateNode: (nodeId: string) => void;
  onDeleteNodes: (nodeIds: string[]) => void;
  onConnectNodes: (
    source: string,
    target: string,
    sourceHandle?: string | null,
    targetHandle?: string | null
  ) => void;
  onReconnectEdge?: (
    edgeId: string,
    newConnection: {
      source: string;
      target: string;
      sourceHandle?: string | null;
      targetHandle?: string | null;
    }
  ) => void;
  onDeleteEdges: (edgeIds: string[]) => void;
  onChangeEdgeWaypoints?: (edgeId: string, waypoints: Position[]) => void;
  onDropTemplate?: (template: CatalogTemplate, position: Position) => void;
  onAddStarterNode?: () => void;
  onClearCanvas?: () => void;
  onInspectNode?: (nodeId: string) => void;
}

function CanvasInner({
  document,
  selectedNodeIds,
  selectedEdgeIds,
  simulationReport,
  tracerActiveNodeId,
  tracerTraversedEdgeIds,
  onSelectNodes,
  onSelectEdges,
  onMoveNode,
  onTidyLayout,
  onDuplicateNode,
  onDeleteNodes,
  onConnectNodes,
  onReconnectEdge,
  onDeleteEdges,
  onChangeEdgeWaypoints,
  onDropTemplate,
  onAddStarterNode,
  onClearCanvas,
  onInspectNode,
}: ArchitectureCanvasProps) {
  const { fitView, screenToFlowPosition } = useReactFlow();
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null);

  const activeConnectSourceId = useMemo(() => {
    if (!connectSourceId) return null;
    return document.nodes.some((n) => n.id === connectSourceId)
      ? connectSourceId
      : null;
  }, [connectSourceId, document.nodes]);

  const handleTidyDiagram = useCallback(() => {
    if (document.nodes.length === 0) return;
    const layoutPositions = computeTidyArchitectureLayout(document);
    if (onTidyLayout) {
      onTidyLayout(layoutPositions);
    } else {
      for (const [nodeId, pos] of Object.entries(layoutPositions)) {
        onMoveNode(nodeId, pos);
      }
    }
    requestAnimationFrame(() => {
      void fitView({ padding: 0.2, duration: 220 });
    });
  }, [document, onTidyLayout, onMoveNode, fitView]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableEventTarget(event.target)) return;

      if (event.key === "Escape") {
        if (activeConnectSourceId) {
          setConnectSourceId(null);
        } else if (selectedNodeIds.size > 0 || selectedEdgeIds.size > 0) {
          onSelectNodes([]);
          onSelectEdges([]);
        }
        return;
      }

      const isMod = event.metaKey || event.ctrlKey;
      if (!isMod) return;

      const lower = event.key.toLowerCase();
      if (lower === "d" && selectedNodeIds.size === 1) {
        event.preventDefault();
        const [onlyId] = Array.from(selectedNodeIds);
        if (onlyId) onDuplicateNode(onlyId);
      } else if (lower === "l" && document.nodes.length > 0) {
        event.preventDefault();
        handleTidyDiagram();
      } else if (lower === "a" && document.nodes.length > 0) {
        event.preventDefault();
        onSelectNodes(document.nodes.map((n) => n.id));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activeConnectSourceId,
    selectedNodeIds,
    selectedEdgeIds,
    document.nodes,
    onDuplicateNode,
    onSelectNodes,
    onSelectEdges,
    handleTidyDiagram,
  ]);

  const { nodes, edges } = useMemo(
    () =>
      toFlowElements(document, selectedNodeIds, selectedEdgeIds, {
        connectSourceId: activeConnectSourceId,
        simulationReport,
        tracerActiveNodeId,
        tracerTraversedEdgeIds,
        onChangeEdgeWaypoints,
      }),
    [
      document,
      selectedNodeIds,
      selectedEdgeIds,
      activeConnectSourceId,
      simulationReport,
      tracerActiveNodeId,
      tracerTraversedEdgeIds,
      onChangeEdgeWaypoints,
    ]
  );

  const selectedNodeList = useMemo(
    () => Array.from(selectedNodeIds),
    [selectedNodeIds]
  );
  const selectedEdgeList = useMemo(
    () => Array.from(selectedEdgeIds),
    [selectedEdgeIds]
  );

  const handleNodesChange: OnNodesChange<ArchitectureFlowNode> = useCallback(
    (changes) => {
      const removedIds: string[] = [];
      let selectionChanged = false;
      const nextSelection = new Set(selectedNodeIds);

      for (const change of changes) {
        if (change.type === "position" && change.position) {
          const validPos = extractFinitePosition(change.position);
          if (validPos) {
            onMoveNode(change.id, validPos);
          }
        } else if (change.type === "remove") {
          removedIds.push(change.id);
          nextSelection.delete(change.id);
          selectionChanged = true;
        } else if (change.type === "select") {
          if (change.selected) {
            nextSelection.add(change.id);
          } else {
            nextSelection.delete(change.id);
          }
          selectionChanged = true;
        }
      }

      if (removedIds.length > 0) {
        onDeleteNodes(removedIds);
      }
      if (selectionChanged) {
        onSelectNodes(Array.from(nextSelection));
      }
    },
    [selectedNodeIds, onMoveNode, onDeleteNodes, onSelectNodes]
  );

  const handleEdgesChange: OnEdgesChange<ArchitectureFlowEdge> = useCallback(
    (changes) => {
      const removedIds: string[] = [];
      let selectionChanged = false;
      const nextSelection = new Set(selectedEdgeIds);

      for (const change of changes) {
        if (change.type === "remove") {
          removedIds.push(change.id);
          nextSelection.delete(change.id);
          selectionChanged = true;
        } else if (change.type === "select") {
          if (change.selected) {
            nextSelection.add(change.id);
          } else {
            nextSelection.delete(change.id);
          }
          selectionChanged = true;
        }
      }

      if (removedIds.length > 0) {
        onDeleteEdges(removedIds);
      }
      if (selectionChanged) {
        onSelectEdges(Array.from(nextSelection));
      }
    },
    [selectedEdgeIds, onDeleteEdges, onSelectEdges]
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (
        connection.source &&
        connection.target &&
        connection.source !== connection.target
      ) {
        onConnectNodes(
          connection.source,
          connection.target,
          connection.sourceHandle,
          connection.targetHandle
        );
        setConnectSourceId(null);
      }
    },
    [onConnectNodes]
  );

  const handleReconnect: OnReconnect<ArchitectureFlowEdge> = useCallback(
    (oldEdge, newConnection) => {
      if (
        newConnection.source &&
        newConnection.target &&
        newConnection.source !== newConnection.target
      ) {
        onReconnectEdge?.(oldEdge.id, {
          source: newConnection.source,
          target: newConnection.target,
          sourceHandle: newConnection.sourceHandle,
          targetHandle: newConnection.targetHandle,
        });
      }
    },
    [onReconnectEdge]
  );

  const handleNodeClick: NodeMouseHandler<ArchitectureFlowNode> = useCallback(
    (_event, node) => {
      if (activeConnectSourceId) {
        if (node.id !== activeConnectSourceId) {
          onConnectNodes(activeConnectSourceId, node.id);
        }
        setConnectSourceId(null);
      }
    },
    [activeConnectSourceId, onConnectNodes]
  );

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();

      const raw =
        event.dataTransfer.getData(CATALOG_DND_MIME) ||
        event.dataTransfer.getData("text/plain");
      if (!raw || !onDropTemplate) return;

      let template: CatalogTemplate;
      try {
        template = JSON.parse(raw) as CatalogTemplate;
      } catch {
        return;
      }

      const flowPos = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const snappedPosition: Position = {
        x: Math.round((flowPos.x - 96) / 20) * 20,
        y: Math.round((flowPos.y - 36) / 20) * 20,
      };

      onDropTemplate(template, snappedPosition);
    },
    [screenToFlowPosition, onDropTemplate]
  );

  const hasSelection =
    selectedNodeList.length > 0 || selectedEdgeList.length > 0;
  const hasElements = document.nodes.length > 0 || document.edges.length > 0;

  const handleDeleteSelected = () => {
    if (selectedNodeList.length > 0) {
      onDeleteNodes(selectedNodeList);
    }
    if (selectedEdgeList.length > 0) {
      onDeleteEdges(selectedEdgeList);
    }
  };

  return (
    <div
      className="relative h-full w-full"
      data-testid="architecture-canvas"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div className="absolute top-3 left-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-nowrap items-center gap-1.5 overflow-x-auto rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 shadow-xs backdrop-blur-xs sm:gap-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {onAddStarterNode ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={onAddStarterNode}
            leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Add Sample Node
          </Button>
        ) : null}

        {activeConnectSourceId ? (
          <Button
            variant="primary"
            size="sm"
            onClick={() => setConnectSourceId(null)}
            leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Cancel Connect
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            disabled={selectedNodeList.length !== 1 || document.nodes.length < 2}
            onClick={() => {
              if (selectedNodeList.length === 1) {
                setConnectSourceId(selectedNodeList[0]);
              }
            }}
            title="Select a node, click Connect, then click a target node"
            leftIcon={
              <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
            }
          >
            Connect
          </Button>
        )}

        <Button
          variant="secondary"
          size="sm"
          disabled={selectedNodeList.length !== 1}
          onClick={() => {
            if (selectedNodeList.length === 1) {
              onDuplicateNode(selectedNodeList[0]);
            }
          }}
          title="Duplicate selected node (Ctrl/Cmd+D)"
          leftIcon={<Copy className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Duplicate
        </Button>

        <Button
          variant="secondary"
          size="sm"
          disabled={!hasSelection}
          onClick={handleDeleteSelected}
          title="Delete selected elements (Delete / Backspace)"
          leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Delete
        </Button>

        <Button
          variant="secondary"
          size="sm"
          disabled={document.nodes.length === 0}
          onClick={handleTidyDiagram}
          title="Auto-arrange nodes into clean left-to-right architectural layers (Ctrl/Cmd+L)"
          leftIcon={<LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Tidy Diagram
        </Button>

        {onClearCanvas ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={!hasElements}
            onClick={onClearCanvas}
            title="Clear all components and connections from the canvas"
            leftIcon={<Eraser className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Clear All
          </Button>
        ) : null}

        <Button
          variant="ghost"
          size="sm"
          onClick={() => void fitView({ padding: 0.2 })}
          leftIcon={<Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Fit View
        </Button>
      </div>

      {activeConnectSourceId ? (
        <div className="absolute top-16 left-3 z-10 max-w-[calc(100%-1.5rem)] rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-900 shadow-xs">
          Click any highlighted target component to connect (or press Esc to
          cancel).
        </div>
      ) : null}

      {document.nodes.length === 0 ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
          <div className="pointer-events-auto max-w-sm rounded-xl border border-dashed border-slate-300 bg-white/95 p-6 text-center shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Empty Architecture Canvas
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Drag or select a component from the catalog panel to place it on
              the canvas, or add a sample component to begin.
            </p>
            {onAddStarterNode ? (
              <div className="mt-4">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={onAddStarterNode}
                  leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Add Sample Component
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onlyRenderVisibleElements
        connectionMode={ConnectionMode.Loose}
        connectionRadius={45}
        edgesReconnectable
        reconnectRadius={24}
        connectionLineStyle={{ stroke: "#38bdf8", strokeWidth: 2.5 }}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={handleConnect}
        onReconnect={handleReconnect}
        onNodeClick={handleNodeClick}
        onNodeDoubleClick={(_event, node) => onInspectNode?.(node.id)}
        onPaneClick={() => {
          setConnectSourceId(null);
          onSelectNodes([]);
          onSelectEdges([]);
        }}
        deleteKeyCode={["Backspace", "Delete"]}
        fitView
        minZoom={0.25}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#cbd5e1"
        />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}

export function ArchitectureCanvas(props: ArchitectureCanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}