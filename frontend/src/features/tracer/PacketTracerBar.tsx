import {
    ChevronLeft,
    ChevronRight,
    GitBranch,
    Layers,
    Microscope,
    Pause,
    Play,
    Route,
    X,
} from "lucide-react";
import { useEffect } from "react";

import type { PacketScenario } from "./index";

export interface PacketTracerHop {
    nodeId: string;
    nodeName: string;
    action?: string;
    description?: string;
    detail?: string;
    hopLatencyMs?: number;
    latencyMs?: number;
    cumulativeLatencyMs?: number;
    incomingEdgeId?: string | null;
}

export interface PacketTracerJourney {
    id?: string;
    label?: string;
    title?: string;
    status?: string;
    totalLatencyMs?: number;
    hops: PacketTracerHop[];
}

export interface PacketTracerBarProps {
    journeys: PacketTracerJourney[];
    activeRouteIndex: number;
    activeStepIndex: number;
    showAllRoutesOnCanvas: boolean;
    isPlaying: boolean;
    scenario: PacketScenario;
    onChangeScenario: (nextScenario: PacketScenario) => void;
    onChangeRoute: (nextRouteIdx: number) => void;
    onToggleShowAllRoutes: () => void;
    onChangeStep: (nextStepIdx: number) => void;
    onTogglePlay: () => void;
    onInspectNode: (nodeId: string) => void;
    onClose: () => void;
}

const SCENARIO_OPTIONS: { id: PacketScenario; label: string }[] = [
    { id: "all", label: "All Paths" },
    { id: "cache-hit", label: "Cache Hit" },
    { id: "cache-miss", label: "Cache Miss" },
    { id: "async-pipeline" as PacketScenario, label: "Async" },
];

export function PacketTracerBar({
    journeys,
    activeRouteIndex,
    activeStepIndex,
    showAllRoutesOnCanvas,
    isPlaying,
    scenario,
    onChangeScenario,
    onChangeRoute,
    onToggleShowAllRoutes,
    onChangeStep,
    onTogglePlay,
    onInspectNode,
    onClose,
}: PacketTracerBarProps) {
    const safeRouteIdx =
        journeys.length > 0
            ? Math.min(Math.max(0, activeRouteIndex), journeys.length - 1)
            : 0;
    const activeJourney = journeys[safeRouteIdx] ?? null;
    const hops = activeJourney?.hops ?? [];
    const safeStepIdx =
        hops.length > 0
            ? Math.min(Math.max(0, activeStepIndex), hops.length - 1)
            : 0;
    const activeHop = hops[safeStepIdx] ?? null;

    // Auto-advance packet hop every 1.1s while Auto-Play is active
    useEffect(() => {
        if (!isPlaying || hops.length <= 1) return;

        const timer = window.setInterval(() => {
            onChangeStep((safeStepIdx + 1) % hops.length);
        }, 1100);

        return () => window.clearInterval(timer);
    }, [isPlaying, hops.length, safeStepIdx, onChangeStep]);

    const getHopLatency = (hop: PacketTracerHop) =>
        hop.hopLatencyMs ?? hop.latencyMs ?? 0;

    const getRouteLabel = (journey: PacketTracerJourney, idx: number) => {
        if (journey.label) return journey.label;
        if (journey.title) return journey.title;
        const first = journey.hops[0]?.nodeName;
        const last = journey.hops[journey.hops.length - 1]?.nodeName;
        if (first && last) return `${first} → ${last}`;
        return `Route ${idx + 1}`;
    };

    const getRouteTotalMs = (journey: PacketTracerJourney) => {
        if (typeof journey.totalLatencyMs === "number") {
            return journey.totalLatencyMs;
        }
        const lastHop = journey.hops[journey.hops.length - 1];
        if (typeof lastHop?.cumulativeLatencyMs === "number") {
            return lastHop.cumulativeLatencyMs;
        }
        return journey.hops.reduce((sum, h) => sum + getHopLatency(h), 0);
    };

    const statusText = activeJourney?.status ?? "DELIVERED";
    const isErrorStatus =
        statusText.toLowerCase().includes("drop") ||
        statusText.toLowerCase().includes("fail") ||
        statusText.toLowerCase().includes("error");

    return (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
            {/* 1. Clean Header Row */}
            <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                    <Route className="h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
                    <h3 className="text-xs font-semibold text-slate-900">Packet Tracer</h3>
                    {activeJourney ? (
                        <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums ${isErrorStatus
                                    ? "border-rose-200 bg-rose-50 text-rose-700"
                                    : "border-emerald-200 bg-emerald-50 text-emerald-700"
                                }`}
                        >
                            <span
                                className={`h-1.5 w-1.5 rounded-full ${isErrorStatus ? "bg-rose-500" : "bg-emerald-500"
                                    }`}
                            />
                            {statusText.toUpperCase()} · {getRouteTotalMs(activeJourney)} ms
                        </span>
                    ) : null}
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    title="Close Packet Tracer"
                    aria-label="Close Packet Tracer"
                    className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
            </div>

            {/* 2. Full-Width Segmented Scenario Control */}
            <div
                role="tablist"
                aria-label="Packet trace scenario"
                className="grid grid-cols-4 rounded-lg border border-slate-200 bg-slate-50 p-0.5"
            >
                {SCENARIO_OPTIONS.map((opt) => {
                    const isActive = scenario === opt.id;
                    return (
                        <button
                            key={opt.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => onChangeScenario(opt.id)}
                            className={`truncate rounded-md px-1.5 py-1 text-[11px] font-medium transition-colors ${isActive
                                    ? "bg-white text-slate-900 shadow-2xs"
                                    : "text-slate-500 hover:text-slate-800"
                                }`}
                        >
                            {opt.label}
                        </button>
                    );
                })}
            </div>

            {/* 3. Unified Playback & Highlight Bar */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        disabled={hops.length === 0 || safeStepIdx <= 0}
                        onClick={() => onChangeStep(Math.max(0, safeStepIdx - 1))}
                        title="Previous hop"
                        aria-label="Previous hop"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40"
                    >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                        type="button"
                        disabled={hops.length === 0}
                        onClick={onTogglePlay}
                        className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium transition-colors disabled:opacity-40 ${isPlaying
                                ? "bg-indigo-600 text-white hover:bg-indigo-700"
                                : "bg-slate-900 text-white hover:bg-slate-800"
                            }`}
                    >
                        {isPlaying ? (
                            <>
                                <Pause className="h-3 w-3" aria-hidden="true" />
                                <span>Pause</span>
                            </>
                        ) : (
                            <>
                                <Play className="h-3 w-3" aria-hidden="true" />
                                <span>Auto-Play</span>
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        disabled={hops.length === 0 || safeStepIdx >= hops.length - 1}
                        onClick={() =>
                            onChangeStep(Math.min(hops.length - 1, safeStepIdx + 1))
                        }
                        title="Next hop"
                        aria-label="Next hop"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40"
                    >
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                </div>

                {journeys.length > 1 ? (
                    <button
                        type="button"
                        aria-pressed={showAllRoutesOnCanvas}
                        onClick={onToggleShowAllRoutes}
                        className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium transition-colors ${showAllRoutesOnCanvas
                                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            }`}
                    >
                        <Layers className="h-3 w-3" aria-hidden="true" />
                        <span>Highlight All ({journeys.length})</span>
                    </button>
                ) : null}
            </div>

            {/* Empty State */}
            {journeys.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3 py-4 text-center text-xs text-slate-500">
                    No traced routes match this scenario yet. Connect a client entry node
                    and run the simulation.
                </div>
            ) : (
                <>
                    {/* 4. Clean Vertical Route Selector List */}
                    <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            <GitBranch className="h-3 w-3" aria-hidden="true" />
                            <span>Routes ({journeys.length})</span>
                        </div>

                        <div className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200">
                            {journeys.map((journey, idx) => {
                                const isSelected = idx === safeRouteIdx;
                                return (
                                    <button
                                        key={journey.id ?? idx}
                                        type="button"
                                        onClick={() => onChangeRoute(idx)}
                                        className={`flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-xs transition-colors ${isSelected
                                                ? "bg-slate-900 text-white"
                                                : "bg-white text-slate-700 hover:bg-slate-50"
                                            }`}
                                    >
                                        <div className="flex min-w-0 items-center gap-2">
                                            <span
                                                className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${isSelected
                                                        ? "bg-white/15 text-white"
                                                        : "bg-slate-100 text-slate-500"
                                                    }`}
                                            >
                                                R{idx + 1}
                                            </span>
                                            <span className="truncate font-medium">
                                                {getRouteLabel(journey, idx)}
                                            </span>
                                        </div>
                                        <span
                                            className={`shrink-0 font-mono text-[10px] tabular-nums ${isSelected ? "text-slate-300" : "text-slate-500"
                                                }`}
                                        >
                                            {getRouteTotalMs(journey)} ms
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* 5. Vertical Hop Timeline Stepper */}
                    {hops.length > 0 ? (
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                <span>Path Steps</span>
                                <span className="font-mono text-[10px] font-normal tabular-nums text-slate-400">
                                    {safeStepIdx + 1} / {hops.length}
                                </span>
                            </div>

                            <div className="space-y-1">
                                {hops.map((hop, idx) => {
                                    const isActive = idx === safeStepIdx;
                                    const isVisited = idx < safeStepIdx;
                                    const latency = getHopLatency(hop);

                                    return (
                                        <button
                                            key={`${hop.nodeId}-${idx}`}
                                            type="button"
                                            onClick={() => onChangeStep(idx)}
                                            className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${isActive
                                                    ? "border-indigo-200 bg-indigo-50/70 text-indigo-950"
                                                    : "border-transparent bg-slate-50/70 text-slate-700 hover:border-slate-200 hover:bg-slate-50"
                                                }`}
                                        >
                                            <div className="flex min-w-0 items-center gap-2">
                                                <span
                                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-semibold ${isActive
                                                            ? "bg-indigo-600 text-white"
                                                            : isVisited
                                                                ? "bg-slate-300 text-slate-700"
                                                                : "bg-slate-200 text-slate-500"
                                                        }`}
                                                >
                                                    {idx + 1}
                                                </span>
                                                <span className="truncate font-medium">
                                                    {hop.nodeName}
                                                </span>
                                            </div>

                                            <span
                                                className={`shrink-0 font-mono text-[10px] tabular-nums ${isActive ? "font-semibold text-indigo-700" : "text-slate-500"
                                                    }`}
                                            >
                                                +{latency} ms
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ) : null}

                    {/* 6. Active Hop Detail Card */}
                    {activeHop ? (
                        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <h4 className="truncate text-xs font-semibold text-slate-900">
                                        Hop {safeStepIdx + 1}/{hops.length}: {activeHop.nodeName}
                                    </h4>
                                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                        {activeHop.action ? (
                                            <span className="inline-flex items-center rounded border border-indigo-200/80 bg-white px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                                                {activeHop.action}
                                            </span>
                                        ) : null}
                                        {typeof activeHop.cumulativeLatencyMs === "number" ? (
                                            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                                                Cumulative: {activeHop.cumulativeLatencyMs} ms
                                            </span>
                                        ) : null}
                                    </div>
                                </div>
                            </div>

                            {activeHop.description || activeHop.detail ? (
                                <p className="text-[11px] leading-relaxed text-slate-600">
                                    {activeHop.description ?? activeHop.detail}
                                </p>
                            ) : null}

                            <div className="pt-0.5">
                                <button
                                    type="button"
                                    onClick={() => onInspectNode(activeHop.nodeId)}
                                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700"
                                >
                                    <Microscope className="h-3 w-3 text-indigo-600" aria-hidden="true" />
                                    <span>Inspect Hop in X-Ray</span>
                                </button>
                            </div>
                        </div>
                    ) : null}
                </>
            )}
        </div>
    );
}