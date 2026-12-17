import type {
    ArchitectureDocument,
    ArchitectureEdge,
    ArchitectureNode,
} from "../../types/architecture";
import { resolveComponentCostBreakdown } from "../currency/componentCostModel";
import { resolveComponentParameterSchema } from "../properties/nodeParameters";

export type SimulationWorkloadPreset =
    | "web-read"
    | "write-burst"
    | "spike-stress";

export interface SimulationConfig {
    workload: SimulationWorkloadPreset;
    incomingRps: number;
    cacheHitRatio: number;
    failedNodeIds?: string[];
    /** When true (default), routers, gateways, load balancers, and services dynamically steer & spill traffic toward paths with the highest remaining RPS headroom and lowest latency. */
    smartRouting?: boolean;
}

export interface NodeSimulationMetric {
    nodeId: string;
    name: string;
    category?: string;
    incomingRps: number;
    outgoingRps?: number;
    droppedRps: number;
    capacityRps: number;
    utilization: number;
    baseLatencyMs?: number;
    queueingDelayMs?: number;
    latencyMs: number;
    monthlyCostUsd: number;
    isAsync: boolean;
    isFailed: boolean;
    status: "idle" | "active" | "bottleneck" | "failed";
    [key: string]: unknown;
}

export type SimulatedNodeMetric = NodeSimulationMetric;

export interface EdgeSimulationMetric {
    edgeId: string;
    source?: string;
    target?: string;
    throughputRps: number;
    latencyMs?: number;
    isAsync?: boolean;
    congested: boolean;
    [key: string]: unknown;
}

export interface LatencyWaterfallHop {
    step: number;
    nodeId: string;
    nodeName: string;
    baseLatencyMs: number;
    queueingDelayMs: number;
    totalHopLatencyMs: number;
    cumulativeLatencyMs: number;
    utilization: number;
}

export interface SimulationReport {
    config?: SimulationConfig;
    entryNodeIds?: string[];
    totalIncomingRps?: number;
    totalDeliveredRps?: number;
    totalDroppedRps?: number;
    endToEndLatencyMs?: number;
    totalMonthlyCostUsd?: number;
    deliveredRps: number;
    droppedRps: number;
    syncEndToEndLatencyMs: number;
    asyncPipelineLatencyMs: number;
    queueBacklogRps: number;
    monthlyCostUsd: number;
    smartRedirectsCount: number;
    bottlenecks: string[];
    observations: string[];
    latencyWaterfall: LatencyWaterfallHop[];
    nodeMetrics: Record<string, NodeSimulationMetric>;
    edgeMetrics: Record<string, EdgeSimulationMetric>;
    [key: string]: unknown;
}

function getNodeKey(node: ArchitectureNode): string {
    const tpl =
        typeof node.properties?.template_id === "string"
            ? node.properties.template_id
            : "";
    return `${tpl} ${node.type} ${node.category} ${node.name}`.toLowerCase();
}

function isClientOrActorNode(node: ArchitectureNode): boolean {
    const key = getNodeKey(node);
    return (
        node.type === "actor" ||
        node.type === "user" ||
        node.type === "client" ||
        key.includes("user") ||
        key.includes("actor") ||
        key.includes("frontend-app") ||
        key.includes("web & mobile") ||
        key.includes("mobile-app")
    );
}

function isLoadBalancerNode(node: ArchitectureNode): boolean {
    const key = getNodeKey(node);
    return (
        node.type === "load-balancer" ||
        key.includes("load-balancer") ||
        key.includes("load balancer")
    );
}

function isWafOrRateLimiterNode(node: ArchitectureNode): boolean {
    const key = getNodeKey(node);
    return (
        key.includes("waf") ||
        key.includes("firewall") ||
        key.includes("rate-limiter") ||
        key.includes("rate limiter")
    );
}

function isCircuitBreakerNode(node: ArchitectureNode): boolean {
    const key = getNodeKey(node);
    return key.includes("circuit-breaker") || key.includes("circuit breaker");
}

function isObservabilityNode(node: ArchitectureNode): boolean {
    const key = getNodeKey(node);
    return (
        node.category.toLowerCase() === "observability" ||
        node.type === "monitoring" ||
        node.type === "logging" ||
        node.type === "tracing" ||
        key.includes("prometheus") ||
        key.includes("grafana") ||
        key.includes("jaeger") ||
        key.includes("datadog") ||
        key.includes("observability")
    );
}

function isCacheOrCdnNode(node: ArchitectureNode): boolean {
    const key = getNodeKey(node);
    return (
        node.type === "cache" ||
        node.type === "cdn" ||
        key.includes("cache") ||
        key.includes("redis") ||
        key.includes("cdn") ||
        key.includes("semantic")
    );
}

function isReadReplicaNode(node: ArchitectureNode): boolean {
    const key = getNodeKey(node);
    return key.includes("read-replica") || key.includes("read replica");
}

function isDatabaseOrSearchNode(node: ArchitectureNode): boolean {
    const key = getNodeKey(node);
    return (
        node.type === "database" ||
        node.type === "storage" ||
        key.includes("db") ||
        key.includes("database") ||
        key.includes("vector") ||
        key.includes("llm") ||
        key.includes("inference") ||
        key.includes("replica") ||
        key.includes("search") ||
        key.includes("cluster") ||
        key.includes("storage") ||
        key.includes("cassandra")
    );
}

function isAsyncBrokerNode(node: ArchitectureNode): boolean {
    const key = getNodeKey(node);
    return (
        node.type === "queue" ||
        node.type === "streaming" ||
        key.includes("queue") ||
        key.includes("kafka") ||
        key.includes("streaming") ||
        key.includes("event log") ||
        key.includes("cdc")
    );
}

function isGatewayOrRouterNode(node: ArchitectureNode): boolean {
    const key = getNodeKey(node);
    return (
        node.type === "gateway" ||
        key.includes("gateway") ||
        key.includes("router") ||
        key.includes("proxy") ||
        key.includes("service-mesh") ||
        key.includes("service mesh")
    );
}

function resolveEntryNodes(
    nodes: ArchitectureNode[],
    inDegree: Map<string, number>,
    outDegree: Map<string, number>
): ArchitectureNode[] {
    if (nodes.length === 0) return [];
    if (nodes.length === 1) return [nodes[0]];

    const connectedNodes = nodes.filter(
        (n) => (inDegree.get(n.id) ?? 0) > 0 || (outDegree.get(n.id) ?? 0) > 0
    );
    if (connectedNodes.length === 0) return [];

    const clientRoots = connectedNodes.filter(
        (n) => isClientOrActorNode(n) && (inDegree.get(n.id) ?? 0) === 0
    );
    if (clientRoots.length > 0) return clientRoots;

    const anyClients = connectedNodes.filter((n) => isClientOrActorNode(n));
    if (anyClients.length > 0) return anyClients;

    const connectedSources = connectedNodes.filter(
        (n) =>
            (inDegree.get(n.id) ?? 0) === 0 &&
            (outDegree.get(n.id) ?? 0) > 0 &&
            !isDatabaseOrSearchNode(n) &&
            !isCacheOrCdnNode(n) &&
            !isObservabilityNode(n)
    );
    if (connectedSources.length > 0) return connectedSources;

    return connectedNodes.filter((n) => (inDegree.get(n.id) ?? 0) === 0);
}

function getSchemaDefaultParam(
    node: ArchitectureNode,
    paramKey: string,
    fallback: number
): number {
    const schema = resolveComponentParameterSchema(node);
    const field = schema.fields.find((f) => f.key === paramKey);
    return field ? field.defaultValue : fallback;
}

function getReplicas(node: ArchitectureNode): number {
    const props = node.properties ?? {};
    const schemaDefault = getSchemaDefaultParam(node, "replicas", 1);
    const raw =
        props.replicas ??
        props.ha_instances ??
        props.instances ??
        props.nodes ??
        schemaDefault;
    return Math.max(1, Math.min(64, Number(raw) || 1));
}

function getEffectiveCapacityRps(node: ArchitectureNode): number {
    const props = node.properties ?? {};
    const replicas = getReplicas(node);

    if (isClientOrActorNode(node)) {
        return Math.max(
            10_000_000,
            Number(props.max_capacity_rps ?? props.capacity_rps ?? 10_000_000)
        );
    }

    if (isObservabilityNode(node)) {
        const schemaCap = getSchemaDefaultParam(node, "capacity_rps", 16000);
        return Math.max(
            50_000,
            Number(props.max_capacity_rps ?? props.capacity_rps ?? schemaCap) *
            replicas
        );
    }

    const schemaDefaultCap = getSchemaDefaultParam(node, "capacity_rps", 1500);
    const rawUnitCap = Number(
        props.max_capacity_rps ?? props.capacity_rps ?? schemaDefaultCap
    );
    const perUnitCap = Math.max(5, rawUnitCap || schemaDefaultCap);
    return perUnitCap * replicas;
}

function getBaseLatencyMs(node: ArchitectureNode): number {
    const props = node.properties ?? {};
    const base = Number(props.base_latency_ms);
    if (Number.isFinite(base) && base >= 0) return base;
    return getSchemaDefaultParam(node, "base_latency_ms", 10);
}

function computeMmcQueueingDelayMs(
    baseLatencyMs: number,
    utilization: number,
    replicas: number
): number {
    if (baseLatencyMs <= 0 || utilization <= 0.01) return 0;

    const c = Math.max(1, Math.min(32, replicas));
    const rho = Math.min(utilization, 0.96);
    const a = c * rho;

    let sumTerms = 0;
    let term = 1;
    for (let k = 0; k < c; k++) {
        if (k > 0) term *= a / k;
        sumTerms += term;
    }
    const cTerm = ((term * a) / c) * (1 / (1 - rho));
    const erlangC = cTerm / (sumTerms + cTerm);

    const mmcWaitMs = (erlangC * baseLatencyMs) / (c * (1 - rho));

    const overloadPenaltyMs =
        utilization > 0.96
            ? baseLatencyMs * Math.min(utilization - 0.96, 3.0) * 2.5
            : 0;

    return Math.round(mmcWaitMs + overloadPenaltyMs);
}

function isWriteBranchEdge(
    edge: ArchitectureEdge,
    targetNode: ArchitectureNode
): boolean {
    const hint =
        `${edge.label ?? ""} ${edge.type} ${targetNode.name}`.toLowerCase();
    return (
        hint.includes("post") ||
        hint.includes("put") ||
        hint.includes("write") ||
        hint.includes("command") ||
        hint.includes("mutate") ||
        hint.includes("index")
    );
}

interface SmartDistributionResult {
    allocations: Map<string, number>;
    redirectSummary: string | null;
    redirectedRps: number;
}

/**
 * Capacity- & latency-aware adaptive traffic distributor:
 * - Excludes failed/offline downstream targets (0 allocation, 100% rerouted to healthy peers).
 * - Evaluates each candidate path's remaining safe RPS headroom (84% threshold minus current load)
 *   plus downstream bottleneck capacity and expected latency.
 * - Allocates traffic proportionally to path score (headroom / latency) and spills excess RPS
 *   from constrained branches onto uncongested sibling paths before any component saturates.
 */
function distributeTrafficSmartly(
    sourceNode: ArchitectureNode,
    candidateEdges: ArchitectureEdge[],
    totalDemandRps: number,
    nodesById: Map<string, ArchitectureNode>,
    outgoing: Map<string, ArchitectureEdge[]>,
    failedSet: ReadonlySet<string>,
    nodeIncomingRps: ReadonlyMap<string, number>,
    smartEnabled: boolean
): SmartDistributionResult {
    const allocations = new Map<string, number>();
    for (const edge of candidateEdges) {
        allocations.set(edge.id, 0);
    }

    if (candidateEdges.length === 0 || totalDemandRps <= 0) {
        return { allocations, redirectSummary: null, redirectedRps: 0 };
    }

    const healthyEdges = candidateEdges.filter((e) => {
        const t = nodesById.get(e.target);
        return Boolean(t && !failedSet.has(t.id));
    });

    if (healthyEdges.length === 0) {
        return { allocations, redirectSummary: null, redirectedRps: 0 };
    }

    if (healthyEdges.length === 1) {
        const onlyEdge = healthyEdges[0];
        allocations.set(onlyEdge.id, totalDemandRps);
        const failedCount = candidateEdges.length - healthyEdges.length;
        if (smartEnabled && failedCount > 0) {
            const targetNode = nodesById.get(onlyEdge.target);
            return {
                allocations,
                redirectSummary: `Smart routing failed over ${Math.round(totalDemandRps).toLocaleString()} rps from ${sourceNode.name} onto healthy path ${targetNode?.name ?? onlyEdge.target}.`,
                redirectedRps: totalDemandRps,
            };
        }
        return { allocations, redirectSummary: null, redirectedRps: 0 };
    }

    // Standard equal split when Smart Routing is disabled
    if (!smartEnabled) {
        const equalShare = totalDemandRps / healthyEdges.length;
        for (const edge of healthyEdges) {
            allocations.set(edge.id, equalShare);
        }
        return { allocations, redirectSummary: null, redirectedRps: 0 };
    }

    // Compute effective end-to-end path headroom & latency weight for each healthy branch
    const branchMetrics = healthyEdges.map((edge) => {
        const target = nodesById.get(edge.target)!;
        const directCap = getEffectiveCapacityRps(target);
        const alreadyLoaded = nodeIncomingRps.get(target.id) ?? 0;

        // Also inspect 1-hop downstream bottlenecks so traffic doesn't flood a healthy proxy
        // whose sole downstream backend is saturated or offline
        const nextEdges = (outgoing.get(target.id) ?? []).filter((ne) => {
            const nt = nodesById.get(ne.target);
            return Boolean(nt && !isObservabilityNode(nt));
        });
        let downstreamCap = Infinity;
        if (nextEdges.length > 0 && !isCacheOrCdnNode(target) && !isAsyncBrokerNode(target)) {
            const healthyDownstreamSum = nextEdges.reduce((sum, ne) => {
                const nt = nodesById.get(ne.target);
                if (!nt || failedSet.has(nt.id)) return sum;
                const ntLoaded = nodeIncomingRps.get(nt.id) ?? 0;
                return sum + Math.max(10, getEffectiveCapacityRps(nt) - ntLoaded);
            }, 0);
            downstreamCap = Math.max(10, healthyDownstreamSum);
        }

        const effectivePathCap = Math.min(directCap, downstreamCap);
        const safeCeilingRps = effectivePathCap * 0.84;
        const safeHeadroomRps = Math.max(0, safeCeilingRps - alreadyLoaded);
        const rawRemainingRps = Math.max(1, effectivePathCap - alreadyLoaded);

        const baseLat = Math.max(1, getBaseLatencyMs(target));
        const projectedUtil = (alreadyLoaded + totalDemandRps / healthyEdges.length) / Math.max(1, effectivePathCap);
        const expectedLat =
            baseLat +
            computeMmcQueueingDelayMs(baseLat, projectedUtil, getReplicas(target));

        // Score favors high safe capacity headroom and low expected latency
        const score =
            (safeHeadroomRps > 0 ? safeHeadroomRps : rawRemainingRps * 0.15) /
            Math.pow(expectedLat, 0.35);

        return {
            edge,
            target,
            effectivePathCap,
            safeHeadroomRps,
            score: Math.max(0.001, score),
        };
    });

    const totalSafeHeadroom = branchMetrics.reduce(
        (sum, b) => sum + b.safeHeadroomRps,
        0
    );

    if (totalSafeHeadroom >= totalDemandRps && totalSafeHeadroom > 0) {
        // Enough safe headroom exists across paths: water-fill weighted by score without exceeding safe ceilings
        let unallocated = totalDemandRps;
        const activeSet = new Set(branchMetrics);

        while (unallocated > 0.01 && activeSet.size > 0) {
            let activeScoreSum = 0;
            for (const b of activeSet) activeScoreSum += b.score;

            let spilledThisPass = 0;
            for (const b of Array.from(activeSet)) {
                const currentAlloc = allocations.get(b.edge.id) ?? 0;
                const roomLeft = Math.max(0, b.safeHeadroomRps - currentAlloc);
                const desiredShare =
                    activeScoreSum > 0
                        ? unallocated * (b.score / activeScoreSum)
                        : unallocated / activeSet.size;

                if (desiredShare >= roomLeft) {
                    allocations.set(b.edge.id, currentAlloc + roomLeft);
                    spilledThisPass += desiredShare - roomLeft;
                    activeSet.delete(b);
                } else {
                    allocations.set(b.edge.id, currentAlloc + desiredShare);
                }
            }
            unallocated = spilledThisPass;
            if (spilledThisPass <= 0.01) break;
        }
    } else {
        // Demand exceeds total safe headroom: allocate safe headroom first, then spill remainder
        // proportionally by total effective path capacity so overload is minimized
        let remaining = totalDemandRps;
        for (const b of branchMetrics) {
            const grant = Math.min(remaining, b.safeHeadroomRps);
            allocations.set(b.edge.id, grant);
            remaining -= grant;
        }
        if (remaining > 0) {
            const totalCap = branchMetrics.reduce(
                (sum, b) => sum + b.effectivePathCap,
                0
            );
            for (const b of branchMetrics) {
                const extra =
                    totalCap > 0
                        ? remaining * (b.effectivePathCap / totalCap)
                        : remaining / branchMetrics.length;
                allocations.set(
                    b.edge.id,
                    (allocations.get(b.edge.id) ?? 0) + extra
                );
            }
        }
    }

    // Measure how much traffic was intelligently shifted compared to a naive equal split
    const naiveEqualShare = totalDemandRps / candidateEdges.length;
    let shiftedRps = 0;
    let topRecipient = branchMetrics[0];
    let mostRelieved = branchMetrics[0];
    let maxGain = -Infinity;
    let maxRelief = -Infinity;

    for (const b of branchMetrics) {
        const assigned = allocations.get(b.edge.id) ?? 0;
        const delta = assigned - naiveEqualShare;
        if (delta > 0) {
            shiftedRps += delta;
            if (delta > maxGain) {
                maxGain = delta;
                topRecipient = b;
            }
        } else if (-delta > maxRelief) {
            maxRelief = -delta;
            mostRelieved = b;
        }
    }

    const roundedShift = Math.round(shiftedRps);
    const failedBypassed = candidateEdges.length - healthyEdges.length;

    if (roundedShift >= 15 || failedBypassed > 0) {
        const detail =
            failedBypassed > 0
                ? `Smart routing bypassed ${failedBypassed} offline target${failedBypassed > 1 ? "s" : ""} from ${sourceNode.name} and steered ${Math.round(allocations.get(topRecipient.edge.id) ?? 0).toLocaleString()} rps to ${topRecipient.target.name}.`
                : `Smart routing redirected ${roundedShift.toLocaleString()} rps from ${mostRelieved.target.name} to ${topRecipient.target.name} based on available RPS capacity & latency.`;
        return {
            allocations,
            redirectSummary: detail,
            redirectedRps: roundedShift,
        };
    }

    return { allocations, redirectSummary: null, redirectedRps: 0 };
}

export function runArchitectureSimulation(
    document: ArchitectureDocument,
    config: SimulationConfig
): SimulationReport {
    const smartRoutingEnabled = config.smartRouting !== false;
    const safeIncomingRps = Math.max(
        0,
        Math.min(100_000_000, Number(config.incomingRps) || 0)
    );
    const nodesById = new Map(document.nodes.map((n) => [n.id, n]));
    const failedSet = new Set(config.failedNodeIds ?? []);

    const inDegree = new Map<string, number>();
    const outDegree = new Map<string, number>();
    const outgoing = new Map<string, ArchitectureEdge[]>();

    for (const node of document.nodes) {
        inDegree.set(node.id, 0);
        outDegree.set(node.id, 0);
        outgoing.set(node.id, []);
    }

    for (const edge of document.edges) {
        if (!nodesById.has(edge.source) || !nodesById.has(edge.target)) continue;
        inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
        outDegree.set(edge.source, (outDegree.get(edge.source) ?? 0) + 1);
        outgoing.get(edge.source)?.push(edge);
    }

    const roots = resolveEntryNodes(document.nodes, inDegree, outDegree);

    // Kahn's topological sort
    const remainingIn = new Map(inDegree);
    const queue: string[] = [];
    for (const node of document.nodes) {
        if ((remainingIn.get(node.id) ?? 0) === 0) {
            queue.push(node.id);
        }
    }

    const topoOrder: string[] = [];
    const visitedTopo = new Set<string>();
    while (queue.length > 0) {
        const id = queue.shift()!;
        if (visitedTopo.has(id)) continue;
        visitedTopo.add(id);
        topoOrder.push(id);
        for (const edge of outgoing.get(id) ?? []) {
            const nextDeg = (remainingIn.get(edge.target) ?? 1) - 1;
            remainingIn.set(edge.target, nextDeg);
            if (nextDeg <= 0) {
                queue.push(edge.target);
            }
        }
    }
    for (const node of document.nodes) {
        if (!visitedTopo.has(node.id)) {
            topoOrder.push(node.id);
        }
    }

    const nodeIncomingRps = new Map<string, number>();
    const nodeIsAsync = new Map<string, boolean>();
    const edgeRps = new Map<string, number>();
    const routingObservations: string[] = [];
    let smartRedirectsCount = 0;

    for (const root of roots) {
        nodeIncomingRps.set(
            root.id,
            (nodeIncomingRps.get(root.id) ?? 0) + safeIncomingRps / roots.length
        );
        nodeIsAsync.set(root.id, false);
    }

    let queueBacklogRps = 0;
    let edgeFilteredRps = 0;

    const writeRatio =
        config.workload === "write-burst"
            ? 0.8
            : config.workload === "spike-stress"
                ? 0.4
                : 0.2;
    const workloadCacheMultiplier =
        config.workload === "write-burst"
            ? 0.25
            : config.workload === "spike-stress"
                ? 0.6
                : 1.0;

    const serviceCacheShield = new Map<string, number>();
    for (const node of document.nodes) {
        const outEdges = outgoing.get(node.id) ?? [];
        let bestHit = 0;
        for (const edge of outEdges) {
            const target = nodesById.get(edge.target);
            if (target && isCacheOrCdnNode(target) && !failedSet.has(target.id)) {
                const nodeHitPct = Number(target.properties?.hit_ratio_pct);
                const schemaHitPct = getSchemaDefaultParam(target, "hit_ratio_pct", 75);
                const rawHit = Number.isFinite(nodeHitPct)
                    ? Math.min(0.99, Math.max(0, nodeHitPct / 100))
                    : schemaHitPct / 100;
                bestHit = Math.max(bestHit, rawHit * workloadCacheMultiplier);
            }
        }
        serviceCacheShield.set(node.id, bestHit);
    }

    for (const nodeId of topoOrder) {
        const node = nodesById.get(nodeId);
        if (!node) continue;

        const rpsIn = nodeIncomingRps.get(nodeId) ?? 0;
        const isFailed = failedSet.has(nodeId);
        const isAsync = nodeIsAsync.get(nodeId) ?? false;

        if (rpsIn <= 0 || isFailed) {
            if (isFailed && rpsIn > 0 && isAsync) {
                queueBacklogRps += rpsIn;
            }
            continue;
        }

        const outEdges = outgoing.get(nodeId) ?? [];
        if (outEdges.length === 0) continue;

        const capacity = getEffectiveCapacityRps(node);
        let demandToRoute = isClientOrActorNode(node)
            ? rpsIn
            : Math.min(rpsIn, capacity);

        if (isWafOrRateLimiterNode(node)) {
            const blockRatio = config.workload === "spike-stress" ? 0.15 : 0.03;
            const blocked = demandToRoute * blockRatio;
            edgeFilteredRps += blocked;
            demandToRoute -= blocked;
        }

        if (isCircuitBreakerNode(node)) {
            const healthyTargets = outEdges.filter((e) => !failedSet.has(e.target));
            const allTargetsDown = healthyTargets.length === 0;
            const overloadedWithoutSpare =
                !smartRoutingEnabled &&
                outEdges.some((e) => {
                    if (failedSet.has(e.target)) return true;
                    const t = nodesById.get(e.target);
                    return t ? demandToRoute > getEffectiveCapacityRps(t) * 1.1 : false;
                });
            if (allTargetsDown || overloadedWithoutSpare) {
                const tripped = demandToRoute * 0.25;
                edgeFilteredRps += tripped;
                demandToRoute -= tripped;
            }
        }

        if (isCacheOrCdnNode(node)) {
            const nodeHitPct = Number(node.properties?.hit_ratio_pct);
            const schemaHitPct = getSchemaDefaultParam(node, "hit_ratio_pct", 75);
            const rawHit = Number.isFinite(nodeHitPct)
                ? Math.min(0.99, Math.max(0, nodeHitPct / 100))
                : schemaHitPct / 100;
            const effectiveHit = rawHit * workloadCacheMultiplier;
            demandToRoute = demandToRoute * (1 - effectiveHit);
        }

        if (demandToRoute <= 0) continue;

        const enteringAsyncBranch = isAsync || isAsyncBrokerNode(node);

        const telemetryEdges = outEdges.filter((e) => {
            const t = nodesById.get(e.target);
            return t ? isObservabilityNode(t) : false;
        });
        const primaryEdges = outEdges.filter((e) => !telemetryEdges.includes(e));

        for (const edge of telemetryEdges) {
            if (failedSet.has(edge.target)) {
                edgeRps.set(edge.id, 0);
                continue;
            }
            edgeRps.set(edge.id, demandToRoute);
            nodeIncomingRps.set(
                edge.target,
                (nodeIncomingRps.get(edge.target) ?? 0) + demandToRoute
            );
            nodeIsAsync.set(edge.target, true);
        }

        if (primaryEdges.length === 0) continue;

        // 1. Async Broker / Kafka Event Log enforces consumer drain cap and broadcasts to consumers
        if (isAsyncBrokerNode(node)) {
            const drainCap = Number(
                node.properties?.drain_rate_rps ??
                getSchemaDefaultParam(node, "drain_rate_rps", 6000)
            );
            const deliverableStreamRps = Math.min(demandToRoute, Math.max(10, drainCap));
            if (demandToRoute > deliverableStreamRps) {
                queueBacklogRps += demandToRoute - deliverableStreamRps;
            }

            for (const edge of primaryEdges) {
                const targetNode = nodesById.get(edge.target);
                if (!targetNode) continue;
                if (failedSet.has(edge.target)) {
                    queueBacklogRps += deliverableStreamRps;
                    edgeRps.set(edge.id, 0);
                    continue;
                }
                edgeRps.set(edge.id, deliverableStreamRps);
                nodeIncomingRps.set(
                    edge.target,
                    (nodeIncomingRps.get(edge.target) ?? 0) + deliverableStreamRps
                );
                nodeIsAsync.set(edge.target, true);
            }
            continue;
        }

        // 2. Load Balancer: capacity- & latency-aware smart path steering
        if (isLoadBalancerNode(node)) {
            const dist = distributeTrafficSmartly(
                node,
                primaryEdges,
                demandToRoute,
                nodesById,
                outgoing,
                failedSet,
                nodeIncomingRps,
                smartRoutingEnabled
            );
            if (dist.redirectSummary) {
                smartRedirectsCount += 1;
                routingObservations.push(dist.redirectSummary);
            }

            for (const edge of primaryEdges) {
                const branchRps = dist.allocations.get(edge.id) ?? 0;
                edgeRps.set(edge.id, branchRps);
                if (branchRps <= 0) continue;

                const edgeAsync = enteringAsyncBranch || edge.type === "async-event";
                nodeIncomingRps.set(
                    edge.target,
                    (nodeIncomingRps.get(edge.target) ?? 0) + branchRps
                );
                const prevTargetAsync = nodeIsAsync.get(edge.target);
                nodeIsAsync.set(
                    edge.target,
                    prevTargetAsync === undefined ? edgeAsync : prevTargetAsync && edgeAsync
                );
            }
            continue;
        }

        // 3. Gateway / Service Mesh: splits Read vs Write pools, then smart-steers within each pool
        if (isGatewayOrRouterNode(node) && primaryEdges.length > 1) {
            const writeEdges = primaryEdges.filter((e) => {
                const t = nodesById.get(e.target);
                return t ? isWriteBranchEdge(e, t) : false;
            });
            const readEdges = primaryEdges.filter((e) => !writeEdges.includes(e));

            const pools =
                writeEdges.length > 0 && readEdges.length > 0
                    ? [
                        { edges: writeEdges, demand: demandToRoute * writeRatio },
                        { edges: readEdges, demand: demandToRoute * (1 - writeRatio) },
                    ]
                    : [{ edges: primaryEdges, demand: demandToRoute }];

            for (const pool of pools) {
                const dist = distributeTrafficSmartly(
                    node,
                    pool.edges,
                    pool.demand,
                    nodesById,
                    outgoing,
                    failedSet,
                    nodeIncomingRps,
                    smartRoutingEnabled
                );
                if (dist.redirectSummary) {
                    smartRedirectsCount += 1;
                    routingObservations.push(dist.redirectSummary);
                }

                for (const edge of pool.edges) {
                    const branchRps = dist.allocations.get(edge.id) ?? 0;
                    edgeRps.set(edge.id, branchRps);
                    if (branchRps <= 0) continue;

                    const edgeAsync =
                        enteringAsyncBranch || edge.type === "async-event";
                    nodeIncomingRps.set(
                        edge.target,
                        (nodeIncomingRps.get(edge.target) ?? 0) + branchRps
                    );
                    const prevTargetAsync = nodeIsAsync.get(edge.target);
                    nodeIsAsync.set(
                        edge.target,
                        prevTargetAsync === undefined
                            ? edgeAsync
                            : prevTargetAsync && edgeAsync
                    );
                }
            }
            continue;
        }

        // 4. Service / Compute / Security / Client nodes:
        // - Full lookup load goes to connected Caches & Async Brokers
        // - Cache-missed load smart-steers across Data stores / Read Replicas by capacity
        // - Multi-target downstream service calls smart-steer across sibling paths by headroom
        const cacheShield = serviceCacheShield.get(nodeId) ?? 0;
        const cacheAndBrokerEdges = primaryEdges.filter((e) => {
            const t = nodesById.get(e.target);
            return t ? isCacheOrCdnNode(t) || isAsyncBrokerNode(t) : false;
        });
        const dbEdges = primaryEdges.filter((e) => {
            const t = nodesById.get(e.target);
            return t ? isDatabaseOrSearchNode(t) : false;
        });
        const otherPrimaryEdges = primaryEdges.filter(
            (e) => !cacheAndBrokerEdges.includes(e) && !dbEdges.includes(e)
        );

        for (const edge of cacheAndBrokerEdges) {
            const edgeAsync = enteringAsyncBranch || edge.type === "async-event";
            if (failedSet.has(edge.target)) {
                if (edgeAsync) queueBacklogRps += demandToRoute;
                edgeRps.set(edge.id, 0);
                continue;
            }
            edgeRps.set(edge.id, demandToRoute);
            nodeIncomingRps.set(
                edge.target,
                (nodeIncomingRps.get(edge.target) ?? 0) + demandToRoute
            );
            const prevTargetAsync = nodeIsAsync.get(edge.target);
            nodeIsAsync.set(
                edge.target,
                prevTargetAsync === undefined ? edgeAsync : prevTargetAsync && edgeAsync
            );
        }

        if (dbEdges.length > 0) {
            const missLoad = demandToRoute * (1 - cacheShield);
            const replicaDbEdges = dbEdges.filter((e) => {
                const t = nodesById.get(e.target);
                return t ? isReadReplicaNode(t) && !failedSet.has(t.id) : false;
            });
            const primaryDbEdges = dbEdges.filter(
                (e) => !replicaDbEdges.includes(e)
            );

            const dbPools =
                replicaDbEdges.length > 0 && primaryDbEdges.length > 0
                    ? [
                        { edges: replicaDbEdges, demand: missLoad * (1 - writeRatio) },
                        { edges: primaryDbEdges, demand: missLoad * writeRatio },
                    ]
                    : [{ edges: dbEdges, demand: missLoad }];

            for (const pool of dbPools) {
                const dist = distributeTrafficSmartly(
                    node,
                    pool.edges,
                    pool.demand,
                    nodesById,
                    outgoing,
                    failedSet,
                    nodeIncomingRps,
                    smartRoutingEnabled
                );
                if (dist.redirectSummary) {
                    smartRedirectsCount += 1;
                    routingObservations.push(dist.redirectSummary);
                }

                for (const edge of pool.edges) {
                    const branchRps = dist.allocations.get(edge.id) ?? 0;
                    edgeRps.set(edge.id, branchRps);
                    if (branchRps <= 0) continue;

                    const edgeAsync =
                        enteringAsyncBranch || edge.type === "async-event";
                    nodeIncomingRps.set(
                        edge.target,
                        (nodeIncomingRps.get(edge.target) ?? 0) + branchRps
                    );
                    const prevTargetAsync = nodeIsAsync.get(edge.target);
                    nodeIsAsync.set(
                        edge.target,
                        prevTargetAsync === undefined
                            ? edgeAsync
                            : prevTargetAsync && edgeAsync
                    );
                }
            }
        }

        if (otherPrimaryEdges.length > 0) {
            const dist = distributeTrafficSmartly(
                node,
                otherPrimaryEdges,
                demandToRoute,
                nodesById,
                outgoing,
                failedSet,
                nodeIncomingRps,
                smartRoutingEnabled
            );
            if (dist.redirectSummary) {
                smartRedirectsCount += 1;
                routingObservations.push(dist.redirectSummary);
            }

            for (const edge of otherPrimaryEdges) {
                const branchRps = dist.allocations.get(edge.id) ?? 0;
                edgeRps.set(edge.id, branchRps);
                if (branchRps <= 0) {
                    const edgeAsync =
                        enteringAsyncBranch || edge.type === "async-event";
                    if (failedSet.has(edge.target) && edgeAsync) {
                        queueBacklogRps += demandToRoute / otherPrimaryEdges.length;
                    }
                    continue;
                }

                const edgeAsync = enteringAsyncBranch || edge.type === "async-event";
                nodeIncomingRps.set(
                    edge.target,
                    (nodeIncomingRps.get(edge.target) ?? 0) + branchRps
                );
                const prevTargetAsync = nodeIsAsync.get(edge.target);
                nodeIsAsync.set(
                    edge.target,
                    prevTargetAsync === undefined ? edgeAsync : prevTargetAsync && edgeAsync
                );
            }
        }
    }

    const nodeMetrics: Record<string, NodeSimulationMetric> = {};
    const edgeMetrics: Record<string, EdgeSimulationMetric> = {};
    const bottlenecks: string[] = [];
    const observations: string[] = [];

    let totalMonthlyCostUsd = 0;
    let worstSyncSurvivingRatio = 1;

    for (const node of document.nodes) {
        const rpsIn = nodeIncomingRps.get(node.id) ?? 0;
        const isFailed = failedSet.has(node.id);
        const isAsync = nodeIsAsync.get(node.id) ?? false;
        const replicas = getReplicas(node);
        const capacity = getEffectiveCapacityRps(node);
        const utilization = isFailed ? 1 : rpsIn / capacity;
        const baseLat = getBaseLatencyMs(node);

        if (!isAsync && rpsIn > 0) {
            const survivingRatio = isFailed ? 0 : Math.min(1, capacity / rpsIn);
            if (survivingRatio < worstSyncSurvivingRatio) {
                worstSyncSurvivingRatio = survivingRatio;
            }
        }

        const queueingDelay =
            isFailed || rpsIn === 0
                ? 0
                : computeMmcQueueingDelayMs(baseLat, utilization, replicas);
        const totalLatency = isFailed ? 0 : baseLat + queueingDelay;

        const effectiveProcessedRps = isFailed ? 0 : Math.min(rpsIn, capacity);
        const nodeDroppedRps = isFailed
            ? rpsIn
            : Math.max(0, rpsIn - effectiveProcessedRps);
        const costBreakdown = resolveComponentCostBreakdown(
            node,
            effectiveProcessedRps
        );
        totalMonthlyCostUsd += costBreakdown.totalMonthlyCostUsd;

        let status: NodeSimulationMetric["status"] = "idle";
        if (isFailed) {
            status = "failed";
            bottlenecks.push(node.name);
            observations.push(
                `Chaos fault active: ${node.name} is offline and dropping incoming traffic.`
            );
        } else if (utilization >= 0.85) {
            status = "bottleneck";
            bottlenecks.push(node.name);
            observations.push(
                `Bottleneck on ${node.name} (${Math.round(utilization * 100)}% capacity across ${replicas} replica${replicas > 1 ? "s" : ""}) — add replicas or increase Max RPS.`
            );
        } else if (rpsIn > 0) {
            status = "active";
        }

        nodeMetrics[node.id] = {
            nodeId: node.id,
            name: node.name,
            category: node.category,
            incomingRps: rpsIn,
            outgoingRps: effectiveProcessedRps,
            droppedRps: nodeDroppedRps,
            capacityRps: capacity,
            utilization,
            baseLatencyMs: baseLat,
            queueingDelayMs: queueingDelay,
            latencyMs: totalLatency,
            monthlyCostUsd: costBreakdown.totalMonthlyCostUsd,
            isAsync,
            isFailed,
            status,
        };
    }

    for (const edge of document.edges) {
        const rps = edgeRps.get(edge.id) ?? 0;
        const targetMetric = nodeMetrics[edge.target];
        edgeMetrics[edge.id] = {
            edgeId: edge.id,
            source: edge.source,
            target: edge.target,
            throughputRps: rps,
            latencyMs: targetMetric?.latencyMs ?? 0,
            isAsync: Boolean(targetMetric?.isAsync || edge.type === "async-event"),
            congested: Boolean(
                targetMetric &&
                (targetMetric.status === "bottleneck" || targetMetric.isFailed)
            ),
        };
    }

    const bestSyncMs = new Map<string, number>();
    const bestSyncParent = new Map<string, string | null>();
    const bestAsyncMs = new Map<string, number>();

    for (const root of roots) {
        const m = nodeMetrics[root.id];
        if (m && !m.isFailed) {
            bestSyncMs.set(root.id, m.latencyMs);
            bestSyncParent.set(root.id, null);
        }
    }

    for (const nodeId of topoOrder) {
        const node = nodesById.get(nodeId);
        const metric = nodeMetrics[nodeId];
        if (!node || !metric || metric.isFailed) continue;

        const curSync = bestSyncMs.get(nodeId);
        const curAsync = bestAsyncMs.get(nodeId);
        const nodeForcesAsync = isAsyncBrokerNode(node);

        for (const edge of outgoing.get(nodeId) ?? []) {
            if ((edgeRps.get(edge.id) ?? 0) <= 0) continue;
            const targetNode = nodesById.get(edge.target);
            const targetMetric = nodeMetrics[edge.target];
            if (!targetNode || !targetMetric || targetMetric.isFailed) continue;

            const edgeIsAsync =
                nodeForcesAsync ||
                edge.type === "async-event" ||
                isObservabilityNode(targetNode);

            if (curSync !== undefined) {
                const nextTotal = curSync + targetMetric.latencyMs;
                if (!edgeIsAsync) {
                    if (nextTotal > (bestSyncMs.get(edge.target) ?? -1)) {
                        bestSyncMs.set(edge.target, nextTotal);
                        bestSyncParent.set(edge.target, nodeId);
                    }
                } else if (nextTotal > (bestAsyncMs.get(edge.target) ?? -1)) {
                    bestAsyncMs.set(edge.target, nextTotal);
                }
            }

            if (curAsync !== undefined) {
                const nextAsyncTotal = curAsync + targetMetric.latencyMs;
                if (nextAsyncTotal > (bestAsyncMs.get(edge.target) ?? -1)) {
                    bestAsyncMs.set(edge.target, nextAsyncTotal);
                }
            }
        }
    }

    let maxSyncLatencyMs = 0;
    let worstSyncEndNodeId: string | null = null;
    for (const [nodeId, lat] of bestSyncMs) {
        if (lat >= maxSyncLatencyMs) {
            maxSyncLatencyMs = lat;
            worstSyncEndNodeId = nodeId;
        }
    }

    let maxAsyncLatencyMs = 0;
    for (const lat of bestAsyncMs.values()) {
        if (lat > maxAsyncLatencyMs) {
            maxAsyncLatencyMs = lat;
        }
    }

    const worstSyncChain: LatencyWaterfallHop[] = [];
    if (worstSyncEndNodeId) {
        const pathIds: string[] = [];
        const seen = new Set<string>();
        let curr: string | null = worstSyncEndNodeId;
        while (curr && !seen.has(curr)) {
            seen.add(curr);
            pathIds.push(curr);
            curr = bestSyncParent.get(curr) ?? null;
        }
        pathIds.reverse();

        let cumMs = 0;
        pathIds.forEach((id, idx) => {
            const n = nodesById.get(id)!;
            const m = nodeMetrics[id]!;
            const baseLat = getBaseLatencyMs(n);
            const qDelay = Math.max(0, m.latencyMs - baseLat);
            cumMs += m.latencyMs;
            worstSyncChain.push({
                step: idx + 1,
                nodeId: n.id,
                nodeName: n.name,
                baseLatencyMs: baseLat,
                queueingDelayMs: qDelay,
                totalHopLatencyMs: m.latencyMs,
                cumulativeLatencyMs: cumMs,
                utilization: m.utilization,
            });
        });
    }

    observations.push(...routingObservations);

    if (edgeFilteredRps > 0) {
        observations.push(
            `Edge / circuit protection shed ~${Math.round(edgeFilteredRps).toLocaleString()} rps to safeguard downstream services.`
        );
    }

    if (observations.length === 0) {
        observations.push(
            "Healthy flow: all active components operating within safe capacity (<85% load)."
        );
    }

    const effectivePoolRps = Math.max(0, safeIncomingRps - edgeFilteredRps);
    const deliveredRps =
        roots.length === 0
            ? 0
            : Math.round(effectivePoolRps * worstSyncSurvivingRatio);
    const droppedRps = Math.max(0, safeIncomingRps - deliveredRps);
    const roundedSyncLat = Math.round(maxSyncLatencyMs);
    const roundedCostUsd = Number(totalMonthlyCostUsd.toFixed(3));

    return {
        config,
        entryNodeIds: roots.map((r) => r.id),
        totalIncomingRps: safeIncomingRps,
        totalDeliveredRps: deliveredRps,
        totalDroppedRps: droppedRps,
        endToEndLatencyMs: roundedSyncLat,
        totalMonthlyCostUsd: roundedCostUsd,
        deliveredRps,
        droppedRps,
        syncEndToEndLatencyMs: roundedSyncLat,
        asyncPipelineLatencyMs: Math.round(maxAsyncLatencyMs),
        queueBacklogRps: Math.round(queueBacklogRps),
        monthlyCostUsd: roundedCostUsd,
        smartRedirectsCount,
        bottlenecks,
        observations,
        latencyWaterfall: worstSyncChain,
        nodeMetrics,
        edgeMetrics,
    };
}