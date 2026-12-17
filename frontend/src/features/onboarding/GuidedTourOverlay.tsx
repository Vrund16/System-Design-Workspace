import {
    Activity,
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Compass,
    FileText,
    GitCompare,
    LayoutGrid,
    Lightbulb,
    Play,
    Route,
    RotateCcw,
    ShieldAlert,
    SlidersHorizontal,
    Sparkles,
    Wrench,
    X,
} from "lucide-react";

import { Button } from "../../components/ui";
import type { AdvisorRecommendation } from "../advisor";
import type { SimulationReport } from "../simulation/simulationEngine";

export type GuidedTourStep = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const TOTAL_TOUR_STEPS = 7;

export interface GuidedTourOverlayProps {
    /** 0 = inactive, 1..7 = active guided tour step */
    step: GuidedTourStep;
    hasNodes: boolean;
    isBannerDismissed: boolean;
    simulationReport: SimulationReport | null;
    topAutoFixRecommendation: AdvisorRecommendation | null;
    hasBaseline: boolean;
    isTracing: boolean;
    hasValidationReport: boolean;
    onStartTour: () => void;
    onDismissBanner: () => void;
    onGoToStep: (step: GuidedTourStep) => void;
    onStepLoadStarter: () => void;
    onStepInspectAndTidy: () => void;
    onStepTriggerSpike: () => void;
    onStepStartTracerAndBaseline: () => void;
    onStepApplyAdvisorFix: () => void;
    onStepRunValidation: () => void;
    onStepOpenDocsPreview: () => void;
    onCloseTour: () => void;
}

const STEP_META: Array<{
    number: 1 | 2 | 3 | 4 | 5 | 6 | 7;
    areaBadge: string;
    title: string;
    subtitle: string;
    tip: string;
}> = [
        {
            number: 1,
            areaBadge: "Canvas & Starter Blueprints",
            title: "Build or Load a Multi-Tier Architecture",
            subtitle:
                "Drag components from the left Component Catalog, pick from Starter Blueprints, or load our 4-tier demo system (Client → API Gateway → App Service → PostgreSQL).",
            tip: "Shortcut: Double-click any node on the canvas to inspect its internal queues, threads, and storage engines.",
        },
        {
            number: 2,
            areaBadge: "Properties Inspector & Auto-Layout",
            title: "Tune Component Specs & Auto-Arrange Layout",
            subtitle:
                "Select any node to edit replicas, RPS capacity, cache hit ratio, or inject a live Chaos Fault in the right-hand Properties Inspector—and auto-align ranks with Tidy Diagram.",
            tip: "Shortcut: Press Ctrl/Cmd + L anytime to auto-arrange messy diagrams into clean left-to-right tiers.",
        },
        {
            number: 3,
            areaBadge: "Live Traffic Simulation",
            title: "Simulate a 2,800 RPS Traffic Spike",
            subtitle:
                "Stress-test your architecture under real load. Watch animated request flows, live latency, and pulsing red bottleneck badges highlight overloaded services.",
            tip: "Open the System Simulation drawer below to switch workloads (Web Read, Write Burst, Heavy Search) or fail individual nodes.",
        },
        {
            number: 4,
            areaBadge: "Packet Tracer & Baseline Comparator",
            title: "Trace End-to-End Hops & Pin a Baseline",
            subtitle:
                "Step hop-by-hop through request routes with the Packet Tracer and pin your current metrics as Baseline A so you can measure exact latency & TCO improvements.",
            tip: "Use the Snapshot Comparator bar inside System Simulation to compare before-and-after architecture changes side by side.",
        },
        {
            number: 5,
            areaBadge: "Smart Advisor Auto-Fix",
            title: "Resolve Bottlenecks with 1-Click Remediation",
            subtitle:
                "The Smart Advisor continuously analyzes throughput, single points of failure, and tail latency—offering one-click fixes to scale replicas or add caching.",
            tip: "Watch the bottleneck badges clear and Baseline A deltas turn green as soon as the fix is applied.",
        },
        {
            number: 6,
            areaBadge: "Architectural Rule Validation",
            title: "Run Backend Static & Resilience Checks",
            subtitle:
                "Validate topology rules, single-replica SPOFs, aggressive timeouts, and low cache hit ratios against backend engineering standards.",
            tip: "Click any finding in Validation Findings to highlight the exact affected nodes and connections on the canvas.",
        },
        {
            number: 7,
            areaBadge: "ADR, Runbook & JSON/PNG Export",
            title: "Generate ADR-001 & Operational Runbooks",
            subtitle:
                "Export your live architecture, simulation metrics, and TCO estimates into a ready-to-share Architecture Decision Record (.md), Runbook, JSON, or PNG.",
            tip: "You can relaunch this Interactive Tour anytime from the top workspace bar!",
        },
    ];

export function getSimulationBottleneckIds(
    report: SimulationReport | null
): string[] {
    if (!report?.nodeMetrics) return [];
    return Object.entries(report.nodeMetrics)
        .filter(([, metric]) => {
            const m = metric as {
                status?: string;
                utilization?: number;
                utilizationPct?: number;
                isBottleneck?: boolean;
            };
            if (m.isBottleneck) return true;
            if (
                m.status === "overloaded" ||
                m.status === "critical" ||
                m.status === "bottleneck" ||
                m.status === "degraded"
            ) {
                return true;
            }
            if (typeof m.utilizationPct === "number" && m.utilizationPct >= 85) {
                return true;
            }
            if (typeof m.utilization === "number" && m.utilization >= 0.85) {
                return true;
            }
            return false;
        })
        .map(([nodeId]) => nodeId);
}

export function GuidedTourOverlay({
    step,
    hasNodes,
    isBannerDismissed,
    simulationReport,
    topAutoFixRecommendation,
    hasBaseline,
    isTracing,
    hasValidationReport,
    onStartTour,
    onDismissBanner,
    onGoToStep,
    onStepLoadStarter,
    onStepInspectAndTidy,
    onStepTriggerSpike,
    onStepStartTracerAndBaseline,
    onStepApplyAdvisorFix,
    onStepRunValidation,
    onStepOpenDocsPreview,
    onCloseTour,
}: GuidedTourOverlayProps) {
    // 1. Empty-canvas dismissible welcome banner (shown when tour is not active)
    if (step === 0) {
        if (hasNodes || isBannerDismissed) return null;

        return (
            <div
                role="region"
                aria-label="New user quick tour"
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-200 bg-gradient-to-r from-sky-50 via-indigo-50/80 to-white px-3.5 py-2 text-xs shadow-2xs"
            >
                <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white shadow-2xs">
                        <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div>
                        <p className="font-semibold text-slate-900">
                            New to Architecture Engineering Workbench?
                        </p>
                        <p className="text-[11px] text-slate-600">
                            Take a 7-step interactive tour covering Canvas Design, Chaos
                            Inspector, Traffic Simulation, Packet Tracer, Smart Advisor,
                            Validation &amp; ADR Docs.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={onStartTour}
                        leftIcon={<Play className="h-3 w-3" aria-hidden="true" />}
                    >
                        Start Interactive Tour
                    </Button>
                    <button
                        type="button"
                        onClick={onDismissBanner}
                        aria-label="Dismiss quick tour banner"
                        title="Dismiss banner (you can still start the tour anytime from the top bar)"
                        className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
                    >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                </div>
            </div>
        );
    }

    // 2. Active 7-step interactive platform tour card
    const currentMeta = STEP_META[step - 1];
    const bottleneckCount = getSimulationBottleneckIds(simulationReport).length;

    return (
        <div
            role="region"
            aria-label={`Interactive Platform Tour Step ${step} of ${TOTAL_TOUR_STEPS}`}
            className="rounded-xl border border-indigo-300 bg-white px-4 py-3 shadow-sm ring-1 ring-indigo-500/15"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    {/* Header badges + clickable step pills */}
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                            Platform Tour · Step {step}/{TOTAL_TOUR_STEPS}
                        </span>

                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                            {currentMeta.areaBadge}
                        </span>

                        <div
                            className="ml-1 flex items-center gap-1"
                            aria-label="Jump to tour step"
                        >
                            {STEP_META.map((item) => {
                                const isDone = item.number < step;
                                const isCurrent = item.number === step;
                                return (
                                    <button
                                        key={item.number}
                                        type="button"
                                        onClick={() => onGoToStep(item.number)}
                                        title={`Step ${item.number}: ${item.title}`}
                                        aria-label={`Go to Step ${item.number}: ${item.title}`}
                                        className={`h-2 rounded-full transition-all ${isCurrent
                                                ? "w-6 bg-indigo-600"
                                                : isDone
                                                    ? "w-3 bg-emerald-500 hover:bg-emerald-600"
                                                    : "w-3 bg-slate-200 hover:bg-slate-300"
                                            }`}
                                    />
                                );
                            })}
                        </div>
                    </div>

                    <h3 className="mt-1.5 text-xs font-bold text-slate-900">
                        {currentMeta.number}. {currentMeta.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                        {currentMeta.subtitle}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                        <strong className="font-semibold text-slate-700">Pro Tip:</strong>{" "}
                        {currentMeta.tip}
                    </p>

                    {/* Live contextual status chips */}
                    {step === 3 ? (
                        <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-900">
                            <AlertTriangle
                                className="h-3.5 w-3.5 shrink-0 text-rose-600"
                                aria-hidden="true"
                            />
                            <span>
                                {bottleneckCount > 0
                                    ? `${bottleneckCount} bottleneck${bottleneckCount === 1 ? "" : "s"} active! Look for pulsing red badges on overloaded nodes.`
                                    : "Click 'Simulate 2,800 RPS Spike' to trigger live traffic and spot bottlenecks."}
                            </span>
                        </div>
                    ) : null}

                    {step === 4 && (isTracing || hasBaseline) ? (
                        <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-900">
                            <Route
                                className="h-3.5 w-3.5 shrink-0 text-sky-600"
                                aria-hidden="true"
                            />
                            <span>
                                Packet Tracer active &amp; Baseline A pinned — ready to apply
                                fixes and compare before/after deltas.
                            </span>
                        </div>
                    ) : null}

                    {step === 5 ? (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            {topAutoFixRecommendation ? (
                                <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-950">
                                    <Lightbulb
                                        className="h-3.5 w-3.5 shrink-0 text-amber-600"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        Top recommendation:{" "}
                                        <strong>{topAutoFixRecommendation.title}</strong>
                                    </span>
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-900">
                                    <CheckCircle2
                                        className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        All auto-fixable bottlenecks resolved! Check the Comparator
                                        bar for latency &amp; cost deltas.
                                    </span>
                                </span>
                            )}
                        </div>
                    ) : null}

                    {step === 6 && hasValidationReport ? (
                        <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-900">
                            <ShieldAlert
                                className="h-3.5 w-3.5 shrink-0 text-indigo-600"
                                aria-hidden="true"
                            />
                            <span>
                                Validation findings are live in the bottom drawer — click any
                                finding to highlight its nodes.
                            </span>
                        </div>
                    ) : null}
                </div>

                {/* Navigation & Interactive Action Buttons */}
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {step > 1 ? (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onGoToStep((step - 1) as GuidedTourStep)}
                            leftIcon={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
                        >
                            Back
                        </Button>
                    ) : null}

                    {step === 1 ? (
                        <>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={onStepLoadStarter}
                                leftIcon={
                                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                                }
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <span>Load Demo Architecture</span>
                                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                            </Button>
                            {hasNodes ? (
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => onGoToStep(2)}
                                >
                                    Keep Current &amp; Next
                                </Button>
                            ) : null}
                        </>
                    ) : null}

                    {step === 2 ? (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={onStepInspectAndTidy}
                            leftIcon={
                                <SlidersHorizontal
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                            }
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <span>Tidy &amp; Inspect API Node</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                        </Button>
                    ) : null}

                    {step === 3 ? (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={onStepTriggerSpike}
                            leftIcon={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <span>Simulate 2,800 RPS Spike</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                        </Button>
                    ) : null}

                    {step === 4 ? (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={onStepStartTracerAndBaseline}
                            leftIcon={
                                <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
                            }
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <span>Pin Baseline &amp; Trace Hops</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                        </Button>
                    ) : null}

                    {step === 5 ? (
                        topAutoFixRecommendation ? (
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={onStepApplyAdvisorFix}
                                leftIcon={<Wrench className="h-3.5 w-3.5" aria-hidden="true" />}
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <span>Apply Advisor Auto-Fix</span>
                                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                            </Button>
                        ) : (
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => onGoToStep(6)}
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <span>Next: Validation</span>
                                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                            </Button>
                        )
                    ) : null}

                    {step === 6 ? (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={onStepRunValidation}
                            leftIcon={
                                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                            }
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <span>Run Architecture Validation</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                        </Button>
                    ) : null}

                    {step === 7 ? (
                        <>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={onStepOpenDocsPreview}
                                leftIcon={
                                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                }
                            >
                                Preview ADR / Runbook
                            </Button>
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={onCloseTour}
                                leftIcon={
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                }
                            >
                                Finish Tour
                            </Button>
                        </>
                    ) : null}

                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onStartTour}
                        title="Restart tutorial from Step 1"
                        leftIcon={<RotateCcw className="h-3 w-3" aria-hidden="true" />}
                    >
                        Redo
                    </Button>

                    <button
                        type="button"
                        onClick={onCloseTour}
                        aria-label="Exit interactive tour"
                        title="Exit tour (you can redo it anytime from the top bar)"
                        className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>
            </div>
        </div>
    );
}