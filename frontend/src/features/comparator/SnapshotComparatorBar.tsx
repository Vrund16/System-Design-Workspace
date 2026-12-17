import {
    ArrowRight,
    BookmarkCheck,
    GitCompare,
    Pencil,
    Plus,
    RotateCcw,
    Trash2,
} from "lucide-react";
import { useState } from "react";

import { formatCost, useCurrency } from "../currency";
import type {
    ArchitectureBaselineSnapshot,
    CustomBaselineTargetInput,
    SnapshotComparisonResult,
} from "./index";

export interface SnapshotComparatorBarProps {
    baselines: ArchitectureBaselineSnapshot[];
    activeBaselineId: string;
    comparison: SnapshotComparisonResult;
    onSelectBaseline: (baselineId: string) => void;
    onSaveNamedBaseline: (label?: string) => void;
    onSaveCustomTarget: (input: CustomBaselineTargetInput) => void;
    onUpdateBaseline: () => void;
    onRestoreBaseline: () => void;
    onDeleteBaseline: (baselineId: string) => void;
}

export function SnapshotComparatorBar({
    baselines,
    activeBaselineId,
    comparison,
    onSelectBaseline,
    onSaveNamedBaseline,
    onSaveCustomTarget,
    onUpdateBaseline,
    onRestoreBaseline,
    onDeleteBaseline,
}: SnapshotComparatorBarProps) {
    const { currency, rate } = useCurrency();
    const [showCustomForm, setShowCustomForm] = useState(false);
    const [customLabel, setCustomLabel] = useState("Target SLA");
    const [targetLatencyMs, setTargetLatencyMs] = useState(30);
    const [targetRps, setTargetRps] = useState(1000);
    const [targetCostUsd, setTargetCostUsd] = useState(500);

    const compAny = comparison as SnapshotComparisonResult & {
        status?: string;
        summary?: string;
        baselineLatencyMs?: number;
        currentLatencyMs?: number;
        latencyDeltaMs?: number;
        latencyDeltaPct?: number;
        baselineDeliveredRps?: number;
        currentDeliveredRps?: number;
        rpsDelta?: number;
        baselineBottlenecks?: number;
        currentBottlenecks?: number;
        baselineMonthlyCostUsd?: number;
        currentMonthlyCostUsd?: number;
        costDeltaUsd?: number;
    };

    const baselineLatency = compAny.baselineLatencyMs ?? 0;
    const currentLatency = compAny.currentLatencyMs ?? 0;
    const latencyDelta = compAny.latencyDeltaMs ?? currentLatency - baselineLatency;
    const latencyPct =
        compAny.latencyDeltaPct ??
        (baselineLatency > 0 ? Math.round((latencyDelta / baselineLatency) * 100) : 0);

    const baselineRps = Math.round(compAny.baselineDeliveredRps ?? 0);
    const currentRps = Math.round(compAny.currentDeliveredRps ?? 0);
    const rpsDelta = Math.round(compAny.rpsDelta ?? currentRps - baselineRps);

    const baselineBottlenecks = compAny.baselineBottlenecks ?? 0;
    const currentBottlenecks = compAny.currentBottlenecks ?? 0;

    const baselineCost = compAny.baselineMonthlyCostUsd ?? 0;
    const currentCost = compAny.currentMonthlyCostUsd ?? 0;
    const costDelta = compAny.costDeltaUsd ?? currentCost - baselineCost;

    const hasChanges =
        latencyDelta !== 0 ||
        rpsDelta !== 0 ||
        baselineBottlenecks !== currentBottlenecks ||
        Math.abs(costDelta) > 0.01;

    const statusLabel = compAny.status ?? (hasChanges ? "CHANGED" : "UNCHANGED");
    const isImproved =
        latencyDelta < 0 ||
        rpsDelta > 0 ||
        currentBottlenecks < baselineBottlenecks;
    const isRegressed =
        latencyDelta > 0 ||
        rpsDelta < 0 ||
        currentBottlenecks > baselineBottlenecks;

    const statusTone = isRegressed
        ? "border-rose-200 bg-rose-50 text-rose-700"
        : isImproved
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : "border-slate-200 bg-slate-100 text-slate-600";

    const handleCustomSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSaveCustomTarget({
            label: customLabel.trim() || "Target SLA",
            targetLatencyMs: Math.max(1, Number(targetLatencyMs) || 30),
            targetDeliveredRps: Math.max(1, Number(targetRps) || 1000),
            targetMonthlyCostUsd: Math.max(0, Number(targetCostUsd) || 0),
        } as CustomBaselineTargetInput);
        setShowCustomForm(false);
    };

    return (
        <div className="space-y-3 rounded-xl border border-indigo-200/80 bg-white p-3">
            {/* Row 1: Header, Selector & Status Pill */}
            <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                    <GitCompare
                        className="h-3.5 w-3.5 shrink-0 text-indigo-600"
                        aria-hidden="true"
                    />
                    <select
                        aria-label="Select comparison baseline"
                        value={activeBaselineId}
                        onChange={(e) => onSelectBaseline(e.target.value)}
                        className="h-7 min-w-0 flex-1 truncate rounded-md border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                    >
                        {baselines.map((b) => (
                            <option key={b.id} value={b.id}>
                                {b.label}
                            </option>
                        ))}
                    </select>
                </div>

                <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusTone}`}
                >
                    {statusLabel}
                </span>
            </div>

            {/* Row 2: Compact Left-Aligned Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-100 pb-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => setShowCustomForm((prev) => !prev)}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700"
                    >
                        <Plus className="h-3 w-3 text-indigo-600" aria-hidden="true" />
                        <span>Custom</span>
                    </button>

                    <button
                        type="button"
                        onClick={() =>
                            onSaveNamedBaseline(`Baseline ${baselines.length + 1}`)
                        }
                        title="Pin current state as a new baseline"
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                        <BookmarkCheck
                            className="h-3 w-3 text-slate-500"
                            aria-hidden="true"
                        />
                        <span>Pin New</span>
                    </button>

                    <button
                        type="button"
                        onClick={onUpdateBaseline}
                        title="Overwrite active baseline with current metrics"
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                        <Pencil className="h-3 w-3 text-slate-500" aria-hidden="true" />
                        <span>Re-Pin</span>
                    </button>
                </div>

                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        disabled={!hasChanges}
                        onClick={onRestoreBaseline}
                        title="Restore architecture to this baseline"
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-amber-200 bg-amber-50/70 px-2 text-[11px] font-medium text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-40"
                    >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>Restore</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onDeleteBaseline(activeBaselineId)}
                        title="Delete this baseline"
                        aria-label="Delete this baseline"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                </div>
            </div>

            {/* Inline Custom Target Form */}
            {showCustomForm ? (
                <form
                    onSubmit={handleCustomSubmit}
                    className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/80 p-2.5"
                >
                    <div className="grid grid-cols-2 gap-2">
                        <label className="col-span-2 block">
                            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                                Label
                            </span>
                            <input
                                type="text"
                                value={customLabel}
                                onChange={(e) => setCustomLabel(e.target.value)}
                                className="mt-0.5 h-7 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                            />
                        </label>
                        <label className="block">
                            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                                Max Latency (ms)
                            </span>
                            <input
                                type="number"
                                min={1}
                                value={targetLatencyMs}
                                onChange={(e) => setTargetLatencyMs(Number(e.target.value))}
                                className="mt-0.5 h-7 w-full rounded-md border border-slate-200 bg-white px-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                            />
                        </label>
                        <label className="block">
                            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                                Target RPS
                            </span>
                            <input
                                type="number"
                                min={1}
                                value={targetRps}
                                onChange={(e) => setTargetRps(Number(e.target.value))}
                                className="mt-0.5 h-7 w-full rounded-md border border-slate-200 bg-white px-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                            />
                        </label>
                        <label className="col-span-2 block">
                            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                                Max Monthly Cost (USD)
                            </span>
                            <input
                                type="number"
                                min={0}
                                value={targetCostUsd}
                                onChange={(e) => setTargetCostUsd(Number(e.target.value))}
                                className="mt-0.5 h-7 w-full rounded-md border border-slate-200 bg-white px-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                            />
                        </label>
                    </div>
                    <div className="flex items-center justify-end gap-1.5 pt-1">
                        <button
                            type="button"
                            onClick={() => setShowCustomForm(false)}
                            className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200/70"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800"
                        >
                            Save Target
                        </button>
                    </div>
                </form>
            ) : null}

            {/* Summary line */}
            <p className="text-[11px] text-slate-500">
                {compAny.summary ??
                    (hasChanges
                        ? "Comparing live simulation metrics against the selected baseline."
                        : "Metrics match baseline snapshot.")}
            </p>

            {/* Clean 2x2 Comparison Grid (Zero Horizontal Clipping) */}
            <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-slate-200 bg-slate-50/40">
                {/* Sync Latency */}
                <div className="min-w-0 border-r border-b border-slate-200 p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Sync Latency
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1 font-mono text-xs tabular-nums">
                        <span className="text-slate-500">{baselineLatency}ms</span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="font-semibold text-slate-900">
                            {currentLatency}ms
                        </span>
                    </div>
                    <p
                        className={`mt-0.5 font-mono text-[10px] tabular-nums ${latencyDelta < 0
                                ? "text-emerald-600"
                                : latencyDelta > 0
                                    ? "text-rose-600"
                                    : "text-slate-500"
                            }`}
                    >
                        {latencyDelta > 0 ? "+" : ""}
                        {latencyDelta} ms ({latencyPct}%)
                    </p>
                </div>

                {/* Delivered RPS */}
                <div className="min-w-0 border-b border-slate-200 p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Delivered RPS
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1 font-mono text-xs tabular-nums">
                        <span className="text-slate-500">{baselineRps}</span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="font-semibold text-slate-900">
                            {currentRps} rps
                        </span>
                    </div>
                    <p
                        className={`mt-0.5 font-mono text-[10px] tabular-nums ${rpsDelta > 0
                                ? "text-emerald-600"
                                : rpsDelta < 0
                                    ? "text-rose-600"
                                    : "text-slate-500"
                            }`}
                    >
                        {rpsDelta > 0 ? "+" : ""}
                        {rpsDelta} rps
                    </p>
                </div>

                {/* Bottlenecks */}
                <div className="min-w-0 border-r border-slate-200 p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Bottlenecks
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1 font-mono text-xs tabular-nums">
                        <span className="text-slate-500">{baselineBottlenecks}</span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="font-semibold text-slate-900">
                            {currentBottlenecks}
                        </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[10px] text-slate-500 tabular-nums">
                        {currentBottlenecks} active
                    </p>
                </div>

                {/* Monthly Cost */}
                <div className="min-w-0 p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Monthly Cost
                    </p>
                    <div className="mt-1 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {formatCost(currentCost, currency, rate)}
                    </div>
                    <p
                        className={`mt-0.5 truncate font-mono text-[10px] tabular-nums ${costDelta < -0.01
                                ? "text-emerald-600"
                                : costDelta > 0.01
                                    ? "text-rose-600"
                                    : "text-slate-500"
                            }`}
                    >
                        {Math.abs(costDelta) < 0.01
                            ? "No cost change"
                            : `${costDelta > 0 ? "+" : ""}${formatCost(costDelta, currency, rate)} vs base`}
                    </p>
                </div>
            </div>
        </div>
    );
}