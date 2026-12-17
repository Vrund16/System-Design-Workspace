import {
    Activity,
    AlertTriangle,
    Link2,
    Microscope,
    Minus,
    Plus,
    PowerOff,
    SlidersHorizontal,
    Trash2,
} from "lucide-react";

import { Badge, Button, EmptyState } from "../../components/ui";
import type {
    ArchitectureEdge,
    ArchitectureNode,
} from "../../types/architecture";
import type { UpdateEdgeInput, UpdateNodeInput } from "../architecture";

export interface PropertiesPanelProps {
    selectedNode: ArchitectureNode | null;
    selectedNodeIncomingRps?: number;
    isNodeFailed?: boolean;
    onToggleNodeFailure?: (nodeId: string) => void;
    selectedEdge: ArchitectureEdge | null;
    nodesById: Map<string, ArchitectureNode>;
    multiSelectionCount: number;
    onUpdateNode: (nodeId: string, updates: UpdateNodeInput) => void;
    onDeleteNode: (nodeId: string) => void;
    onInspectInternals?: (nodeId: string) => void;
    onUpdateEdge: (edgeId: string, updates: UpdateEdgeInput) => void;
    onDeleteEdge: (edgeId: string) => void;
}

const REPLICA_PRESETS = [1, 2, 3, 5];

export function PropertiesPanel({
    selectedNode,
    selectedNodeIncomingRps = 0,
    isNodeFailed = false,
    onToggleNodeFailure,
    selectedEdge,
    nodesById,
    multiSelectionCount,
    onUpdateNode,
    onDeleteNode,
    onInspectInternals,
    onUpdateEdge,
    onDeleteEdge,
}: PropertiesPanelProps) {
    if (multiSelectionCount > 1) {
        return (
            <EmptyState
                icon={<SlidersHorizontal className="h-5 w-5" aria-hidden="true" />}
                title={`${multiSelectionCount} elements selected`}
                description="Select a single node or connection to edit its properties."
            />
        );
    }

    /* ── Edge Inspector ─────────────────────────────────── */
    if (selectedEdge) {
        const sourceNode = nodesById.get(selectedEdge.source);
        const targetNode = nodesById.get(selectedEdge.target);

        return (
            <div className="space-y-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <div className="flex items-start gap-2">
                        <Link2
                            className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600"
                            aria-hidden="true"
                        />
                        <div className="min-w-0">
                            <h3 className="truncate text-xs font-semibold text-slate-900">
                                Connection
                            </h3>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                {sourceNode?.name ?? selectedEdge.source} →{" "}
                                {targetNode?.name ?? selectedEdge.target}
                            </p>
                        </div>
                    </div>

                    <div className="mt-3 space-y-2.5">
                        <label className="block">
                            <span className="text-[11px] font-medium text-slate-600">
                                Label
                            </span>
                            <input
                                type="text"
                                value={selectedEdge.label ?? ""}
                                placeholder="e.g. REST / JSON, SQL, OrderCreated"
                                onChange={(e) =>
                                    onUpdateEdge(selectedEdge.id, { label: e.target.value })
                                }
                                className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                            />
                        </label>

                        <label className="block">
                            <span className="text-[11px] font-medium text-slate-600">
                                Protocol Type
                            </span>
                            <select
                                value={selectedEdge.type ?? "http"}
                                onChange={(e) =>
                                    onUpdateEdge(selectedEdge.id, { type: e.target.value })
                                }
                                className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                            >
                                <option value="http">HTTP / REST</option>
                                <option value="grpc">gRPC</option>
                                <option value="sql">SQL</option>
                                <option value="redis">Redis / Cache</option>
                                <option value="async">Async / Queue</option>
                                <option value="websocket">WebSocket</option>
                            </select>
                        </label>
                    </div>
                </div>

                <div className="flex items-center justify-start gap-2">
                    <Button
                        variant="danger"
                        size="sm"
                        onClick={() => onDeleteEdge(selectedEdge.id)}
                        leftIcon={<Trash2 className="h-3 w-3" aria-hidden="true" />}
                    >
                        Delete Connection
                    </Button>
                </div>
            </div>
        );
    }

    /* ── Empty State ────────────────────────────────────── */
    if (!selectedNode) {
        return (
            <EmptyState
                icon={<SlidersHorizontal className="h-5 w-5" aria-hidden="true" />}
                title="No element selected"
                description="Click any node or connection on the canvas to configure its capacity, latency, and properties."
            />
        );
    }

    /* ── Node Inspector ─────────────────────────────────── */
    const props = selectedNode.properties ?? {};
    const replicas = typeof props.replicas === "number" ? props.replicas : 1;
    const capacityRps =
        typeof props.capacity_rps === "number" ? props.capacity_rps : 1000;
    const baseLatencyMs =
        typeof props.base_latency_ms === "number" ? props.base_latency_ms : 15;
    const totalCapacity = Math.max(1, capacityRps * replicas);
    const utilizationPct = Math.min(
        100,
        Math.round((selectedNodeIncomingRps / totalCapacity) * 100)
    );
    const key = `${props.template_id ?? ""} ${selectedNode.type} ${selectedNode.category}`.toLowerCase();
    const isCacheNode = key.includes("cache") || key.includes("redis");
    const isExternal = key.includes("user") || key.includes("external");
    const isSpof = replicas === 1 && !isExternal;

    const updateProp = (keyName: string, value: unknown) => {
        onUpdateNode(selectedNode.id, {
            properties: {
                ...props,
                [keyName]: value,
            },
        });
    };

    return (
        <div className="space-y-3">
            {/* 1. Identity Card */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <h3 className="truncate text-xs font-semibold text-slate-900">
                            {selectedNode.name}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <Badge tone="neutral">{selectedNode.category}</Badge>
                            <Badge tone={isNodeFailed ? "danger" : "success"}>
                                {isNodeFailed ? "Offline" : "Online"}
                            </Badge>
                            {isSpof ? (
                                <Badge tone="warning">
                                    <span className="inline-flex items-center gap-1">
                                        <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                                        SPOF
                                    </span>
                                </Badge>
                            ) : null}
                        </div>
                    </div>
                </div>

                <label className="block">
                    <span className="text-[11px] font-medium text-slate-600">Name</span>
                    <input
                        type="text"
                        value={selectedNode.name}
                        onChange={(e) =>
                            onUpdateNode(selectedNode.id, { name: e.target.value })
                        }
                        className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                </label>

                <label className="block">
                    <span className="text-[11px] font-medium text-slate-600">
                        Technology
                    </span>
                    <input
                        type="text"
                        value={selectedNode.technology ?? ""}
                        placeholder="e.g. PostgreSQL, FastAPI, Redis"
                        onChange={(e) =>
                            onUpdateNode(selectedNode.id, { technology: e.target.value })
                        }
                        className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                </label>

                <label className="block">
                    <span className="text-[11px] font-medium text-slate-600">
                        Description
                    </span>
                    <textarea
                        rows={2}
                        value={selectedNode.description ?? ""}
                        placeholder="Short role or responsibility..."
                        onChange={(e) =>
                            onUpdateNode(selectedNode.id, { description: e.target.value })
                        }
                        className="mt-1 w-full resize-none rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                </label>
            </div>

            {/* 2. Upgraded Capacity & Speed Card */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <Activity
                            className="h-3.5 w-3.5 text-indigo-600"
                            aria-hidden="true"
                        />
                        <span>Capacity &amp; Speed</span>
                    </div>
                    <span className="font-mono text-[10px] font-medium text-slate-500 tabular-nums">
                        {totalCapacity.toLocaleString()} rps max
                    </span>
                </div>

                {/* Replicas Stepper + Quick Presets */}
                <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-slate-600">
                        Replicas
                    </span>
                    <div className="flex items-center gap-2">
                        <div className="flex h-8 items-center overflow-hidden rounded-md border border-slate-200 bg-white">
                            <button
                                type="button"
                                aria-label="Decrease replicas"
                                onClick={() => updateProp("replicas", Math.max(1, replicas - 1))}
                                className="flex h-full w-8 items-center justify-center border-r border-slate-200 text-slate-600 hover:bg-slate-50"
                            >
                                <Minus className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <input
                                type="number"
                                min={1}
                                max={64}
                                value={replicas}
                                onChange={(e) =>
                                    updateProp(
                                        "replicas",
                                        Math.max(1, Number(e.target.value) || 1)
                                    )
                                }
                                className="h-full w-12 bg-transparent text-center font-mono text-xs font-semibold text-slate-900 tabular-nums focus:outline-none"
                            />
                            <button
                                type="button"
                                aria-label="Increase replicas"
                                onClick={() =>
                                    updateProp("replicas", Math.min(64, replicas + 1))
                                }
                                className="flex h-full w-8 items-center justify-center border-l border-slate-200 text-slate-600 hover:bg-slate-50"
                            >
                                <Plus className="h-3 w-3" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="flex flex-1 items-center gap-1">
                            {REPLICA_PRESETS.map((n) => (
                                <button
                                    key={n}
                                    type="button"
                                    onClick={() => updateProp("replicas", n)}
                                    className={`h-8 flex-1 rounded-md border font-mono text-[11px] font-medium transition-colors ${replicas === n
                                            ? "border-slate-900 bg-slate-900 text-white"
                                            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                                        }`}
                                >
                                    {n}×
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                            Base Latency (ms)
                        </span>
                        <input
                            type="number"
                            min={1}
                            max={5000}
                            value={baseLatencyMs}
                            onChange={(e) =>
                                updateProp(
                                    "base_latency_ms",
                                    Math.max(1, Number(e.target.value) || 1)
                                )
                            }
                            className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                        />
                    </label>

                    <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                            Cap / Replica (RPS)
                        </span>
                        <input
                            type="number"
                            min={10}
                            max={100000}
                            step={50}
                            value={capacityRps}
                            onChange={(e) =>
                                updateProp(
                                    "capacity_rps",
                                    Math.max(10, Number(e.target.value) || 100)
                                )
                            }
                            className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                        />
                    </label>

                    {isCacheNode ? (
                        <label className="col-span-2 block">
                            <div className="flex items-center justify-between text-[11px]">
                                <span className="font-medium text-slate-600">
                                    Cache Hit Ratio
                                </span>
                                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                    {typeof props.hit_ratio_pct === "number"
                                        ? props.hit_ratio_pct
                                        : 75}
                                    %
                                </span>
                            </div>
                            <input
                                type="range"
                                min={0}
                                max={99}
                                value={
                                    typeof props.hit_ratio_pct === "number"
                                        ? props.hit_ratio_pct
                                        : 75
                                }
                                onChange={(e) =>
                                    updateProp("hit_ratio_pct", Number(e.target.value))
                                }
                                className="mt-1.5 w-full accent-indigo-600"
                            />
                        </label>
                    ) : null}
                </div>

                {/* Live Load Bar */}
                {selectedNodeIncomingRps > 0 ? (
                    <div className="space-y-1.5 rounded-lg border border-slate-100 bg-slate-50/80 p-2.5">
                        <div className="flex items-center justify-between text-[11px]">
                            <span className="font-medium text-slate-600">Live Load</span>
                            <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                {Math.round(selectedNodeIncomingRps).toLocaleString()} /{" "}
                                {totalCapacity.toLocaleString()} rps ({utilizationPct}%)
                            </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                            <div
                                style={{ width: `${utilizationPct}%` }}
                                className={`h-full rounded-full transition-all ${utilizationPct >= 85
                                        ? "bg-rose-500"
                                        : utilizationPct >= 65
                                            ? "bg-amber-500"
                                            : "bg-indigo-600"
                                    }`}
                            />
                        </div>
                    </div>
                ) : null}
            </div>

            {/* 3. Left-Aligned Action Bar */}
            <div className="flex flex-wrap items-center justify-start gap-2 pt-0.5">
                {onInspectInternals ? (
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onInspectInternals(selectedNode.id)}
                        leftIcon={
                            <Microscope
                                className="h-3 w-3 text-indigo-600"
                                aria-hidden="true"
                            />
                        }
                    >
                        Inspect X-Ray
                    </Button>
                ) : null}

                {onToggleNodeFailure ? (
                    <Button
                        variant={isNodeFailed ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => onToggleNodeFailure(selectedNode.id)}
                        leftIcon={<PowerOff className="h-3 w-3" aria-hidden="true" />}
                    >
                        {isNodeFailed ? "Restore Node" : "Simulate Outage"}
                    </Button>
                ) : null}

                <Button
                    variant="danger"
                    size="sm"
                    onClick={() => onDeleteNode(selectedNode.id)}
                    leftIcon={<Trash2 className="h-3 w-3" aria-hidden="true" />}
                >
                    Delete
                </Button>
            </div>
        </div>
    );
}