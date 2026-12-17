import type {
    ArchitectureDocument,
    ArchitectureEdge,
    ArchitectureNode,
} from "../../types/architecture";
import type { SimulationReport } from "../simulation/simulationEngine";

export type PacketScenario =
    | "all"
    | "auto"
    | "cache-hit"
    | "cache-miss"
    | "async-write";

export interface PacketTraceHop {
    step: number;
    nodeId: string;
    nodeName: string;
    nodeType: string;
    technology: string;
    incomingEdgeId: string | null;
    incomingEdgeLabel: string;
    isAsyncPhase: boolean;
    action: string;
    decisionDetail: string;
    hopLatencyMs: number;
    cumulativeLatencyMs: number;
    status: "ok" | "warn" | "error" | "short-circuit" | "async-handoff";
}

export interface RequestTraceJourney {
    id: string;
    routeIndex: number;
    routeTitle: string;
    scenario: PacketScenario;
    scenarioLabel: string;
    outcome: "delivered" | "cached" | "queued" | "dropped";
    outcomeSummary: string;
    totalSyncLatencyMs: number;
    totalPipelineLatencyMs: number;
    hops: PacketTraceHop[];
}

function getNodeKey(node: ArchitectureNode): string {
    const tpl =
        typeof node.properties?.template_id === "string"
            ? node.properties.template_id
            : "";
    return `${tpl} ${node.type} ${node.category} ${node.name}`.toLowerCase();
}

function isCacheNode(node: ArchitectureNode): boolean {
    const key = getNodeKey(node);
    return key.includes("cache") || key.includes("redis") || key.includes("cdn");
}

function isAsyncBrokerNode(node: ArchitectureNode): boolean {
    const key = getNodeKey(node);
    return (
        key.includes("queue") ||
        key.includes("kafka") ||
        key.includes("streaming") ||
        key.includes("event log") ||
        key.includes("cdc") ||
        node.type === "queue"
    );
}

function isEntryNode(node: ArchitectureNode, inDegree: number): boolean {
    const key = getNodeKey(node);
    if (
        key.includes("user") ||
        key.includes("actor") ||
        key.includes("frontend") ||
        node.type === "actor"
    ) {
        return true;
    }
    return inDegree === 0;
}

function estimateNodeLatencyMs(
    node: ArchitectureNode,
    report: SimulationReport | null
): number {
    const metric = report?.nodeMetrics[node.id];
    if (metric && metric.latencyMs > 0) {
        return Math.max(1, Math.round(metric.latencyMs));
    }
    const base = Number(node.properties?.base_latency_ms);
    return Number.isFinite(base) && base > 0 ? Math.round(base) : 12;
}

function inferRouteTitle(
    hops: PacketTraceHop[],
    outcome: RequestTraceJourney["outcome"]
): string {
    if (hops.length === 0) return "Empty Route";
    const terminal = hops[hops.length - 1];
    const meaningfulHop =
        hops.find(
            (h, idx) =>
                idx > 0 &&
                !h.nodeName.toLowerCase().includes("gateway") &&
                !h.nodeName.toLowerCase().includes("load balancer")
        ) ?? terminal;

    const edgeHint = hops
        .map((h) => h.incomingEdgeLabel.trim())
        .find((lbl) => lbl.length > 0);

    if (outcome === "cached") {
        return `Cache Hit → ${terminal.nodeName}`;
    }
    if (outcome === "dropped") {
        return `Dropped @ ${terminal.nodeName}`;
    }
    if (edgeHint) {
        return `${edgeHint} → ${terminal.nodeName}`;
    }
    if (meaningfulHop.nodeId !== terminal.nodeId) {
        return `${meaningfulHop.nodeName} → ${terminal.nodeName}`;
    }
    return `Path to ${terminal.nodeName}`;
}

/**
 * Discovers ALL distinct valid request paths across the architecture graph
 * (including branching read/write routes, cache hit short-circuits, and
 * async consumer pipelines after queues/event logs).
 */
export function buildAllRequestTraceJourneys(
    document: ArchitectureDocument,
    report: SimulationReport | null,
    scenario: PacketScenario = "all"
): RequestTraceJourney[] {
    const SCENARIO_LABELS: Record<PacketScenario, string> = {
        all: "All Possible Routes",
        auto: "Live Simulation Paths",
        "cache-hit": "Cache-Hit Read Path",
        "cache-miss": "Cache-Miss Origin Read",
        "async-write": "Async Event / Write Pipeline",
    };

    if (document.nodes.length === 0) {
        return [
            {
                id: "route-empty",
                routeIndex: 0,
                routeTitle: "No Components",
                scenario,
                scenarioLabel: SCENARIO_LABELS[scenario],
                outcome: "dropped",
                outcomeSummary: "Canvas is empty — add components to trace a request.",
                totalSyncLatencyMs: 0,
                totalPipelineLatencyMs: 0,
                hops: [],
            },
        ];
    }

    const nodesById = new Map(document.nodes.map((n) => [n.id, n]));
    const inDegree = new Map<string, number>();
    const outgoing = new Map<string, ArchitectureEdge[]>();

    for (const n of document.nodes) {
        inDegree.set(n.id, 0);
        outgoing.set(n.id, []);
    }

    for (const edge of document.edges) {
        if (!nodesById.has(edge.source) || !nodesById.has(edge.target)) continue;
        inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
        outgoing.get(edge.source)?.push(edge);
    }

    const entryNodes = document.nodes.filter((n) =>
        isEntryNode(n, inDegree.get(n.id) ?? 0)
    );
    const roots = entryNodes.length > 0 ? entryNodes : [document.nodes[0]];

    const rawJourneys: RequestTraceJourney[] = [];
    const MAX_ROUTES = 24;

    function dfs(
        currentNode: ArchitectureNode,
        incomingEdge: ArchitectureEdge | null,
        visited: Set<string>,
        hopsSoFar: PacketTraceHop[],
        syncMsSoFar: number,
        totalMsSoFar: number,
        inAsyncPhase: boolean,
        forceCacheBehavior?: "hit" | "miss"
    ) {
        if (rawJourneys.length >= MAX_ROUTES || hopsSoFar.length >= 16) return;

        const metric = report?.nodeMetrics[currentNode.id];
        const isFailed = Boolean(metric?.isFailed || metric?.status === "failed");
        const isBottleneck = Boolean(
            metric && (metric.status === "bottleneck" || metric.utilization >= 0.85)
        );
        const hopLatency = isFailed
            ? 0
            : estimateNodeLatencyMs(currentNode, report);

        const isEnteringAsync =
            inAsyncPhase ||
            isAsyncBrokerNode(currentNode) ||
            incomingEdge?.type === "async-event";

        if (isFailed) {
            const failedHops: PacketTraceHop[] = [
                ...hopsSoFar,
                {
                    step: hopsSoFar.length + 1,
                    nodeId: currentNode.id,
                    nodeName: currentNode.name,
                    nodeType: currentNode.type,
                    technology: currentNode.technology,
                    incomingEdgeId: incomingEdge?.id ?? null,
                    incomingEdgeLabel: incomingEdge?.label ?? "",
                    isAsyncPhase: inAsyncPhase,
                    action: "Connection Refused / Offline",
                    decisionDetail: `${currentNode.name} is offline (chaos fault active) — packet dropped with 502/503.`,
                    hopLatencyMs: 0,
                    cumulativeLatencyMs: totalMsSoFar,
                    status: "error",
                },
            ];
            rawJourneys.push({
                id: `route-${rawJourneys.length}`,
                routeIndex: rawJourneys.length,
                routeTitle: inferRouteTitle(failedHops, "dropped"),
                scenario,
                scenarioLabel: SCENARIO_LABELS[scenario],
                outcome: "dropped",
                outcomeSummary: `Dropped at ${currentNode.name} (component offline).`,
                totalSyncLatencyMs: syncMsSoFar,
                totalPipelineLatencyMs: totalMsSoFar,
                hops: failedHops,
            });
            return;
        }

        const nextTotalMs = totalMsSoFar + hopLatency;
        // Synchronous caller latency freezes once handed off to an async broker/edge
        const nextSyncMs =
            inAsyncPhase || incomingEdge?.type === "async-event"
                ? syncMsSoFar
                : syncMsSoFar + hopLatency;

        const nextVisited = new Set(visited);
        nextVisited.add(currentNode.id);

        const edgesOut = (outgoing.get(currentNode.id) ?? []).filter(
            (e) => !nextVisited.has(e.target)
        );

        const cacheNode = isCacheNode(currentNode);

        // If this is a cache node with downstream origin DBs, branch BOTH Cache Hit & Cache Miss!
        if (cacheNode && hopsSoFar.length > 0 && edgesOut.length > 0) {
            if (forceCacheBehavior !== "miss") {
                const hitHops: PacketTraceHop[] = [
                    ...hopsSoFar,
                    {
                        step: hopsSoFar.length + 1,
                        nodeId: currentNode.id,
                        nodeName: currentNode.name,
                        nodeType: currentNode.type,
                        technology: currentNode.technology,
                        incomingEdgeId: incomingEdge?.id ?? null,
                        incomingEdgeLabel: incomingEdge?.label ?? "",
                        isAsyncPhase: inAsyncPhase,
                        action: "Cache HIT — Short-Circuit Return",
                        decisionDetail: `Key found in ${currentNode.name} RAM (~${hopLatency}ms); bypassed origin database.`,
                        hopLatencyMs: hopLatency,
                        cumulativeLatencyMs: nextTotalMs,
                        status: "short-circuit",
                    },
                ];
                rawJourneys.push({
                    id: `route-${rawJourneys.length}`,
                    routeIndex: rawJourneys.length,
                    routeTitle: inferRouteTitle(hitHops, "cached"),
                    scenario,
                    scenarioLabel: SCENARIO_LABELS[scenario],
                    outcome: "cached",
                    outcomeSummary: `Served from ${currentNode.name} cache in ${nextSyncMs} ms without hitting origin DB.`,
                    totalSyncLatencyMs: nextSyncMs,
                    totalPipelineLatencyMs: nextTotalMs,
                    hops: hitHops,
                });
            }

            if (forceCacheBehavior === "hit") {
                return;
            }
        }

        let action = "Processed & Forwarded";
        let decisionDetail = `Executed in ${hopLatency}ms.`;
        let status: PacketTraceHop["status"] = isBottleneck ? "warn" : "ok";

        if (hopsSoFar.length === 0) {
            action = "Originate Request";
            decisionDetail = `Client dispatches request into ${currentNode.name}.`;
        } else if (isAsyncBrokerNode(currentNode) && !inAsyncPhase) {
            action = "Enqueued (202 Accepted) → Async Fan-Out";
            decisionDetail = `Caller unblocked at ${nextSyncMs}ms; ${currentNode.name} streams event asynchronously to downstream consumers.`;
            status = "async-handoff";
        } else if (cacheNode) {
            action =
                edgesOut.length > 0
                    ? "Cache MISS — Forward to Origin"
                    : "Cache Lookup Complete";
            decisionDetail =
                edgesOut.length > 0
                    ? `Key absent in ${currentNode.name} (${hopLatency}ms); forwarding miss to origin datastore.`
                    : `Served from ${currentNode.name} in ${hopLatency}ms.`;
        } else if (isBottleneck) {
            action = "Saturated Queueing Delay";
            decisionDetail = `High utilization (${Math.round((metric?.utilization ?? 0.9) * 100)}%) added queueing delay (${hopLatency}ms).`;
        } else if (edgesOut.length === 0) {
            action = isEnteringAsync
                ? "Async Consumer Commit"
                : "Terminal Commit & Response";
            decisionDetail = isEnteringAsync
                ? `Background consumer persisted state at ${currentNode.name} (${nextTotalMs}ms total pipeline).`
                : `Completed processing at ${currentNode.name} (${nextSyncMs}ms) and returned response.`;
        } else {
            const targetNames = edgesOut
                .map((e) => nodesById.get(e.target)?.name ?? e.target)
                .join(", ");
            decisionDetail = `Processed in ${hopLatency}ms; routes to ${targetNames}.`;
        }

        const currentHop: PacketTraceHop = {
            step: hopsSoFar.length + 1,
            nodeId: currentNode.id,
            nodeName: currentNode.name,
            nodeType: currentNode.type,
            technology: currentNode.technology,
            incomingEdgeId: incomingEdge?.id ?? null,
            incomingEdgeLabel: incomingEdge?.label ?? "",
            isAsyncPhase: inAsyncPhase,
            action,
            decisionDetail,
            hopLatencyMs: hopLatency,
            cumulativeLatencyMs: nextTotalMs,
            status,
        };

        const updatedHops = [...hopsSoFar, currentHop];

        if (edgesOut.length === 0) {
            const outcome: RequestTraceJourney["outcome"] = isEnteringAsync
                ? "queued"
                : "delivered";
            const outcomeSummary = isEnteringAsync
                ? `Caller ACKed in ${nextSyncMs} ms; async consumer pipeline finished at ${currentNode.name} in ${nextTotalMs} ms.`
                : `Completed ${updatedHops.length}-hop synchronous path in ${nextSyncMs} ms.`;

            rawJourneys.push({
                id: `route-${rawJourneys.length}`,
                routeIndex: rawJourneys.length,
                routeTitle: inferRouteTitle(updatedHops, outcome),
                scenario,
                scenarioLabel: SCENARIO_LABELS[scenario],
                outcome,
                outcomeSummary,
                totalSyncLatencyMs: nextSyncMs,
                totalPipelineLatencyMs: nextTotalMs,
                hops: updatedHops,
            });
            return;
        }

        for (const edge of edgesOut) {
            const targetNode = nodesById.get(edge.target);
            if (!targetNode) continue;
            dfs(
                targetNode,
                edge,
                nextVisited,
                updatedHops,
                nextSyncMs,
                nextTotalMs,
                isEnteringAsync,
                forceCacheBehavior
            );
        }
    }

    const cacheMode =
        scenario === "cache-hit"
            ? "hit"
            : scenario === "cache-miss"
                ? "miss"
                : undefined;

    for (const root of roots) {
        dfs(root, null, new Set(), [], 0, 0, false, cacheMode);
    }

    // Filter by scenario if a specific filter was chosen (falling back to all if none match)
    let filtered = rawJourneys;
    if (scenario === "cache-hit") {
        const hits = rawJourneys.filter((r) => r.outcome === "cached");
        if (hits.length > 0) filtered = hits;
    } else if (scenario === "cache-miss") {
        const misses = rawJourneys.filter((r) =>
            r.hops.some((h) => h.action.includes("Cache MISS"))
        );
        if (misses.length > 0) filtered = misses;
    } else if (scenario === "async-write") {
        const asyncRoutes = rawJourneys.filter((r) => r.outcome === "queued");
        if (asyncRoutes.length > 0) filtered = asyncRoutes;
    }

    return filtered.map((r, idx) => ({
        ...r,
        routeIndex: idx,
    }));
}

/**
 * Backward-compatible single-journey helper returning the active/primary route.
 */
export function buildRequestTraceJourney(
    document: ArchitectureDocument,
    report: SimulationReport | null,
    scenario: PacketScenario = "all"
): RequestTraceJourney {
    return buildAllRequestTraceJourneys(document, report, scenario)[0];
}