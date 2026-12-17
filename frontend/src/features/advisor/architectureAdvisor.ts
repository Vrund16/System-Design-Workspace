import type { ValidateArchitectureResponse } from "../../api/validation";
import type {
  ArchitectureDocument,
  ArchitectureEdge,
  ArchitectureNode,
} from "../../types/architecture";
import {
  addEdgeToDocument,
  addNodeToDocument,
  updateEdgeInDocument,
  updateNodeInDocument,
} from "../architecture";
import type { SimulationReport } from "../simulation/simulationEngine";

export type AdvisorSeverity = "critical" | "warning" | "optimization";

export type AdvisorCategory =
  | "Bottleneck"
  | "High Availability"
  | "Caching"
  | "Async Decoupling"
  | "Cost & Sizing";

export interface AdvisorAutoFix {
  label: string;
  apply: (doc: ArchitectureDocument) => ArchitectureDocument;
}

export interface AdvisorRecommendation {
  id: string;
  severity: AdvisorSeverity;
  category: AdvisorCategory;
  title: string;
  problem: string;
  recommendation: string;
  impactEstimate: string;
  affectedNodeIds: string[];
  autoFix?: AdvisorAutoFix;
}

function getReplicas(node: ArchitectureNode): number {
  const raw = Number(node.properties?.replicas);
  return Number.isFinite(raw) && raw >= 1 ? Math.round(raw) : 1;
}

function getNodeKey(node: ArchitectureNode): string {
  return `${node.properties?.template_id ?? ""} ${node.type} ${node.category}`.toLowerCase();
}

function isCacheNode(node: ArchitectureNode): boolean {
  const key = getNodeKey(node);
  return key.includes("redis") || key.includes("cache");
}

function isComputeServiceNode(node: ArchitectureNode): boolean {
  const key = getNodeKey(node);
  if (
    key.includes("actor") ||
    key.includes("user") ||
    key.includes("gateway") ||
    key.includes("load-balancer") ||
    key.includes("load balancer") ||
    key.includes("cdn") ||
    key.includes("waf") ||
    key.includes("firewall") ||
    key.includes("rate-limiter") ||
    key.includes("circuit-breaker") ||
    key.includes("service-mesh") ||
    key.includes("database") ||
    key.includes("relational") ||
    key.includes("nosql") ||
    key.includes("cache") ||
    key.includes("redis") ||
    key.includes("queue") ||
    key.includes("streaming") ||
    key.includes("kafka") ||
    key.includes("storage") ||
    key.includes("monitoring") ||
    key.includes("logging") ||
    key.includes("tracing") ||
    key.includes("observability") ||
    key.includes("secrets") ||
    key.includes("external")
  ) {
    return false;
  }
  return (
    node.category.toLowerCase() === "compute" ||
    key.includes("backend-service") ||
    key.includes("service")
  );
}

function isDatabaseNode(node: ArchitectureNode): boolean {
  const key = getNodeKey(node);
  return (
    key.includes("relational-database") ||
    key.includes("nosql-database") ||
    key.includes("read-replica") ||
    key.includes("relational") ||
    key.includes("nosql") ||
    key.includes("database") ||
    key.includes("cassandra")
  );
}

function isPrimaryReadDatabase(node: ArchitectureNode): boolean {
  const key = getNodeKey(node);
  return (
    key.includes("relational-database") ||
    key.includes("nosql-database") ||
    key.includes("relational") ||
    key.includes("nosql") ||
    key.includes("cassandra") ||
    node.type.toLowerCase() === "database"
  );
}

function isLoadBalancingDispatcher(node: ArchitectureNode): boolean {
  const key = getNodeKey(node);
  return (
    key.includes("load-balancer") ||
    key.includes("load balancer") ||
    key.includes("api-gateway") ||
    key.includes("gateway")
  );
}

function isSpofCandidateNode(node: ArchitectureNode): boolean {
  const key = getNodeKey(node);
  if (
    key.includes("actor") ||
    key.includes("user") ||
    key.includes("external") ||
    key.includes("serverless") ||
    key.includes("function") ||
    key.includes("monitoring") ||
    key.includes("logging") ||
    key.includes("tracing") ||
    key.includes("observability") ||
    key.includes("secrets")
  ) {
    return false;
  }
  return (
    isComputeServiceNode(node) ||
    isLoadBalancingDispatcher(node) ||
    isDatabaseNode(node)
  );
}

function isAsyncHeavyTarget(node: ArchitectureNode): boolean {
  const key = getNodeKey(node);
  const templateId = String(node.properties?.template_id ?? "").toLowerCase();
  return (
    templateId === "worker" ||
    templateId === "notification-service" ||
    node.type.toLowerCase() === "worker" ||
    key.includes("notification")
  );
}

function isCostOptimizableNode(node: ArchitectureNode): boolean {
  const key = getNodeKey(node);
  return !key.includes("actor") && !key.includes("user") && !key.includes("external");
}

function setNodeReplicas(
  doc: ArchitectureDocument,
  nodeId: string,
  replicas: number
): ArchitectureDocument {
  const target = doc.nodes.find((n) => n.id === nodeId);
  if (!target) return doc;
  return updateNodeInDocument(doc, nodeId, {
    properties: {
      ...target.properties,
      replicas,
    },
  });
}

function buildLoadBalancedSet(
  doc: ArchitectureDocument,
  nodesById: Map<string, ArchitectureNode>,
  simReport: SimulationReport | null
): Set<string> {
  const outgoing = new Map<string, ArchitectureEdge[]>();
  for (const edge of doc.edges) {
    const list = outgoing.get(edge.source) ?? [];
    list.push(edge);
    outgoing.set(edge.source, list);
  }

  const balanced = new Set<string>();
  for (const node of doc.nodes) {
    if (!isLoadBalancingDispatcher(node)) continue;
    const out = outgoing.get(node.id) ?? [];
    const activeTargets = out
      .map((e) => nodesById.get(e.target))
      .filter((t): t is ArchitectureNode => {
        if (!t) return false;
        if (simReport?.nodeMetrics[t.id]?.isFailed) return false;
        return true;
      });
    const uniqueTargets = new Set(activeTargets.map((t) => t.id));
    if (uniqueTargets.size >= 2) {
      for (const id of uniqueTargets) {
        balanced.add(id);
      }
    }
  }
  return balanced;
}

const SEVERITY_RANK: Record<AdvisorSeverity, number> = {
  critical: 0,
  warning: 1,
  optimization: 2,
};

/**
 * Inspects architecture graph topology, live simulation metrics, and validation findings
 * to produce prioritized, actionable recommendations with one-click auto-fixes.
 */
export function analyzeArchitecture(
  doc: ArchitectureDocument,
  simReport: SimulationReport | null,
  validationReport: ValidateArchitectureResponse | null
): AdvisorRecommendation[] {
  if (doc.nodes.length === 0) {
    return [];
  }

  const recommendations: AdvisorRecommendation[] = [];
  const nodesById = new Map(doc.nodes.map((n) => [n.id, n]));
  const outgoingByNode = new Map<string, ArchitectureEdge[]>();
  const incomingByNode = new Map<string, ArchitectureEdge[]>();

  for (const edge of doc.edges) {
    const out = outgoingByNode.get(edge.source) ?? [];
    out.push(edge);
    outgoingByNode.set(edge.source, out);

    const inc = incomingByNode.get(edge.target) ?? [];
    inc.push(edge);
    incomingByNode.set(edge.target, inc);
  }

  const loadBalancedNodeIds = buildLoadBalancedSet(doc, nodesById, simReport);
  const validationErrorNodeIds = new Set(
    (validationReport?.findings ?? [])
      .filter((f) => f.severity === "error")
      .flatMap((f) => f.affected_node_ids)
  );

  // 1. Chaos Outage Without Failover
  if (simReport) {
    const failedMetrics = Object.values(simReport.nodeMetrics).filter(
      (m) => m.isFailed
    );
    if (failedMetrics.length > 0 && simReport.droppedRps > 0) {
      for (const failedMetric of failedMetrics) {
        const failedNode = nodesById.get(failedMetric.nodeId);
        if (!failedNode) continue;

        const upstreamEdges = incomingByNode.get(failedNode.id) ?? [];
        const upstreamLb = upstreamEdges
          .map((e) => nodesById.get(e.source))
          .find((u) => u && isLoadBalancingDispatcher(u));

        const siblingCount = upstreamLb
          ? (outgoingByNode.get(upstreamLb.id) ?? []).filter(
              (e) =>
                e.target !== failedNode.id &&
                !simReport.nodeMetrics[e.target]?.isFailed
            ).length
          : 0;

        const reason = upstreamLb
          ? siblingCount === 0
            ? `${upstreamLb.name} has no healthy sibling replica behind it to reroute traffic.`
            : `Remaining healthy capacity behind ${upstreamLb.name} cannot absorb full failover volume.`
          : `Traffic enters or flows through ${failedNode.name} with no upstream Load Balancer and redundant sibling path.`;

        recommendations.push({
          id: `chaos-${failedNode.id}`,
          severity: "critical",
          category: "High Availability",
          title: `Chaos Outage on ${failedNode.name} Without Failover`,
          problem: `Killing ${failedNode.name} is dropping ~${Math.round(simReport.droppedRps)} rps system-wide. ${reason}`,
          recommendation:
            "Place an active-active redundant sibling node behind a Load Balancer or API Gateway so traffic automatically fails over when an instance goes offline.",
          impactEstimate: `Restores ~${Math.round(simReport.droppedRps)} rps availability during node failure`,
          affectedNodeIds: [failedNode.id],
        });
      }
    }
  }

  // 2. Saturated Nodes (utilization >= 0.85)
  if (simReport) {
    for (const node of doc.nodes) {
      const metric = simReport.nodeMetrics[node.id];
      if (!metric || metric.isFailed || metric.utilization < 0.85) continue;

      const currentReplicas = getReplicas(node);
      const addReplicas = metric.utilization >= 1.5 ? 2 : 1;
      const nextReplicas = currentReplicas + addReplicas;
      const projectedUtilPct = Math.round(
        ((metric.utilization * currentReplicas) / nextReplicas) * 100
      );
      const utilPct = Math.round(metric.utilization * 100);

      recommendations.push({
        id: `sat-${node.id}`,
        severity: metric.utilization >= 1 ? "critical" : "warning",
        category: "Bottleneck",
        title: `Scale Saturated ${node.name} (${utilPct}% Load)`,
        problem: `${node.name} is receiving ${Math.round(metric.incomingRps)} rps against ${Math.round(metric.capacityRps)} rps capacity${
          metric.droppedRps > 0
            ? `, dropping ~${Math.round(metric.droppedRps)} rps`
            : ""
        } and inflating latency to ${Math.round(metric.latencyMs)}ms.`,
        recommendation: `Scale ${node.name} from ${currentReplicas} to ${nextReplicas} replicas to add horizontal throughput headroom.`,
        impactEstimate: `Drops utilization from ${utilPct}% to ~${projectedUtilPct}% & cuts tail latency`,
        affectedNodeIds: [node.id],
        autoFix: {
          label: `Scale to ${nextReplicas} replicas (+${addReplicas})`,
          apply: (currentDoc) =>
            setNodeReplicas(currentDoc, node.id, nextReplicas),
        },
      });
    }
  }

  // 3. Uncached Database Under Read Load (> 300 rps)
  if (simReport) {
    const cacheFixPairs = new Set<string>();
    for (const edge of doc.edges) {
      const src = nodesById.get(edge.source);
      const db = nodesById.get(edge.target);
      if (!src || !db) continue;
      if (!isComputeServiceNode(src) || !isPrimaryReadDatabase(db)) continue;

      const srcOutEdges = outgoingByNode.get(src.id) ?? [];
      const hasSiblingCache = srcOutEdges.some((e) => {
        const target = nodesById.get(e.target);
        return Boolean(target && isCacheNode(target));
      });
      if (hasSiblingCache) continue;

      const dbIncoming = simReport.nodeMetrics[db.id]?.incomingRps ?? 0;
      const srcIncoming = simReport.nodeMetrics[src.id]?.incomingRps ?? 0;
      const effectiveRps = Math.max(dbIncoming, srcIncoming);
      if (effectiveRps <= 300) continue;

      const pairKey = `${src.id}::${db.id}`;
      if (cacheFixPairs.has(pairKey)) continue;
      cacheFixPairs.add(pairKey);

      const savedLatency = Math.max(
        5,
        Math.round((simReport.nodeMetrics[db.id]?.latencyMs ?? 18) * 0.65)
      );

      recommendations.push({
        id: `cache-${src.id}-${db.id}`,
        severity: dbIncoming >= 500 ? "critical" : "warning",
        category: "Caching",
        title: `Add Cache-Aside Layer in Front of ${db.name}`,
        problem: `${src.name} sends ~${Math.round(dbIncoming)} rps directly to ${db.name} without a cache-aside layer, forcing full database reads on every request.`,
        recommendation: `Insert a Redis cache node connected from ${src.name} so ~75% of hot reads are served in ~1.5ms without hitting ${db.name}.`,
        impactEstimate: `Cuts DB load by ~75% & reduces latency ~${savedLatency}ms`,
        affectedNodeIds: [src.id, db.id],
        autoFix: {
          label: "Insert Redis Cache",
          apply: (currentDoc) => {
            const liveSrc = currentDoc.nodes.find((n) => n.id === src.id);
            const liveDb = currentDoc.nodes.find((n) => n.id === db.id);
            if (!liveSrc || !liveDb) return currentDoc;

            const alreadyCached = currentDoc.edges.some((e) => {
              if (e.source !== liveSrc.id) return false;
              const t = currentDoc.nodes.find((n) => n.id === e.target);
              return Boolean(t && isCacheNode(t));
            });
            if (alreadyCached) return currentDoc;

            const cachePosition = {
              x: Math.round((liveSrc.position.x + liveDb.position.x) / 2),
              y: Math.max(
                40,
                Math.min(liveSrc.position.y, liveDb.position.y) - 130
              ),
            };

            const addedNode = addNodeToDocument(currentDoc, {
              type: "cache",
              category: "Data",
              name: "Redis Cache",
              technology: "Redis",
              description:
                "Cache-aside layer offloading frequent read queries from database.",
              position: cachePosition,
              properties: {
                template_id: "redis",
                capacity_rps: 8500,
                replicas: 1,
                base_latency_ms: 1.5,
                hit_ratio_pct: 75,
              },
            });

            const addedEdge = addEdgeToDocument(addedNode.document, {
              source: liveSrc.id,
              target: addedNode.createdNode.id,
              type: "cache",
              label: "Cache",
            });

            return addedEdge ? addedEdge.document : addedNode.document;
          },
        },
      });
    }
  }

  // 4. Synchronous Heavy Downstream Calls (workers / notification services)
  for (const edge of doc.edges) {
    if (edge.type.toLowerCase() === "async-event") continue;
    const src = nodesById.get(edge.source);
    const target = nodesById.get(edge.target);
    if (!src || !target || !isAsyncHeavyTarget(target)) continue;

    const targetLatencyMs =
      simReport?.nodeMetrics[target.id]?.latencyMs &&
      simReport.nodeMetrics[target.id].latencyMs > 0
        ? simReport.nodeMetrics[target.id].latencyMs
        : Number(target.properties?.base_latency_ms) || 20;

    recommendations.push({
      id: `async-${edge.id}`,
      severity: "warning",
      category: "Async Decoupling",
      title: `Decouple Sync Call from ${src.name} to ${target.name}`,
      problem: `Connection "${edge.label || edge.type}" invokes ${target.name} synchronously (${edge.type}), coupling user-facing latency to background processing.`,
      recommendation: `Switch this edge type to "async-event" (or insert a queue) so ${src.name} responds immediately without waiting for ${target.name}.`,
      impactEstimate: `Removes ~${Math.round(targetLatencyMs)}ms from sync critical path`,
      affectedNodeIds: [src.id, target.id],
      autoFix: {
        label: 'Convert to "async-event"',
        apply: (currentDoc) =>
          updateEdgeInDocument(currentDoc, edge.id, {
            type: "async-event",
            label: edge.label.trim() ? edge.label : "Async Event",
          }),
      },
    });
  }

  // 5. Single Point of Failure (SPOF)
  for (const node of doc.nodes) {
    if (!isSpofCandidateNode(node)) continue;
    if (getReplicas(node) !== 1) continue;
    if (loadBalancedNodeIds.has(node.id)) continue;

    const metric = simReport?.nodeMetrics[node.id];
    if (metric?.isFailed) continue;
    if (simReport && (metric?.incomingRps ?? 0) <= 0) continue;

    recommendations.push({
      id: `spof-${node.id}`,
      severity: validationErrorNodeIds.has(node.id) ? "critical" : "warning",
      category: "High Availability",
      title: `Single Point of Failure: ${node.name}`,
      problem: `${node.name} runs with replicas = 1 and has no load-balanced sibling replica; an instance crash or deploy causes full service interruption.`,
      recommendation: `Set replicas = 2 on ${node.name} (or add a load-balanced peer) for zero-downtime failover.`,
      impactEstimate: "Doubles capacity & eliminates single-instance outage risk",
      affectedNodeIds: [node.id],
      autoFix: {
        label: "Set replicas = 2",
        apply: (currentDoc) => setNodeReplicas(currentDoc, node.id, 2),
      },
    });
  }

  // 6. Over-Provisioned / Idle Cost Savings (< 15% utilization with replicas > 1)
  if (simReport) {
    for (const node of doc.nodes) {
      if (!isCostOptimizableNode(node)) continue;
      const metric = simReport.nodeMetrics[node.id];
      if (!metric || metric.isFailed || metric.incomingRps <= 0) continue;
      if (metric.utilization >= 0.15) continue;

      const currentReplicas = getReplicas(node);
      if (currentReplicas <= 1) continue;

      const nextReplicas = currentReplicas - 1;
      const estimatedSavingsUsd = Math.max(
        10,
        Math.round(metric.monthlyCostUsd / currentReplicas)
      );
      const utilPct = Math.max(1, Math.round(metric.utilization * 100));

      recommendations.push({
        id: `cost-${node.id}`,
        severity: "optimization",
        category: "Cost & Sizing",
        title: `Over-Provisioned ${node.name} (${utilPct}% Utilization)`,
        problem: `${node.name} runs ${currentReplicas} replicas at only ${utilPct}% utilization (${Math.round(metric.incomingRps)} / ${Math.round(metric.capacityRps)} rps).`,
        recommendation: `Right-size ${node.name} down by 1 replica (${currentReplicas} → ${nextReplicas}) while keeping ample headroom.`,
        impactEstimate: `Saves ~$${estimatedSavingsUsd}/mo with zero latency impact`,
        affectedNodeIds: [node.id],
        autoFix: {
          label: `Downsize to ${nextReplicas} replica${nextReplicas === 1 ? "" : "s"}`,
          apply: (currentDoc) =>
            setNodeReplicas(currentDoc, node.id, nextReplicas),
        },
      });
    }
  }

  recommendations.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  return recommendations;
}
