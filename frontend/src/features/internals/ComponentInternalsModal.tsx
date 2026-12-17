import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Flame,
  Lightbulb,
  PowerOff,
  Terminal,
  X,
} from "lucide-react";
import { useEffect } from "react";

import { Badge } from "../../components/ui";
import type { ArchitectureNode } from "../../types/architecture";
import { resolveNodeSymbolTheme } from "../canvas/nodeSymbols";
import { formatCost, useCurrency } from "../currency";
import type { SimulatedNodeMetric } from "../simulation/simulationEngine";
import { resolveComponentInternals } from "./componentInternals";

export interface ComponentInternalsModalProps {
  node: ArchitectureNode | null;
  metric: SimulatedNodeMetric | null;
  onClose: () => void;
}

type NodeHealthLabel = "IDLE" | "HEALTHY" | "SATURATED" | "OFFLINE";

function resolveStatusDisplay(metric: SimulatedNodeMetric | null): {
  label: NodeHealthLabel;
  badgeClass: string;
} {
  if (metric?.isFailed || metric?.status === "failed") {
    return {
      label: "OFFLINE",
      badgeClass: "bg-rose-600 text-white ring-1 ring-rose-300/60",
    };
  }
  if (
    metric &&
    metric.incomingRps > 0 &&
    (metric.status === "bottleneck" || metric.utilization >= 0.85)
  ) {
    return {
      label: "SATURATED",
      badgeClass: "bg-amber-500 text-slate-950 ring-1 ring-amber-300",
    };
  }
  if (metric && metric.incomingRps > 0) {
    return {
      label: "HEALTHY",
      badgeClass: "bg-emerald-500 text-slate-950 ring-1 ring-emerald-300",
    };
  }
  return {
    label: "IDLE",
    badgeClass: "bg-slate-200 text-slate-700 ring-1 ring-slate-300",
  };
}

export function ComponentInternalsModal({
  node,
  metric,
  onClose,
}: ComponentInternalsModalProps) {
  const { currency, rate } = useCurrency();

  useEffect(() => {
    if (!node) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [node, onClose]);

  if (!node) return null;

  const blueprint = resolveComponentInternals(node);
  const templateId =
    typeof node.properties?.template_id === "string"
      ? node.properties.template_id
      : undefined;
  const theme = resolveNodeSymbolTheme(templateId, node.type, node.category);
  const statusInfo = resolveStatusDisplay(metric);
  const traceLines = blueprint.generateTrace(node, metric);
  const isOffline = Boolean(metric?.isFailed || metric?.status === "failed");
  const totalLatencyMs = Math.max(
    1,
    metric?.latencyMs || Number(node.properties?.base_latency_ms) || 10
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="component-internals-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50/70 px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-2xs">
              {theme.renderGlyph("h-8 w-8")}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="component-internals-title"
                  className="text-sm font-semibold text-slate-900"
                >
                  {node.name} — Internals X-Ray
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider ${statusInfo.badgeClass}`}
                >
                  {isOffline ? (
                    <PowerOff className="h-2.5 w-2.5" aria-hidden="true" />
                  ) : null}
                  {statusInfo.label}
                </span>
                {node.technology ? (
                  <Badge tone="neutral">{node.technology}</Badge>
                ) : null}
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-700">
                {blueprint.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {blueprint.summary}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close internals modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
          {/* Live Telemetry Summary */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Incoming Load
              </p>
              <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900">
                {metric ? `${Math.round(metric.incomingRps)} rps` : "Idle"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Effective Capacity
              </p>
              <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900">
                {metric
                  ? `${Math.round(metric.capacityRps)} rps`
                  : `${Number(node.properties?.capacity_rps) || "Auto"}`}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Utilization
              </p>
              <p
                className={`mt-0.5 font-mono text-xs font-semibold ${
                  isOffline || (metric?.utilization ?? 0) >= 0.85
                    ? "text-rose-600"
                    : "text-slate-900"
                }`}
              >
                {metric ? `${Math.round(metric.utilization * 100)}%` : "0%"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Node Latency
              </p>
              <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900">
                {isOffline
                  ? "Timeout"
                  : metric && metric.incomingRps > 0
                    ? `${Math.round(metric.latencyMs)} ms`
                    : `${Math.round(Number(node.properties?.base_latency_ms) || 10)} ms base`}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Est. Cost
              </p>
              <p className="mt-0.5 font-mono text-xs font-semibold text-emerald-700">
                {metric
                  ? `${formatCost(metric.monthlyCostUsd, currency, rate)}/mo`
                  : "Run sim"}
              </p>
            </div>
          </div>

          {/* Step-by-Step Internal Subsystem Pipeline */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-700">
                <Cpu className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                <span>Internal Execution Pipeline</span>
              </h3>
              <span className="text-[11px] text-slate-500">
                {blueprint.stages.length} sequential stages
              </span>
            </div>

            <div className="space-y-2">
              {blueprint.stages.map((stage, idx) => {
                const isStageHot =
                  isOffline ||
                  Boolean(
                    metric &&
                      metric.incomingRps > 0 &&
                      metric.utilization >= stage.bottleneckThreshold
                  );
                const stageEstMs = Number(
                  ((totalLatencyMs * stage.latencySharePct) / 100).toFixed(1)
                );

                return (
                  <div
                    key={stage.name}
                    className={`rounded-xl border p-3 transition-colors ${
                      isOffline
                        ? "border-rose-300 bg-rose-50/70"
                        : isStageHot
                          ? "border-amber-300 bg-amber-50/75"
                          : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                            isOffline
                              ? "bg-rose-600 text-white"
                              : isStageHot
                                ? "bg-amber-500 text-slate-950"
                                : "bg-slate-900 text-white"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="text-xs font-semibold text-slate-900">
                          {stage.name}
                        </span>
                        <Badge tone="neutral">{stage.subsystem}</Badge>
                        {isStageHot ? (
                          <Badge tone={isOffline ? "danger" : "warning"}>
                            {isOffline ? "Down" : "Bottleneck"}
                          </Badge>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-2 font-mono text-[11px] text-slate-600">
                        <span>{stage.latencySharePct}% share</span>
                        {metric && metric.incomingRps > 0 && !isOffline ? (
                          <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-800 ring-1 ring-slate-200">
                            ~{stageEstMs} ms
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <p className="mt-1.5 text-xs text-slate-600">
                      {isStageHot ? stage.stressedDetail : stage.healthyDetail}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Simulated Request Trace */}
          <div className="space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-700">
              <Terminal
                className="h-3.5 w-3.5 text-indigo-600"
                aria-hidden="true"
              />
              <span>Simulated Request Trace Log</span>
            </h3>
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-[11px] text-slate-200">
              <ul className="space-y-1.5">
                {traceLines.map((line, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="w-14 shrink-0 text-slate-500">
                      +{line.timestampOffsetMs.toFixed(1)}ms
                    </span>
                    <span
                      className={`w-10 shrink-0 font-bold uppercase ${
                        line.status === "error"
                          ? "text-rose-400"
                          : line.status === "warn"
                            ? "text-amber-300"
                            : "text-emerald-400"
                      }`}
                    >
                      [{line.status}]
                    </span>
                    <span className="w-40 shrink-0 truncate text-sky-300">
                      {line.stage}
                    </span>
                    <span className="min-w-0 flex-1 text-slate-200">
                      {line.message}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Failure Modes & Tuning Tips */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-rose-900">
                <Flame className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                <span>Common Failure Modes</span>
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-rose-900/90">
                {blueprint.failureModes.map((mode) => (
                  <li key={mode} className="flex items-start gap-1.5">
                    <AlertTriangle
                      className="mt-0.5 h-3 w-3 shrink-0 text-rose-600"
                      aria-hidden="true"
                    />
                    <span>{mode}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                <Lightbulb
                  className="h-3.5 w-3.5 text-emerald-600"
                  aria-hidden="true"
                />
                <span>Engineering Tuning Tips</span>
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-emerald-900/90">
                {blueprint.tuningTips.map((tip) => (
                  <li key={tip} className="flex items-start gap-1.5">
                    <CheckCircle2
                      className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            Tip: Double-click any component on the canvas to open Internals X-Ray.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
