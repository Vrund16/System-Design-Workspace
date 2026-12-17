import type { ArchitectureDocument } from "../../types/architecture";
import {
    runArchitectureSimulation,
    type SimulationConfig,
    type SimulationReport,
} from "../simulation/simulationEngine";

export interface ArchitectureBaselineSnapshot {
    id: string;
    label: string;
    kind: "snapshot" | "custom-target";
    capturedAt: string;
    document: ArchitectureDocument;
    config: SimulationConfig;
    report: SimulationReport;
}

export interface CustomBaselineTargetInput {
    label: string;
    targetLatencyMs: number;
    targetDeliveredRps: number;
    targetBottlenecks: number;
    targetMonthlyCostUsd: number;
}

export interface TopologyDiffSummary {
    addedNodes: string[];
    removedNodes: string[];
    modifiedNodes: string[];
    addedEdgesCount: number;
    removedEdgesCount: number;
}

export interface SnapshotComparisonResult {
    baseline: ArchitectureBaselineSnapshot;
    currentReport: SimulationReport;
    latencyDeltaMs: number;
    latencyDeltaPct: number;
    deliveredRpsDelta: number;
    droppedRpsDelta: number;
    bottleneckDelta: number;
    monthlyCostDeltaUsd: number;
    monthlyCostDeltaPct: number;
    topology: TopologyDiffSummary;
    verdict: "improved" | "regressed" | "tradeoff" | "unchanged";
    verdictSummary: string;
}

export function createBaselineSnapshot(
    label: string,
    document: ArchitectureDocument,
    config: SimulationConfig,
    existingReport?: SimulationReport | null
): ArchitectureBaselineSnapshot {
    const clonedDoc: ArchitectureDocument = JSON.parse(JSON.stringify(document));
    const clonedConfig: SimulationConfig = JSON.parse(JSON.stringify(config));
    const report =
        existingReport ?? runArchitectureSimulation(clonedDoc, clonedConfig);

    return {
        id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: label.trim() || "Baseline A",
        kind: "snapshot",
        capturedAt: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
        }),
        document: clonedDoc,
        config: clonedConfig,
        report,
    };
}

export function createCustomTargetBaseline(
    input: CustomBaselineTargetInput,
    currentDocument: ArchitectureDocument,
    currentConfig: SimulationConfig
): ArchitectureBaselineSnapshot {
    const clonedDoc: ArchitectureDocument = JSON.parse(
        JSON.stringify(currentDocument)
    );
    const clonedConfig: SimulationConfig = JSON.parse(
        JSON.stringify(currentConfig)
    );
    const baseReport = runArchitectureSimulation(clonedDoc, clonedConfig);

    const syntheticBottlenecks = Array.from(
        { length: Math.max(0, Math.round(input.targetBottlenecks)) },
        (_, i) => `target-bottleneck-${i + 1}`
    );

    const targetReport: SimulationReport = {
        ...baseReport,
        syncEndToEndLatencyMs: Math.max(1, Math.round(input.targetLatencyMs)),
        deliveredRps: Math.max(0, Math.round(input.targetDeliveredRps)),
        droppedRps: 0,
        bottlenecks: syntheticBottlenecks,
        monthlyCostUsd: Math.max(0, Number(input.targetMonthlyCostUsd) || 0),
    };

    return {
        id: `target-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: input.label.trim() || "Custom SLA Target",
        kind: "custom-target",
        capturedAt: "Custom Target",
        document: clonedDoc,
        config: clonedConfig,
        report: targetReport,
    };
}

function diffTopology(
    baseDoc: ArchitectureDocument,
    currDoc: ArchitectureDocument
): TopologyDiffSummary {
    const baseNodes = new Map(baseDoc.nodes.map((n) => [n.id, n]));
    const currNodes = new Map(currDoc.nodes.map((n) => [n.id, n]));

    const addedNodes: string[] = [];
    const removedNodes: string[] = [];
    const modifiedNodes: string[] = [];

    for (const [id, curr] of currNodes) {
        const prev = baseNodes.get(id);
        if (!prev) {
            addedNodes.push(curr.name);
            continue;
        }
        const prevProps = JSON.stringify(prev.properties ?? {});
        const currProps = JSON.stringify(curr.properties ?? {});
        if (
            prev.name !== curr.name ||
            prev.technology !== curr.technology ||
            prevProps !== currProps
        ) {
            modifiedNodes.push(curr.name);
        }
    }

    for (const [id, prev] of baseNodes) {
        if (!currNodes.has(id)) {
            removedNodes.push(prev.name);
        }
    }

    const baseEdgeIds = new Set(baseDoc.edges.map((e) => e.id));
    const currEdgeIds = new Set(currDoc.edges.map((e) => e.id));

    let addedEdgesCount = 0;
    for (const id of currEdgeIds) {
        if (!baseEdgeIds.has(id)) addedEdgesCount++;
    }

    let removedEdgesCount = 0;
    for (const id of baseEdgeIds) {
        if (!currEdgeIds.has(id)) removedEdgesCount++;
    }

    return {
        addedNodes,
        removedNodes,
        modifiedNodes,
        addedEdgesCount,
        removedEdgesCount,
    };
}

export function compareWithBaseline(
    baseline: ArchitectureBaselineSnapshot,
    currentDoc: ArchitectureDocument,
    currentConfig: SimulationConfig,
    liveReport?: SimulationReport | null
): SnapshotComparisonResult {
    const currentReport =
        liveReport ?? runArchitectureSimulation(currentDoc, currentConfig);

    const baseRep = baseline.report;
    const latencyDeltaMs =
        currentReport.syncEndToEndLatencyMs - baseRep.syncEndToEndLatencyMs;
    const latencyDeltaPct =
        baseRep.syncEndToEndLatencyMs > 0
            ? Math.round((latencyDeltaMs / baseRep.syncEndToEndLatencyMs) * 100)
            : 0;

    const deliveredRpsDelta = Math.round(
        currentReport.deliveredRps - baseRep.deliveredRps
    );
    const droppedRpsDelta = Math.round(
        currentReport.droppedRps - baseRep.droppedRps
    );
    const bottleneckDelta =
        currentReport.bottlenecks.length - baseRep.bottlenecks.length;

    const monthlyCostDeltaUsd = Number(
        (currentReport.monthlyCostUsd - baseRep.monthlyCostUsd).toFixed(2)
    );
    const monthlyCostDeltaPct =
        baseRep.monthlyCostUsd > 0
            ? Math.round((monthlyCostDeltaUsd / baseRep.monthlyCostUsd) * 100)
            : 0;

    const topology =
        baseline.kind === "custom-target"
            ? {
                addedNodes: [],
                removedNodes: [],
                modifiedNodes: [],
                addedEdgesCount: 0,
                removedEdgesCount: 0,
            }
            : diffTopology(baseline.document, currentDoc);

    const perfImproved =
        latencyDeltaMs < -1 || deliveredRpsDelta > 5 || bottleneckDelta < 0;
    const perfRegressed =
        latencyDeltaMs > 1 || deliveredRpsDelta < -5 || bottleneckDelta > 0;
    const costIncreased = monthlyCostDeltaUsd > 1;
    const costDecreased = monthlyCostDeltaUsd < -1;

    let verdict: SnapshotComparisonResult["verdict"] = "unchanged";
    let verdictSummary =
        baseline.kind === "custom-target"
            ? "Current architecture meets your custom target thresholds."
            : "Metrics match baseline snapshot.";

    if (perfImproved && !perfRegressed && !costIncreased) {
        verdict = "improved";
        verdictSummary =
            baseline.kind === "custom-target"
                ? "Exceeds your custom target SLA and stays within budget."
                : costDecreased
                    ? "Win-win: faster/higher-capacity design at lower monthly cost."
                    : "Improved performance and reliability with neutral cost.";
    } else if (perfImproved && costIncreased) {
        verdict = "tradeoff";
        verdictSummary =
            "Scale trade-off: better latency / throughput in exchange for higher infra spend.";
    } else if (perfRegressed) {
        verdict = "regressed";
        verdictSummary =
            baseline.kind === "custom-target"
                ? "Current design misses one or more custom target SLA thresholds."
                : "Performance or reliability degraded compared to baseline — review bottlenecks or restore.";
    } else if (costDecreased) {
        verdict = "improved";
        verdictSummary =
            "Cost optimization win: reduced monthly spend without hurting latency or throughput.";
    } else if (costIncreased) {
        verdict = "tradeoff";
        verdictSummary =
            baseline.kind === "custom-target"
                ? "Exceeds your target monthly cost budget."
                : "Higher infrastructure spend without measurable latency or throughput gains yet.";
    }

    return {
        baseline,
        currentReport,
        latencyDeltaMs,
        latencyDeltaPct,
        deliveredRpsDelta,
        droppedRpsDelta,
        bottleneckDelta,
        monthlyCostDeltaUsd,
        monthlyCostDeltaPct,
        topology,
        verdict,
        verdictSummary,
    };
}