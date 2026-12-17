import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Lightbulb,
  MousePointerClick,
  Play,
  Sparkles,
  Wrench,
} from "lucide-react";

import { Badge, Button, type BadgeTone } from "../../components/ui";
import type { ArchitectureNode } from "../../types/architecture";
import type { AdvisorRecommendation } from "./index";

export interface AdvisorDrawerProps {
  recommendations: AdvisorRecommendation[];
  isSimulating: boolean;
  nodesById: Map<string, ArchitectureNode>;
  onSelectNodes: (nodeIds: string[]) => void;
  onApplyAutoFix: (recommendation: AdvisorRecommendation) => void;
  onStartSimulation: () => void;
}

const SEVERITY_META: Record<
  string,
  {
    tone: BadgeTone;
    icon: typeof AlertTriangle;
    iconColor: string;
    borderColor: string;
  }
> = {
  critical: {
    tone: "danger",
    icon: AlertCircle,
    iconColor: "text-rose-600",
    borderColor: "border-rose-200",
  },
  warning: {
    tone: "warning",
    icon: AlertTriangle,
    iconColor: "text-amber-500",
    borderColor: "border-slate-200",
  },
  info: {
    tone: "info",
    icon: Info,
    iconColor: "text-indigo-500",
    borderColor: "border-slate-200",
  },
};

export function AdvisorDrawer({
  recommendations,
  isSimulating,
  nodesById,
  onSelectNodes,
  onApplyAutoFix,
  onStartSimulation,
}: AdvisorDrawerProps) {
  return (
    <div className="space-y-3">
      {/* Live telemetry status strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${isSimulating ? "bg-emerald-500" : "bg-slate-400"
              }`}
          />
          <span>
            {isSimulating
              ? "Live telemetry active — advice reflects real-time load & chaos faults."
              : "Static analysis mode — run simulation for live load recommendations."}
          </span>
        </span>
        {!isSimulating ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onStartSimulation}
            leftIcon={<Play className="h-3 w-3" aria-hidden="true" />}
          >
            Simulate
          </Button>
        ) : null}
      </div>

      {/* Empty state */}
      {recommendations.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 px-4 py-8 text-center">
          <CheckCircle2
            className="mb-2 h-6 w-6 text-emerald-600"
            aria-hidden="true"
          />
          <p className="text-xs font-semibold text-emerald-950">
            Architecture looks solid
          </p>
          <p className="mt-1 text-[11px] text-emerald-800/80">
            No bottlenecks, single points of failure, or optimization warnings
            detected right now.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {recommendations.map((rec) => {
            const meta = SEVERITY_META[rec.severity] ?? SEVERITY_META.info;
            const SeverityIcon = meta.icon;

            const recFields = rec as AdvisorRecommendation & {
              impact?: string;
              impactSummary?: string;
              expectedImpact?: string;
              description?: string;
              reason?: string;
              message?: string;
              summary?: string;
            };
            const impactText =
              recFields.impact ??
              recFields.impactSummary ??
              recFields.expectedImpact;
            const bodyText =
              recFields.description ??
              recFields.reason ??
              recFields.message ??
              recFields.summary;

            const affectedIds = rec.affectedNodeIds ?? [];
            const firstNode =
              affectedIds.length > 0 ? nodesById.get(affectedIds[0]) : undefined;
            const selectLabel = firstNode
              ? `Select ${firstNode.name}`
              : affectedIds.length > 1
                ? `Select ${affectedIds.length} nodes`
                : null;

            return (
              <article
                key={rec.id}
                className={`rounded-xl border ${meta.borderColor} bg-white p-3.5 shadow-2xs transition-colors hover:border-slate-300`}
              >
                {/* 1. Full-width Title Row */}
                <div className="flex items-start gap-2">
                  <SeverityIcon
                    className={`mt-0.5 h-4 w-4 shrink-0 ${meta.iconColor}`}
                    aria-hidden="true"
                  />
                  <h3 className="text-xs font-semibold leading-snug text-slate-900">
                    {rec.title}
                  </h3>
                </div>

                {/* 2. Clean Horizontal Badges Row */}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge tone={meta.tone}>{rec.severity}</Badge>
                  {rec.category ? (
                    <Badge tone="neutral">{rec.category}</Badge>
                  ) : null}
                </div>

                {/* 3. Full-width Impact Callout */}
                {impactText ? (
                  <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-2 text-[11px] font-medium leading-snug text-emerald-800">
                    <Sparkles
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{impactText}</span>
                  </div>
                ) : null}

                {/* 4. Full-width Description & Fix */}
                {bodyText ? (
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    {bodyText}
                  </p>
                ) : null}

                {rec.recommendation ? (
                  <p className="mt-2 text-xs leading-relaxed text-slate-700">
                    <span className="font-semibold text-slate-900">Fix: </span>
                    {rec.recommendation}
                  </p>
                ) : null}

                {/* 5. Full-width Footer Action Bar (Left-Aligned) */}
                {affectedIds.length > 0 || rec.autoFix ? (
                  <div className="mt-3 flex flex-wrap items-center justify-start gap-2 border-t border-slate-100 pt-2.5">
                    {affectedIds.length > 0 && selectLabel ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onSelectNodes(affectedIds)}
                        leftIcon={
                          <MousePointerClick
                            className="h-3 w-3 text-slate-500"
                            aria-hidden="true"
                          />
                        }
                      >
                        <span className="max-w-[180px] truncate">
                          {selectLabel}
                        </span>
                      </Button>
                    ) : null}

                    {rec.autoFix ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => onApplyAutoFix(rec)}
                        leftIcon={
                          <Wrench className="h-3 w-3" aria-hidden="true" />
                        }
                      >
                        {rec.autoFix.label || "Apply Fix"}
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {/* Subtle footer tip */}
      {recommendations.length > 0 ? (
        <div className="flex items-center gap-1.5 px-1 pt-1 text-[11px] text-slate-400">
          <Lightbulb className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>
            Applying fixes updates your diagram immediately and re-runs live
            checks.
          </span>
        </div>
      ) : null}
    </div>
  );
}