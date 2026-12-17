import {
    AlertCircle,
    AlertTriangle,
    CheckCircle2,
    Info,
    MousePointerClick,
    Play,
    ShieldCheck,
} from "lucide-react";
import { useMemo, useState } from "react";

import type { ValidateArchitectureResponse } from "../../api/validation";
import { Badge, Button, type BadgeTone } from "../../components/ui";

export interface ValidationDrawerProps {
    report: ValidateArchitectureResponse | null;
    isValidating: boolean;
    error: string | null;
    onRunValidation: () => void;
    onSelectElements: (nodeIds: string[], edgeIds: string[]) => void;
}

type SeverityFilter = "all" | "error" | "warning" | "info";

const SEVERITY_CONFIG: Record<
    "error" | "warning" | "info",
    {
        tone: BadgeTone;
        icon: typeof AlertTriangle;
        iconClass: string;
        borderClass: string;
    }
> = {
    error: {
        tone: "danger",
        icon: AlertCircle,
        iconClass: "text-rose-600",
        borderClass: "border-rose-200",
    },
    warning: {
        tone: "warning",
        icon: AlertTriangle,
        iconClass: "text-amber-500",
        borderClass: "border-slate-200",
    },
    info: {
        tone: "info",
        icon: Info,
        iconClass: "text-indigo-500",
        borderClass: "border-slate-200",
    },
};

export function ValidationDrawer({
    report,
    isValidating,
    error,
    onRunValidation,
    onSelectElements,
}: ValidationDrawerProps) {
    const [filter, setFilter] = useState<SeverityFilter>("all");

    const filteredFindings = useMemo(() => {
        if (!report) return [];
        if (filter === "all") return report.findings;
        return report.findings.filter((f) => f.severity === filter);
    }, [report, filter]);

    return (
        <div className="space-y-3">
            {/* Top Action & Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                {report ? (
                    <div
                        role="tablist"
                        aria-label="Filter validation findings"
                        className="flex flex-wrap items-center gap-1"
                    >
                        {(
                            [
                                {
                                    id: "all",
                                    label: `${report.summary.total} all`,
                                    activeClass: "bg-slate-900 text-white border-slate-900",
                                },
                                {
                                    id: "error",
                                    label: `${report.summary.errors} errors`,
                                    activeClass: "bg-rose-50 text-rose-700 border-rose-200",
                                },
                                {
                                    id: "warning",
                                    label: `${report.summary.warnings} warnings`,
                                    activeClass: "bg-amber-50 text-amber-800 border-amber-200",
                                },
                                {
                                    id: "info",
                                    label: `${report.summary.info} info`,
                                    activeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
                                },
                            ] as const
                        ).map((pill) => {
                            const isSelected = filter === pill.id;
                            return (
                                <button
                                    key={pill.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isSelected}
                                    onClick={() => setFilter(pill.id)}
                                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${isSelected
                                            ? pill.activeClass
                                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                        }`}
                                >
                                    {pill.label}
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <ShieldCheck
                            className="h-3.5 w-3.5 text-slate-400"
                            aria-hidden="true"
                        />
                        <span>Ready to audit</span>
                    </span>
                )}

                <Button
                    variant="secondary"
                    size="sm"
                    loading={isValidating}
                    onClick={onRunValidation}
                    leftIcon={<Play className="h-3 w-3" aria-hidden="true" />}
                >
                    {report ? "Re-Validate" : "Validate"}
                </Button>
            </div>

            {/* Error State */}
            {error ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
                    {error}
                </div>
            ) : null}

            {/* Not Yet Run State */}
            {!report && !isValidating && !error ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
                    <ShieldCheck
                        className="mb-2 h-6 w-6 text-slate-400"
                        aria-hidden="true"
                    />
                    <p className="text-xs font-semibold text-slate-800">
                        No audit report yet
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                        Run validation to check for single points of failure, aggressive
                        timeouts, and architecture risks.
                    </p>
                </div>
            ) : null}

            {/* All Clear State */}
            {report && report.findings.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 px-4 py-8 text-center">
                    <CheckCircle2
                        className="mb-2 h-6 w-6 text-emerald-600"
                        aria-hidden="true"
                    />
                    <p className="text-xs font-semibold text-emerald-950">
                        All architecture checks passed
                    </p>
                    <p className="mt-1 text-[11px] text-emerald-800/80">
                        Zero errors, warnings, or reliability findings detected.
                    </p>
                </div>
            ) : null}

            {/* Findings List */}
            {report && filteredFindings.length > 0 ? (
                <div className="space-y-2.5">
                    {filteredFindings.map((finding, idx) => {
                        const cfg =
                            SEVERITY_CONFIG[
                            finding.severity as "error" | "warning" | "info"
                            ] ?? SEVERITY_CONFIG.info;
                        const SeverityIcon = cfg.icon;
                        const nodeIds = finding.affected_node_ids ?? [];
                        const edgeIds = finding.affected_edge_ids ?? [];
                        const hasTargets = nodeIds.length > 0 || edgeIds.length > 0;

                        return (
                            <article
                                key={`${finding.rule_id}-${idx}`}
                                className={`rounded-xl border ${cfg.borderClass} bg-white p-3.5 shadow-2xs transition-colors hover:border-slate-300`}
                            >
                                {/* 1. Full-width Title */}
                                <div className="flex items-start gap-2">
                                    <SeverityIcon
                                        className={`mt-0.5 h-4 w-4 shrink-0 ${cfg.iconClass}`}
                                        aria-hidden="true"
                                    />
                                    <h3 className="text-xs font-semibold leading-snug text-slate-900">
                                        {finding.title}
                                    </h3>
                                </div>

                                {/* 2. Badges & Rule ID Row */}
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                    <Badge tone={cfg.tone}>{finding.severity}</Badge>
                                    {finding.category ? (
                                        <Badge tone="neutral">{finding.category}</Badge>
                                    ) : null}
                                    <span className="truncate font-mono text-[10px] text-slate-400">
                                        {finding.rule_id}
                                    </span>
                                </div>

                                {/* 3. Message */}
                                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                                    {finding.message}
                                </p>

                                {/* 4. Evidence & Recommendation */}
                                <div className="mt-2.5 space-y-1.5 rounded-lg border border-slate-100 bg-slate-50/80 px-2.5 py-2 text-[11px] leading-relaxed">
                                    {finding.evidence ? (
                                        <p className="text-slate-600">
                                            <span className="font-semibold text-slate-800">
                                                Evidence:{" "}
                                            </span>
                                            <span className="font-mono text-[10px] text-slate-700">
                                                {finding.evidence}
                                            </span>
                                        </p>
                                    ) : null}
                                    {finding.recommendation ? (
                                        <p className="text-slate-700">
                                            <span className="font-semibold text-slate-900">
                                                Fix:{" "}
                                            </span>
                                            {finding.recommendation}
                                        </p>
                                    ) : null}
                                </div>

                                {/* 5. Left-Aligned Action Bar */}
                                {hasTargets ? (
                                    <div className="mt-2.5 flex items-center justify-start border-t border-slate-100 pt-2.5">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => onSelectElements(nodeIds, edgeIds)}
                                            leftIcon={
                                                <MousePointerClick
                                                    className="h-3 w-3 text-slate-500"
                                                    aria-hidden="true"
                                                />
                                            }
                                        >
                                            Select on Canvas
                                        </Button>
                                    </div>
                                ) : null}
                            </article>
                        );
                    })}
                </div>
            ) : report &&
                report.findings.length > 0 &&
                filteredFindings.length === 0 ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-4 text-center text-xs text-slate-500">
                    No {filter} findings in this report.
                </div>
            ) : null}
        </div>
    );
}