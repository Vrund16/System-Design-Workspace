import type { ValidateArchitectureResponse } from "../../api/validation";
import type { ArchitectureDocument } from "../../types/architecture";
import type { AdvisorRecommendation } from "../advisor";
import type { SnapshotComparisonResult } from "../comparator";
import {
    formatCost,
    resolveComponentCostBreakdown,
    useCurrency,
} from "../currency";
import type {
    SimulationConfig,
    SimulationReport,
} from "../simulation/simulationEngine";
import type { RequestTraceJourney } from "../tracer";

type CurrencyCode = ReturnType<typeof useCurrency>["currency"];

export interface DocumentationGeneratorInput {
    projectName: string;
    document: ArchitectureDocument;
    simConfig: SimulationConfig;
    simulationReport: SimulationReport | null;
    validationReport: ValidateArchitectureResponse | null;
    advisorRecommendations: AdvisorRecommendation[];
    snapshotComparison: SnapshotComparisonResult | null;
    tracerJourneys: RequestTraceJourney[];
    currency: CurrencyCode;
    exchangeRate: number;
}

function getDateStamp(): string {
    return new Date().toISOString().slice(0, 10);
}

export function generateArchitectureDecisionRecord(
    input: DocumentationGeneratorInput
): string {
    const {
        projectName,
        document,
        simConfig,
        simulationReport,
        validationReport,
        advisorRecommendations,
        snapshotComparison,
        currency,
        exchangeRate,
    } = input;

    const date = getDateStamp();
    const nodes = document.nodes;
    const edges = document.edges;

    let totalPurchasingUsd = 0;
    let totalOperatingUsd = 0;
    let totalMaintenanceUsd = 0;

    const componentRows = nodes.map((node) => {
        const props = node.properties ?? {};
        const replicas = Math.max(1, Number(props.replicas ?? 1) || 1);
        const maxRps = Math.max(
            100,
            Number(props.max_capacity_rps ?? 1000) || 1000
        );
        const simMetric = simulationReport?.nodeMetrics[node.id];
        const tco = resolveComponentCostBreakdown(
            node,
            simMetric?.incomingRps ?? 0
        );

        totalPurchasingUsd += tco.purchasingCostUsd;
        totalOperatingUsd += tco.operatingCostUsd;
        totalMaintenanceUsd += tco.maintenanceCostUsd;

        return `| **${node.name}** | ${node.category} | ${node.technology || node.type} | ${replicas}x | ${(maxRps * replicas).toLocaleString()} rps | ${formatCost(tco.purchasingCostUsd, currency, exchangeRate)} | ${formatCost(tco.operatingCostUsd, currency, exchangeRate)} | ${formatCost(tco.maintenanceCostUsd, currency, exchangeRate)} | **${formatCost(tco.totalMonthlyCostUsd, currency, exchangeRate)}/mo** |`;
    });

    const totalMonthlyUsd =
        totalPurchasingUsd + totalOperatingUsd + totalMaintenanceUsd;

    const statusLine =
        validationReport && !validationReport.valid
            ? "Proposed (Pending Validation Fixes)"
            : simulationReport && simulationReport.bottlenecks.length > 0
                ? "Proposed (Capacity Bottlenecks Identified)"
                : "Accepted / Ready for Implementation";

    const lines: string[] = [
        `# ADR-001: System Architecture & Capacity Design — ${projectName}`,
        ``,
        `- **Date:** ${date}`,
        `- **Status:** ${statusLine}`,
        `- **Topology Scale:** ${nodes.length} Components, ${edges.length} Service Connections`,
        `- **Estimated Monthly TCO (${currency}):** ${formatCost(totalMonthlyUsd, currency, exchangeRate)}/mo (Annualized: ${formatCost(totalMonthlyUsd * 12, currency, exchangeRate)}/yr)`,
        ``,
        `---`,
        ``,
        `## 1. Context & Workload Profile`,
        ``,
        `This Architecture Decision Record documents the structural topology, capacity sizing, latency characteristics, and Total Cost of Ownership (TCO) for **${projectName}**.`,
        ``,
        `- **Target Workload Profile:** \`${simConfig.workload}\` at **${simConfig.incomingRps.toLocaleString()} RPS**`,
        `- **Cache Hit Ratio Assumption:** ${Math.round(simConfig.cacheHitRatio * 100)}%`,
        ``,
        `---`,
        ``,
        `## 2. Architectural Decision & Component Inventory`,
        ``,
        nodes.length === 0
            ? `_No components have been placed on the canvas yet._`
            : [
                `| Component | Layer | Technology | Replicas | Provisioned Cap | Purchasing | Operating | Maintenance | Total TCO |`,
                `| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |`,
                ...componentRows,
            ].join("\n"),
        ``,
        `### TCO Cost Summary (${currency})`,
        `- **Purchasing / Amortized Setup:** ${formatCost(totalPurchasingUsd, currency, exchangeRate)}/mo`,
        `- **Operating / Compute & Traffic:** ${formatCost(totalOperatingUsd, currency, exchangeRate)}/mo`,
        `- **Maintenance & SRE Support:** ${formatCost(totalMaintenanceUsd, currency, exchangeRate)}/mo`,
        `- **Combined Monthly Run-Rate:** **${formatCost(totalMonthlyUsd, currency, exchangeRate)}/mo**`,
        ``,
        `---`,
        ``,
        `## 3. Performance Simulation & Trade-Off Analysis`,
        ``,
    ];

    if (simulationReport) {
        lines.push(
            `| KPI Metric | Simulated Value | Notes |`,
            `| :--- | :---: | :--- |`,
            `| **Delivered Throughput** | ${Math.round(simulationReport.deliveredRps).toLocaleString()} rps | ${simulationReport.droppedRps > 0 ? `${Math.round(simulationReport.droppedRps).toLocaleString()} rps dropped due to saturation` : "Zero request drops"} |`,
            `| **Synchronous End-to-End Latency** | ${simulationReport.syncEndToEndLatencyMs} ms | Across ${simulationReport.latencyWaterfall.length} critical-path hops |`,
            `| **Async Pipeline Latency** | ${simulationReport.asyncPipelineLatencyMs > 0 ? `${simulationReport.asyncPipelineLatencyMs} ms` : "N/A"} | Queue backlog: ${simulationReport.queueBacklogRps} rps |`,
            `| **Active Bottlenecks** | ${simulationReport.bottlenecks.length} | ${simulationReport.bottlenecks.length > 0 ? simulationReport.bottlenecks.join(", ") : "None"} |`,
            ``
        );
    } else {
        lines.push(
            `_Simulation was not active at export time. Run System Simulation to embed live throughput and latency metrics._`,
            ``
        );
    }

    if (snapshotComparison) {
        const b = snapshotComparison.baseline;
        lines.push(
            `### A/B Trade-Off Comparison vs. \`${b.label}\` (${b.capturedAt})`,
            `- **Verdict:** **${snapshotComparison.verdict.toUpperCase()}** — ${snapshotComparison.verdictSummary}`,
            `- **Sync Latency Delta:** ${b.report.syncEndToEndLatencyMs} ms → ${snapshotComparison.currentReport.syncEndToEndLatencyMs} ms (${snapshotComparison.latencyDeltaMs >= 0 ? "+" : ""}${snapshotComparison.latencyDeltaMs} ms)`,
            `- **Delivered RPS Delta:** ${Math.round(b.report.deliveredRps)} rps → ${Math.round(snapshotComparison.currentReport.deliveredRps)} rps (${snapshotComparison.deliveredRpsDelta >= 0 ? "+" : ""}${snapshotComparison.deliveredRpsDelta} rps)`,
            `- **Monthly Cost Delta:** ${formatCost(b.report.monthlyCostUsd, currency, exchangeRate)} → ${formatCost(snapshotComparison.currentReport.monthlyCostUsd, currency, exchangeRate)}`,
            ``
        );
    }

    lines.push(
        `---`,
        ``,
        `## 4. Consequences, Risks & Mitigations`,
        ``
    );

    if (validationReport && validationReport.findings.length > 0) {
        lines.push(
            `### Static Validation Findings (${validationReport.findings.length})`
        );
        for (const f of validationReport.findings) {
            lines.push(
                `- **[${f.severity.toUpperCase()}] ${f.title}:** ${f.message} *(Recommendation: ${f.recommendation})*`
            );
        }
        lines.push(``);
    }

    if (advisorRecommendations.length > 0) {
        lines.push(
            `### Smart Advisor Architectural Recommendations (${advisorRecommendations.length})`
        );
        for (const rec of advisorRecommendations) {
            const recRecord = rec as unknown as Record<string, unknown>;
            const detail = String(
                recRecord.description ??
                recRecord.message ??
                recRecord.summary ??
                recRecord.impact ??
                "Architectural optimization opportunity."
            );
            const fixText = rec.autoFix
                ? ` *(Auto-fix available: ${rec.autoFix.label})*`
                : "";
            lines.push(
                `- **[${rec.severity.toUpperCase()}] ${rec.title}:** ${detail}${fixText}`
            );
        }
        lines.push(``);
    } else {
        lines.push(
            `- No critical architectural risks flagged by Smart Advisor.`,
            ``
        );
    }

    return lines.join("\n");
}

export function generateOperationalRunbook(
    input: DocumentationGeneratorInput
): string {
    const {
        projectName,
        document,
        simConfig,
        simulationReport,
        tracerJourneys,
        currency,
        exchangeRate,
    } = input;

    const date = getDateStamp();
    const nodesById = new Map(document.nodes.map((n) => [n.id, n]));

    const lines: string[] = [
        `# Operational & Incident Response Runbook — ${projectName}`,
        ``,
        `- **Generated:** ${date}`,
        `- **Baseline Traffic Envelope:** ${simConfig.incomingRps.toLocaleString()} RPS (\`${simConfig.workload}\`)`,
        `- **Target Sync Latency SLA:** <= ${simulationReport ? Math.max(50, Math.round(simulationReport.syncEndToEndLatencyMs * 1.25)) : 150} ms`,
        ``,
        `---`,
        ``,
        `## 1. End-to-End Request Execution Paths`,
        ``,
    ];

    if (tracerJourneys.length === 0) {
        lines.push(
            `_No end-to-end request routes discovered. Connect entry nodes to downstream services to populate packet traces._`,
            ``
        );
    } else {
        tracerJourneys.forEach((journey, idx) => {
            const journeyRecord = journey as unknown as Record<string, unknown>;
            const routeTitle = String(
                journeyRecord.name ??
                journeyRecord.title ??
                (journey.hops.length > 0
                    ? `${journey.hops[0].nodeName} → ${journey.hops[journey.hops.length - 1].nodeName}`
                    : `Execution Path ${idx + 1}`)
            );
            const hopChain = journey.hops.map((h) => h.nodeName).join(" → ");
            lines.push(
                `### Route ${idx + 1}: ${routeTitle}`,
                `- **Path:** ${hopChain}`,
                `- **Expected Sync Latency:** ${journey.totalSyncLatencyMs} ms`,
                ``
            );
        });
    }

    lines.push(
        `---`,
        ``,
        `## 2. Service Dependency & Blast-Radius Matrix`,
        ``
    );

    if (document.nodes.length === 0) {
        lines.push(`_No components defined._`, ``);
    } else {
        lines.push(
            `| Service / Component | Upstream Callers | Downstream Dependencies | Replicas | Timeout | Monthly TCO |`,
            `| :--- | :--- | :--- | :---: | :---: | :---: |`
        );

        for (const node of document.nodes) {
            const upstream = document.edges
                .filter((e) => e.target === node.id)
                .map((e) => nodesById.get(e.source)?.name ?? e.source);
            const downstream = document.edges
                .filter((e) => e.source === node.id)
                .map((e) => nodesById.get(e.target)?.name ?? e.target);

            const props = node.properties ?? {};
            const replicas = Math.max(1, Number(props.replicas ?? 1) || 1);
            const timeoutMs =
                typeof props.timeout_ms === "number"
                    ? `${props.timeout_ms} ms`
                    : "2000 ms";
            const tco = resolveComponentCostBreakdown(node);

            lines.push(
                `| **${node.name}** | ${upstream.length > 0 ? upstream.join(", ") : "Entry / External"} | ${downstream.length > 0 ? downstream.join(", ") : "Terminal"} | ${replicas} | ${timeoutMs} | ${formatCost(tco.totalMonthlyCostUsd, currency, exchangeRate)}/mo |`
            );
        }
        lines.push(``);
    }

    lines.push(
        `---`,
        ``,
        `## 3. Failure Playbooks & On-Call Remediation`,
        ``
    );

    const singleReplicaNodes = document.nodes.filter((n) => {
        const props = n.properties ?? {};
        const key = `${n.type} ${n.category}`.toLowerCase();
        return (
            (props.replicas ?? 1) === 1 &&
            !key.includes("user") &&
            !key.includes("actor")
        );
    });

    if (singleReplicaNodes.length > 0) {
        lines.push(
            `### Playbook A: Single Point of Failure (SPOF) Node Outage`,
            `- **Affected Components:** ${singleReplicaNodes.map((n) => `**${n.name}**`).join(", ")}`,
            `- **Symptom:** 100% traffic drop on affected route if the single instance restarts or crashes.`,
            `- **Immediate Mitigation:** Scale replicas from \`1\` to \`>= 2\` behind a load balancer and verify health-check failover.`,
            ``
        );
    }

    if (simulationReport && simulationReport.bottlenecks.length > 0) {
        lines.push(
            `### Playbook B: Capacity Saturation & Queueing Tail-Latency Spike`,
            `- **High-Risk Components:** ${simulationReport.bottlenecks.map((b) => `**${b}**`).join(", ")}`,
            `- **Symptom:** Utilization >= 85%, elevated p99 latency (${simulationReport.syncEndToEndLatencyMs} ms), and dropped requests (${Math.round(simulationReport.droppedRps)} rps).`,
            `- **Immediate Mitigation:** Enable horizontal auto-scaling, shed non-critical traffic at the API Gateway, or increase cache hit ratio.`,
            ``
        );
    }

    lines.push(
        `### Playbook C: Downstream Dependency Timeout Cascade`,
        `- **Detection:** Elevated 504 Gateway Timeout errors or thread-pool exhaustion on upstream callers.`,
        `- **Immediate Mitigation:** Trip circuit breakers on failing downstream edges, serve stale cache responses where permissible, and verify retry budgets have exponential backoff.`,
        ``
    );

    return lines.join("\n");
}