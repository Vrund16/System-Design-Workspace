import {
    Activity,
    AlertTriangle,
    BookmarkPlus,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Flame,
    GitFork,
    Play,
    PowerOff,
    Route,
    Square,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "../../components/ui";
import { formatCost, useCurrency } from "../currency";
import type {
    SimulationConfig,
    SimulationReport,
    SimulationWorkloadPreset,
} from "./simulationEngine";

export interface SimulationDrawerProps {
    isRunning: boolean;
    config: SimulationConfig;
    report: SimulationReport | null;
    isTracing?: boolean;
    tracerSlot?: ReactNode;
    hasBaseline?: boolean;
    comparatorSlot?: ReactNode;
    onPinBaseline?: () => void;
    onToggleTracer?: () => void;
    onChangeConfig: (next: SimulationConfig) => void;
    onStartSimulation: () => void;
    onStopSimulation: () => void;
    onSelectNode: (nodeId: string) => void;
}

const WORKLOAD_OPTIONS: {
    id: SimulationWorkloadPreset;
    label: string;
    rps: number;
    cacheHitRatio: number;
}[] = [
        {
            id: "web-read",
            label: "Read-Heavy Web (800 rps)",
            rps: 800,
            cacheHitRatio: 0.75,
        },
        {
            id: "write-burst",
            label: "Write Ingestion (1,500 rps)",
            rps: 1500,
            cacheHitRatio: 0.1,
        },
        {
            id: "spike-stress",
            label: "Spike Stress (3,500 rps)",
            rps: 3500,
            cacheHitRatio: 0.6,
        },
    ];

export function SimulationDrawer({
    isRunning,
    config,
    report,
    isTracing = false,
    tracerSlot,
    hasBaseline = false,
    comparatorSlot,
    onPinBaseline,
    onToggleTracer,
    onChangeConfig,
    onStartSimulation,
    onStopSimulation,
    onSelectNode,
}: SimulationDrawerProps) {
    const { currency, setCurrency, rate } = useCurrency();
    const [showChaosControls, setShowChaosControls] = useState(false);
    const [showAllObservations, setShowAllObservations] = useState(false);

    const failedIds = config.failedNodeIds ?? [];
    const failedSet = new Set(failedIds);
    const isSmartRouting = config.smartRouting !== false;

    const toggleChaosNode = (nodeId: string) => {
        const nextFailed = new Set(failedIds);
        if (nextFailed.has(nodeId)) {
            nextFailed.delete(nodeId);
        } else {
            nextFailed.add(nodeId);
        }
        onChangeConfig({
            ...config,
            failedNodeIds: Array.from(nextFailed),
        });
    };

    const clearAllChaos = () => {
        onChangeConfig({
            ...config,
            failedNodeIds: [],
        });
    };

    const visibleObservations = report
        ? showAllObservations
            ? report.observations
            : report.observations.slice(0, 3)
        : [];

    return (
        <div className="space-y-3.5">
            {/* Clean 3-Row Simulation Control Bar */}
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5">
                {/* Row 1: Workload & RPS Inputs */}
                <div className="flex items-center gap-2">
                    <select
                        aria-label="Simulation workload preset"
                        value={config.workload}
                        onChange={(e) => {
                            const preset =
                                WORKLOAD_OPTIONS.find((w) => w.id === e.target.value) ??
                                WORKLOAD_OPTIONS[0];
                            onChangeConfig({
                                ...config,
                                workload: preset.id,
                                incomingRps: preset.rps,
                                cacheHitRatio: preset.cacheHitRatio,
                            });
                        }}
                        className="h-8 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 hover:border-slate-300 focus:border-indigo-600 focus:bg-white focus:outline-none"
                    >
                        {WORKLOAD_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                                {opt.label}
                            </option>
                        ))}
                    </select>

                    <label className="flex h-8 w-28 shrink-0 items-center justify-between gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 focus-within:border-indigo-600 focus-within:bg-white">
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                            RPS
                        </span>
                        <input
                            type="number"
                            min={50}
                            max={50000}
                            step={50}
                            aria-label="Incoming requests per second"
                            value={config.incomingRps}
                            onChange={(e) =>
                                onChangeConfig({
                                    ...config,
                                    incomingRps: Math.max(10, Number(e.target.value) || 100),
                                })
                            }
                            className="w-14 bg-transparent text-right font-mono text-xs font-semibold text-slate-900 tabular-nums focus:outline-none"
                        />
                    </label>
                </div>

                {/* Row 2: Routing Mode & Currency */}
                <div className="flex items-center justify-between gap-2">
                    <button
                        type="button"
                        aria-pressed={isSmartRouting}
                        onClick={() =>
                            onChangeConfig({
                                ...config,
                                smartRouting: !isSmartRouting,
                            })
                        }
                        title="Steer traffic dynamically toward paths with available RPS capacity"
                        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${isSmartRouting
                            ? "border-indigo-200 bg-indigo-50/70 text-indigo-900 hover:bg-indigo-100/70"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            }`}
                    >
                        <GitFork
                            className={`h-3.5 w-3.5 ${isSmartRouting ? "text-indigo-600" : "text-slate-400"
                                }`}
                        />
                        <span>Smart Routing: {isSmartRouting ? "On" : "Off"}</span>
                    </button>

                    <div
                        role="group"
                        aria-label="Cost currency"
                        className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold"
                    >
                        {(["USD", "INR"] as const).map((code) => (
                            <button
                                key={code}
                                type="button"
                                onClick={() => setCurrency(code)}
                                className={`h-full rounded-md px-2.5 transition-colors ${currency === code
                                    ? "bg-white text-slate-900 shadow-2xs"
                                    : "text-slate-500 hover:text-slate-800"
                                    }`}
                            >
                                {code}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Row 3: Primary Simulation Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                    <div className="flex items-center gap-1.5">
                        {onPinBaseline && !hasBaseline ? (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={onPinBaseline}
                                leftIcon={<BookmarkPlus className="h-3 w-3 text-slate-600" />}
                            >
                                Pin Baseline
                            </Button>
                        ) : null}

                        {onToggleTracer ? (
                            <Button
                                variant={isTracing ? "primary" : "secondary"}
                                size="sm"
                                onClick={onToggleTracer}
                                leftIcon={<Route className="h-3 w-3" />}
                            >
                                {isTracing ? "Hide Trace" : "Trace"}
                            </Button>
                        ) : null}

                        {failedIds.length > 0 ? (
                            <button
                                type="button"
                                onClick={clearAllChaos}
                                className="inline-flex h-8 items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 text-xs font-medium text-rose-800 hover:bg-rose-100"
                            >
                                <Flame className="h-3.5 w-3.5 text-rose-600" />
                                <span>Heal ({failedIds.length})</span>
                            </button>
                        ) : null}
                    </div>

                    {isRunning ? (
                        <Button
                            variant="danger"
                            size="sm"
                            onClick={onStopSimulation}
                            leftIcon={<Square className="h-3 w-3" />}
                        >
                            Stop Simulation
                        </Button>
                    ) : (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={onStartSimulation}
                            leftIcon={<Play className="h-3 w-3" />}
                        >
                            Run Simulation
                        </Button>
                    )}
                </div>
            </div>

            {comparatorSlot}
            {isTracing ? tracerSlot : null}

            {report ? (
                <>
                    {/* Spacious 2x2 Metric Grid */}
                    <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-slate-200 bg-white">
                        <div className="border-r border-b border-slate-200 px-3.5 py-2.5">
                            <p className="text-[11px] font-medium text-slate-500">
                                Throughput
                            </p>
                            <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                {Math.round(report.deliveredRps).toLocaleString()} rps
                                {report.droppedRps > 0 ? (
                                    <span className="block font-normal text-rose-600">
                                        -{Math.round(report.droppedRps).toLocaleString()} dropped
                                    </span>
                                ) : null}
                            </p>
                        </div>

                        <div className="border-b border-slate-200 px-3.5 py-2.5">
                            <p className="text-[11px] font-medium text-slate-500">Latency</p>
                            <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                {report.syncEndToEndLatencyMs} ms sync
                                {report.asyncPipelineLatencyMs > 0 ? (
                                    <span className="block font-normal text-slate-500">
                                        {report.asyncPipelineLatencyMs} ms async
                                    </span>
                                ) : null}
                            </p>
                        </div>

                        <div className="border-r border-slate-200 px-3.5 py-2.5">
                            <p className="text-[11px] font-medium text-slate-500">
                                System Health
                            </p>
                            <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                <span
                                    className={`h-2 w-2 shrink-0 rounded-full ${report.bottlenecks.length > 0
                                        ? "bg-rose-500"
                                        : "bg-emerald-500"
                                        }`}
                                />
                                <span>
                                    {report.bottlenecks.length === 0
                                        ? "Healthy"
                                        : `${report.bottlenecks.length} bottleneck${report.bottlenecks.length === 1 ? "" : "s"
                                        }`}
                                </span>
                            </p>
                        </div>

                        <div className="px-3.5 py-2.5">
                            <p className="text-[11px] font-medium text-slate-500">
                                Est. Monthly Cost
                            </p>
                            <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                {formatCost(report.monthlyCostUsd, currency, rate)}/mo
                            </p>
                        </div>
                    </div>

                    {/* Critical-Path Latency Waterfall */}
                    {report.latencyWaterfall.length > 0 ? (
                        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-3">
                            <div className="mb-2 flex items-center justify-between">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                    Critical-Path Latency
                                </span>
                                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                                    {report.syncEndToEndLatencyMs} ms total
                                </span>
                            </div>
                            <div className="space-y-1.5">
                                {report.latencyWaterfall.map((hop) => {
                                    const maxTotal = Math.max(1, report.syncEndToEndLatencyMs);
                                    const startPct = Math.min(
                                        100,
                                        ((hop.cumulativeLatencyMs - hop.totalHopLatencyMs) /
                                            maxTotal) *
                                        100
                                    );
                                    const widthPct = Math.max(
                                        3,
                                        (hop.totalHopLatencyMs / maxTotal) * 100
                                    );

                                    return (
                                        <div
                                            key={hop.nodeId}
                                            onClick={() => onSelectNode(hop.nodeId)}
                                            className="grid cursor-pointer grid-cols-12 items-center gap-2 rounded px-1.5 py-1 text-[11px] hover:bg-slate-50"
                                        >
                                            <div
                                                title={hop.nodeName}
                                                className="col-span-5 truncate font-medium text-slate-700"
                                            >
                                                <span className="mr-1 font-mono text-[10px] text-slate-400">
                                                    {hop.step}.
                                                </span>
                                                {hop.nodeName}
                                            </div>
                                            <div className="col-span-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
                                                <div
                                                    style={{
                                                        marginLeft: `${startPct}%`,
                                                        width: `${Math.min(100 - startPct, widthPct)}%`,
                                                    }}
                                                    className={`h-full rounded-full ${hop.utilization >= 0.85
                                                        ? "bg-rose-500"
                                                        : hop.queueingDelayMs > 3
                                                            ? "bg-amber-500"
                                                            : "bg-indigo-600"
                                                        }`}
                                                />
                                            </div>
                                            <div className="col-span-3 text-right font-mono text-[10px] text-slate-600 tabular-nums">
                                                +{hop.totalHopLatencyMs}ms
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : null}

                    {/* Observations */}
                    <div className="space-y-1.5">
                        <ul className="space-y-1.5">
                            {visibleObservations.map((obs, idx) => {
                                const isSmartRedirect = obs.startsWith("Smart routing");
                                const isWarning =
                                    obs.startsWith("Chaos fault") ||
                                    obs.startsWith("Bottleneck on");

                                return (
                                    <li
                                        key={idx}
                                        className="flex items-start gap-2 rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs leading-relaxed text-slate-700"
                                    >
                                        {isSmartRedirect ? (
                                            <GitFork className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                                        ) : isWarning ? (
                                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                                        ) : (
                                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                        )}
                                        <span>{obs}</span>
                                    </li>
                                );
                            })}
                        </ul>

                        {report.observations.length > 3 ? (
                            <button
                                type="button"
                                onClick={() => setShowAllObservations((prev) => !prev)}
                                className="text-[11px] font-medium text-slate-500 hover:text-slate-900"
                            >
                                {showAllObservations
                                    ? "Show fewer observations"
                                    : `Show ${report.observations.length - 3} more observation${report.observations.length - 3 === 1 ? "" : "s"
                                    }`}
                            </button>
                        ) : null}
                    </div>

                    {/* Component Load & Chaos Toggles */}
                    <div className="rounded-lg border border-slate-200 bg-white">
                        <button
                            type="button"
                            onClick={() => setShowChaosControls((prev) => !prev)}
                            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 hover:bg-slate-50"
                        >
                            <span>
                                Node Load &amp; Outage Tests (
                                {Object.keys(report.nodeMetrics).length}
                                {failedIds.length > 0 ? ` · ${failedIds.length} offline` : ""})
                            </span>
                            {showChaosControls ? (
                                <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                            ) : (
                                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                            )}
                        </button>

                        {showChaosControls ? (
                            <div className="divide-y divide-slate-100 border-t border-slate-200">
                                {Object.values(report.nodeMetrics).map((metric) => {
                                    const isFailed = failedSet.has(metric.nodeId);
                                    const dotColor = isFailed
                                        ? "bg-rose-500"
                                        : metric.status === "bottleneck"
                                            ? "bg-rose-500"
                                            : metric.status === "idle"
                                                ? "bg-slate-300"
                                                : "bg-emerald-500";

                                    return (
                                        <div
                                            key={metric.nodeId}
                                            className={`flex items-center justify-between gap-2 px-3.5 py-2 text-xs ${isFailed ? "bg-rose-50/50" : "hover:bg-slate-50"
                                                }`}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => onSelectNode(metric.nodeId)}
                                                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                                            >
                                                <span
                                                    className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`}
                                                />
                                                <span className="truncate font-medium text-slate-800">
                                                    {metric.name}
                                                </span>
                                            </button>

                                            <div className="flex shrink-0 items-center gap-2.5">
                                                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                                                    {isFailed
                                                        ? "Offline"
                                                        : `${Math.round(metric.utilization * 100)}%`}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => toggleChaosNode(metric.nodeId)}
                                                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${isFailed
                                                        ? "bg-slate-900 text-white hover:bg-slate-700"
                                                        : "border border-slate-200 bg-white text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                                                        }`}
                                                >
                                                    <PowerOff className="h-3 w-3" />
                                                    <span>{isFailed ? "Heal" : "Kill"}</span>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : null}
                    </div>
                </>
            ) : (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-xs text-slate-600">
                    <Activity className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>
                        Click <strong>Run Simulation</strong> to test capacity, latency, and
                        adaptive path routing across your architecture.
                    </span>
                </div>
            )}
        </div>
    );
}