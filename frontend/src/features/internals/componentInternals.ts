import type { ArchitectureNode } from "../../types/architecture";
import type { SimulatedNodeMetric } from "../simulation/simulationEngine";

export interface InternalExecutionStage {
  name: string;
  subsystem: string;
  latencySharePct: number;
  bottleneckThreshold: number;
  healthyDetail: string;
  stressedDetail: string;
}

export interface InternalTraceLine {
  timestampOffsetMs: number;
  stage: string;
  status: "ok" | "warn" | "error";
  message: string;
}

export interface ComponentInternalBlueprint {
  templateId: string;
  title: string;
  summary: string;
  stages: InternalExecutionStage[];
  generateTrace: (
    node: ArchitectureNode,
    metric: SimulatedNodeMetric | null
  ) => InternalTraceLine[];
  failureModes: string[];
  tuningTips: string[];
}

function getReplicas(node: ArchitectureNode): number {
  const parsed = Number(node.properties?.replicas);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.round(parsed) : 1;
}

function getHitRatioPct(node: ArchitectureNode, fallback = 75): number {
  const parsed = Number(node.properties?.hit_ratio_pct);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 99
    ? Math.round(parsed)
    : fallback;
}

function makeStandardTrace(
  stages: InternalExecutionStage[],
  labels: {
    healthy: string[];
    stressed: string[];
    offline: string;
    idle: string;
  }
): ComponentInternalBlueprint["generateTrace"] {
  return (node, metric) => {
    const latency = Math.max(1, metric?.latencyMs || Number(node.properties?.base_latency_ms) || 10);
    if (!metric || metric.incomingRps <= 0) {
      if (metric?.isFailed) {
        return [
          {
            timestampOffsetMs: 0,
            stage: stages[0]?.name ?? "Health Probe",
            status: "error",
            message: `${node.name} unreachable — ${labels.offline}`,
          },
        ];
      }
      return [
        {
          timestampOffsetMs: 0,
          stage: stages[0]?.name ?? "Listener",
          status: "ok",
          message: `${node.name} standby (${labels.idle})`,
        },
      ];
    }

    if (metric.isFailed) {
      return [
        {
          timestampOffsetMs: 0,
          stage: stages[0]?.name ?? "Ingress",
          status: "error",
          message: `Connection refused on ${node.name}: ${labels.offline} (${Math.round(metric.incomingRps)} rps dropped)`,
        },
      ];
    }

    let elapsed = 0;
    return stages.map((stage, idx) => {
      const offset = Number(elapsed.toFixed(1));
      elapsed += (latency * stage.latencySharePct) / 100;
      const isHot = metric.utilization >= stage.bottleneckThreshold;
      const msg = isHot
        ? labels.stressed[idx] ?? stage.stressedDetail
        : labels.healthy[idx] ?? stage.healthyDetail;
      return {
        timestampOffsetMs: offset,
        stage: stage.name,
        status: isHot ? (metric.utilization >= 1 ? "error" : "warn") : "ok",
        message: msg,
      };
    });
  };
}

export const COMPONENT_INTERNALS: Record<string, ComponentInternalBlueprint> = {
  "backend-service": {
    templateId: "backend-service",
    title: "Stateless API Service Worker Runtime",
    summary:
      "Accepts HTTP/gRPC connections over an async event loop, validates payloads, executes domain logic, and borrows pooled downstream connections.",
    stages: [
      {
        name: "TLS & Socket Accept",
        subsystem: "ASGI / Netty Loop",
        latencySharePct: 12,
        bottleneckThreshold: 0.85,
        healthyDetail: "Keep-alive connection reused cleanly from epoll socket queue.",
        stressedDetail: "Socket backlog filling; ephemeral port churn and TLS handshake stalls.",
      },
      {
        name: "Auth & Schema Validation",
        subsystem: "Middleware Pipeline",
        latencySharePct: 18,
        bottleneckThreshold: 0.85,
        healthyDetail: "JWT signature & Pydantic/JSON schema validation sub-2ms.",
        stressedDetail: "CPU saturation slowing serialization and JSON body parsing.",
      },
      {
        name: "Business Logic Execution",
        subsystem: "Worker Thread / Coroutine Pool",
        latencySharePct: 45,
        bottleneckThreshold: 0.8,
        healthyDetail: "Coroutines yield non-blocking across downstream I/O calls.",
        stressedDetail: "Worker pool exhausted; requests queuing inside in-process event loop.",
      },
      {
        name: "Downstream Pool & Response",
        subsystem: "HTTP / DB Connection Pool",
        latencySharePct: 25,
        bottleneckThreshold: 0.82,
        healthyDetail: "Pooled downstream handle acquired immediately; response streamed.",
        stressedDetail: "Pool waiter queue saturated; request timeouts and 503 drops rising.",
      },
    ],
    generateTrace: (node, metric) => {
      const replicas = getReplicas(node);
      return makeStandardTrace(COMPONENT_INTERNALS["backend-service"].stages, {
        healthy: [
          `Accepted HTTP/1.1 keep-alive frame across ${replicas} replica(s)`,
          "Validated bearer claims and request DTO schema",
          `Dispatched domain handler (${Math.round(metric?.incomingRps ?? 0)} rps total)`,
          "Flushed 200 OK payload and released pooled connections",
        ],
        stressed: [
          `Accept queue elevated across ${replicas} replica(s)`,
          "Middleware CPU wait >4ms under concurrent parsing load",
          `Coroutine scheduler backed up (${Math.round((metric?.utilization ?? 1) * 100)}% util)`,
          `Connection pool wait spike — dropping ~${Math.round(metric?.droppedRps ?? 0)} rps`,
        ],
        offline: "pod readiness probe failing; upstream 502 Bad Gateway",
        idle: "0 active requests; idle worker coroutines parked",
      })(node, metric);
    },
    failureModes: [
      "Thread/worker pool exhaustion caused by synchronous blocking I/O or slow downstream databases.",
      "Unbounded retry storms cascading when timeout thresholds exceed upstream SLA budgets.",
      "Memory pressure / GC pauses from large unpaginated payload serialization.",
    ],
    tuningTips: [
      "Scale horizontal replicas before utilization crosses 75% to absorb traffic bursts.",
      "Offload non-critical post-processing (emails, indexing) onto async queues.",
      "Enforce strict client timeouts and bounded connection pool sizes.",
    ],
  },

  "frontend-app": {
    templateId: "frontend-app",
    title: "Browser SPA & Edge Hydration Runtime",
    summary:
      "Delivers compiled JS/CSS bundles, hydrates client state, deduplicates API fetches, and streams telemetry beacons.",
    stages: [
      {
        name: "Edge Asset Fetch & Parse",
        subsystem: "Browser Network & V8",
        latencySharePct: 28,
        bottleneckThreshold: 0.85,
        healthyDetail: "Chunked ES modules loaded via HTTP/2 cache.",
        stressedDetail: "Main-thread JS parse contention delaying Time-to-Interactive.",
      },
      {
        name: "Client Routing & Hydration",
        subsystem: "React Fiber Tree",
        latencySharePct: 32,
        bottleneckThreshold: 0.82,
        healthyDetail: "Concurrent render commits within 16ms frame budget.",
        stressedDetail: "Excessive re-renders dropping frames under burst state updates.",
      },
      {
        name: "API Aggregation & Cache",
        subsystem: "Fetch / Query Cache",
        latencySharePct: 40,
        bottleneckThreshold: 0.8,
        healthyDetail: "Stale-while-revalidate deduplicates concurrent API calls.",
        stressedDetail: "Fan-out API calls hitting browser 6-connection host cap / SSR bottleneck.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Edge Asset Fetch & Parse", subsystem: "Browser Network & V8", latencySharePct: 28, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Client Routing & Hydration", subsystem: "React Fiber Tree", latencySharePct: 32, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "API Aggregation & Cache", subsystem: "Fetch / Query Cache", latencySharePct: 40, bottleneckThreshold: 0.8, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Loaded immutable hashed bundle chunks with Brotli compression",
          "Committed initial Fiber tree within single animation frame",
          "Dispatched batched API requests over HTTP/2 multiplexing",
        ],
        stressed: [
          "SSR / edge origin queueing incoming initial document requests",
          "Hydration backlog delaying First Input Delay",
          "Outbound API fan-out queueing behind upstream latency",
        ],
        offline: "CDN origin / SSR server returning 504 Gateway Timeout",
        idle: "bundle warmed at edge PoPs; awaiting user navigation",
      }
    ),
    failureModes: [
      "Render waterfalls caused by sequential nested data fetching.",
      "SSR origin saturation during marketing spikes when HTML caching is disabled.",
      "CORS or stale auth token loops causing client retry bursts.",
    ],
    tuningTips: [
      "Serve static JS/CSS via Edge CDN with immutable Cache-Control headers.",
      "Enable stale-while-revalidate caching and request coalescing for shared API calls.",
      "Code-split heavy routes to keep initial bundle parse latency low.",
    ],
  },

  worker: {
    templateId: "worker",
    title: "Asynchronous Job Consumer & Retry Engine",
    summary:
      "Pulls serialized tasks in batches from brokers, executes CPU/IO-heavy jobs idempotently, and ACKs or dead-letters failures.",
    stages: [
      {
        name: "Broker Prefetch & Dequeue",
        subsystem: "Consumer Channel",
        latencySharePct: 15,
        bottleneckThreshold: 0.85,
        healthyDetail: "Prefetch buffer maintains steady unacked slot occupancy.",
        stressedDetail: "Prefetch starved or overwhelmed by queue backlog spike.",
      },
      {
        name: "Idempotency & Payload Decode",
        subsystem: "Dedup Guard",
        latencySharePct: 15,
        bottleneckThreshold: 0.85,
        healthyDetail: "Verified idempotency key and deserialized job envelope.",
        stressedDetail: "Duplicate redelivery checks adding lock contention.",
      },
      {
        name: "Job Execution",
        subsystem: "Prefork / Thread Pool",
        latencySharePct: 55,
        bottleneckThreshold: 0.78,
        healthyDetail: "Worker slots process background task cleanly within visibility timeout.",
        stressedDetail: "All worker slots occupied; job latency climbing past broker ACK window.",
      },
      {
        name: "ACK / Dead-Letter Commit",
        subsystem: "Broker Commit",
        latencySharePct: 15,
        bottleneckThreshold: 0.85,
        healthyDetail: "Job ACKed cleanly back to broker offset log.",
        stressedDetail: "Visibility timeout expired before ACK — triggering redeliveries.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Broker Prefetch & Dequeue", subsystem: "Consumer Channel", latencySharePct: 15, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Idempotency & Payload Decode", subsystem: "Dedup Guard", latencySharePct: 15, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Job Execution", subsystem: "Prefork / Thread Pool", latencySharePct: 55, bottleneckThreshold: 0.78, healthyDetail: "", stressedDetail: "" },
        { name: "ACK / Dead-Letter Commit", subsystem: "Broker Commit", latencySharePct: 15, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Pulled task batch from prefetch queue",
          "Confirmed idempotency key unseen; hydrated job context",
          "Executed background job inside worker process pool",
          "Committed ACK offset to broker",
        ],
        stressed: [
          "Consumer lag climbing as queue arrival exceeds drain rate",
          "High redelivery checks from near-timeout jobs",
          "Worker pool 100% busy — jobs waiting in local prefetch buffer",
          "Late ACKs risking duplicate execution / DLQ spillover",
        ],
        offline: "worker processes terminated (SIGTERM); unacked jobs returning to queue",
        idle: "consumer polling broker; 0 pending jobs",
      }
    ),
    failureModes: [
      "Poison-pill messages exhausting max retries and stalling consumer concurrency.",
      "Non-idempotent handlers causing double charges or duplicate emails on redelivery.",
      "Consumer drain rate falling behind producer burst rate, causing unbounded queue lag.",
    ],
    tuningTips: [
      "Configure dead-letter queues (DLQ) with exponential backoff + jitter.",
      "Autoscale worker replicas on queue depth / consumer lag.",
      "Always guard side effects with an idempotency key.",
    ],
  },

  "serverless-function": {
    templateId: "serverless-function",
    title: "Ephemeral MicroVM Event Function (FaaS)",
    summary:
      "Routes trigger events into isolated Firecracker MicroVMs, reuses warm sandboxes or cold-starts runtime, and exits after response.",
    stages: [
      {
        name: "Invoke Router & Sandbox Lease",
        subsystem: "Control Plane Placement",
        latencySharePct: 18,
        bottleneckThreshold: 0.85,
        healthyDetail: "Matched event to warm idle MicroVM container.",
        stressedDetail: "Burst concurrency triggering simultaneous cold starts.",
      },
      {
        name: "Runtime Init / Cold Boot",
        subsystem: "MicroVM / Language Runtime",
        latencySharePct: 22,
        bottleneckThreshold: 0.8,
        healthyDetail: "Warm runtime reused with cached SDK clients (0ms init).",
        stressedDetail: "Cold init penalty + VPC ENI attachment inflating tail p99.",
      },
      {
        name: "Handler Execution",
        subsystem: "Single-Concurrency Sandbox",
        latencySharePct: 50,
        bottleneckThreshold: 0.82,
        healthyDetail: "Stateless handler finished well inside timeout window.",
        stressedDetail: "Throttled at account concurrency limit; 429 TooManyRequests.",
      },
      {
        name: "Freeze & Telemetry Flush",
        subsystem: "Extension Runtime",
        latencySharePct: 10,
        bottleneckThreshold: 0.9,
        healthyDetail: "Metrics/logs flushed asynchronously and sandbox frozen.",
        stressedDetail: "Extension flush delayed execution freeze.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Invoke Router & Sandbox Lease", subsystem: "Control Plane Placement", latencySharePct: 18, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Runtime Init / Cold Boot", subsystem: "MicroVM / Language Runtime", latencySharePct: 22, bottleneckThreshold: 0.8, healthyDetail: "", stressedDetail: "" },
        { name: "Handler Execution", subsystem: "Single-Concurrency Sandbox", latencySharePct: 50, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "Freeze & Telemetry Flush", subsystem: "Extension Runtime", latencySharePct: 10, bottleneckThreshold: 0.9, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Assigned invocation to warm MicroVM slot",
          "Reused global SDK & DB proxy clients",
          "Executed handler cleanly within memory & timeout budget",
          "Flushed telemetry extension and froze VM state",
        ],
        stressed: [
          "Burst concurrency exhausted warm pool; scaling new MicroVMs",
          "Cold start initialization inflating invocation latency",
          "Concurrency ceiling approached — invoke throttling active",
          "Extension buffer congested under burst logs",
        ],
        offline: "function disabled / concurrency quota set to 0 (429 Throttled)",
        idle: "scaled to zero active MicroVMs ($0 idle compute)",
      }
    ),
    failureModes: [
      "Cold start spikes during sudden traffic ramps or infrequent invocations.",
      "Connection exhaustion on relational DBs because each MicroVM opens its own socket.",
      "Timeout cascades when synchronous downstream calls hang.",
    ],
    tuningTips: [
      "Place RDS Proxy / PgBouncer in front of relational databases for serverless clients.",
      "Keep deployment bundles lean or use provisioned concurrency for latency-sensitive paths.",
      "Tune memory allocation (which also scales vCPU proportionally) for optimal cost/speed.",
    ],
  },

  "relational-database": {
    templateId: "relational-database",
    title: "ACID RDBMS Storage & Query Engine",
    summary:
      "Parses SQL, plans B-Tree index scans, reads/writes shared buffer pool pages, and commits Write-Ahead Log (WAL) fsyncs.",
    stages: [
      {
        name: "Connection Slot & Auth",
        subsystem: "Postmaster / Conn Pool",
        latencySharePct: 12,
        bottleneckThreshold: 0.8,
        healthyDetail: "Backend connection slot acquired within pool limit.",
        stressedDetail: "Max_connections pressure causing context-switching overhead.",
      },
      {
        name: "SQL Parse & Cost Planner",
        subsystem: "Query Optimizer",
        latencySharePct: 15,
        bottleneckThreshold: 0.85,
        healthyDetail: "Prepared plan hit; B-Tree index scan selected.",
        stressedDetail: "Planner CPU contention & lock waits slowing query startup.",
      },
      {
        name: "Buffer Pool & Lock Manager",
        subsystem: "Shared Buffers / MVCC",
        latencySharePct: 48,
        bottleneckThreshold: 0.78,
        healthyDetail: "Hot working-set pages served directly from RAM buffer cache.",
        stressedDetail: "Buffer cache evictions + disk IOPS wait and MVCC row lock contention.",
      },
      {
        name: "WAL Commit & Replication",
        subsystem: "Write-Ahead Log (fsync)",
        latencySharePct: 25,
        bottleneckThreshold: 0.82,
        healthyDetail: "Group commit flushed WAL records sequentially to NVMe.",
        stressedDetail: "WAL fsync queue saturated; replication lag widening.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Connection Slot & Auth", subsystem: "Postmaster / Conn Pool", latencySharePct: 12, bottleneckThreshold: 0.8, healthyDetail: "", stressedDetail: "" },
        { name: "SQL Parse & Cost Planner", subsystem: "Query Optimizer", latencySharePct: 15, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Buffer Pool & Lock Manager", subsystem: "Shared Buffers / MVCC", latencySharePct: 48, bottleneckThreshold: 0.78, healthyDetail: "", stressedDetail: "" },
        { name: "WAL Commit & Replication", subsystem: "Write-Ahead Log (fsync)", latencySharePct: 25, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Reused pooled backend connection slot",
          "Selected Index-Only Scan via prepared statement plan",
          "99% shared_buffers hit ratio; zero lock blocking",
          "WAL group commit fsync completed in <2ms",
        ],
        stressed: [
          "Connection pool near max_connections ceiling",
          "Query queueing behind busy CPU cores",
          "IOPS saturation & row-level MVCC lock waits elevating latency",
          "WAL write flush bottlenecking concurrent transactions",
        ],
        offline: "primary database instance down — failover or read-only stall",
        idle: "shared_buffers warm; background autovacuum idle",
      }
    ),
    failureModes: [
      "Connection pool exhaustion under microservice scale-out without PgBouncer.",
      "Full table scans or missing composite indexes saturating CPU and disk IOPS.",
      "Long-running transactions holding locks and blocking vacuum / write throughput.",
    ],
    tuningTips: [
      "Introduce a Redis cache-aside layer for hot read queries.",
      "Offload analytical / reporting SELECTs to a dedicated Read Replica.",
      "Use PgBouncer transaction pooling to decouple app connections from DB backends.",
    ],
  },

  "nosql-database": {
    templateId: "nosql-database",
    title: "Distributed Document / Key-Value Engine",
    summary:
      "Hashes partition keys across shards, appends mutations to memory tables/oplogs, and serves indexed document reads.",
    stages: [
      {
        name: "Router & Shard Lookup",
        subsystem: "Shard Key Hash Ring",
        latencySharePct: 15,
        bottleneckThreshold: 0.85,
        healthyDetail: "Targeted single-shard route via hashed partition key.",
        stressedDetail: "Hot partition key skew concentrating traffic on one shard.",
      },
      {
        name: "WiredTiger / MemTable Cache",
        subsystem: "In-Memory Storage Engine",
        latencySharePct: 45,
        bottleneckThreshold: 0.8,
        healthyDetail: "Document working set satisfied from memory cache.",
        stressedDetail: "Working set exceeds shard RAM; heavy page fault thrashing.",
      },
      {
        name: "Journal & Replica Set Quorum",
        subsystem: "Write Concern / Replication",
        latencySharePct: 40,
        bottleneckThreshold: 0.82,
        healthyDetail: "Majority write-concern acknowledged across replica members.",
        stressedDetail: "Oplog apply lag slowing quorum acknowledgement.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Router & Shard Lookup", subsystem: "Shard Key Hash Ring", latencySharePct: 15, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "WiredTiger / MemTable Cache", subsystem: "In-Memory Storage Engine", latencySharePct: 45, bottleneckThreshold: 0.8, healthyDetail: "", stressedDetail: "" },
        { name: "Journal & Replica Set Quorum", subsystem: "Write Concern / Replication", latencySharePct: 40, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Routed directly to owning shard via compound partition key",
          "Served BSON/document lookup from WiredTiger cache",
          "Committed journal entry with majority replica acknowledgement",
        ],
        stressed: [
          "Scatter-gather query hitting multiple shards concurrently",
          "Storage cache eviction stalls on large document scans",
          "Replication quorum wait queuing incoming writes",
        ],
        offline: "no primary elected in replica set — writes rejected",
        idle: "replica shards synchronized; 0 active ops/sec",
      }
    ),
    failureModes: [
      "Hot shard key (e.g. monotonic timestamp or single mega-tenant) causing uneven load.",
      "Scatter-gather queries missing shard key filters.",
      "Unbounded array growth within documents triggering page splits.",
    ],
    tuningTips: [
      "Choose high-cardinality shard keys matching dominant query access patterns.",
      "Keep hot index working sets inside shard memory limits.",
      "Add TTL indexes for ephemeral logs, sessions, or event collections.",
    ],
  },

  cache: {
    templateId: "cache",
    title: "In-Memory Cache-Aside Engine",
    summary:
      "Services sub-millisecond O(1) hash-table lookups in RAM, manages LRU/LFU eviction, and absorbs read spikes ahead of origin DBs.",
    stages: [
      {
        name: "Key Hash & Slot Dispatch",
        subsystem: "CRC16 / Hash Table",
        latencySharePct: 20,
        bottleneckThreshold: 0.88,
        healthyDetail: "Key hashed cleanly to owning memory slab.",
        stressedDetail: "Big-key serialization saturating single event-loop thread.",
      },
      {
        name: "RAM Lookup & Hit/Miss Eval",
        subsystem: "In-Memory Store",
        latencySharePct: 55,
        bottleneckThreshold: 0.85,
        healthyDetail: "Cache hit returned from RAM without disk I/O.",
        stressedDetail: "Miss storm or eviction thrashing forcing origin fallback.",
      },
      {
        name: "LRU Eviction & Network Flush",
        subsystem: "Eviction & Socket Buffer",
        latencySharePct: 25,
        bottleneckThreshold: 0.85,
        healthyDetail: "Compact response serialized and pipelined back.",
        stressedDetail: "Output buffer pressure & active key eviction slowing replies.",
      },
    ],
    generateTrace: (node, metric) => {
      const hitPct = getHitRatioPct(node, 75);
      return makeStandardTrace(COMPONENT_INTERNALS.cache.stages, {
        healthy: [
          "Hashed key in O(1) dictionary lookup",
          `Cache hit (${hitPct}% hit rate) — bypassed origin database`,
          "Flushed serialized value in ~1.5ms",
        ],
        stressed: [
          "Key hotspotting or large payload (>100KB) blocking loop",
          `High ops/sec (${Math.round(metric?.incomingRps ?? 0)} ops/s) causing eviction pressure`,
          "Output socket buffers backing up; tail latency rising",
        ],
        offline: "cache cluster offline — 100% miss fallback hammering database",
        idle: `cache warm (${hitPct}% configured hit target); 0 ops/s`,
      })(node, metric);
    },
    failureModes: [
      "Cache stampede (thundering herd) when a popular key's TTL expires simultaneously.",
      "Cold cache failure forcing 100% read load onto downstream SQL databases.",
      "Big-key reads/deletes stalling single-threaded cache I/O loops.",
    ],
    tuningTips: [
      "Add jitter to TTL expirations and coalesce concurrent cache-miss rebuilds.",
      "Keep cached values compact (<50KB) and enable compression if storing JSON blobs.",
      "Provision primary + replica shards to avoid total cold-start loss on failover.",
    ],
  },

  redis: {
    templateId: "redis",
    title: "Redis Single-Threaded Memory & Cluster Engine",
    summary:
      "Multiplexes thousands of clients via epoll/kqueue into a lock-free single-threaded command processor across 16,384 hash slots.",
    stages: [
      {
        name: "I/O Thread & RESP Parse",
        subsystem: "Multiplexed Epoll + RESP3",
        latencySharePct: 20,
        bottleneckThreshold: 0.88,
        healthyDetail: "RESP command parsed asynchronously with pipelined reads.",
        stressedDetail: "Excessive client connection count inflating I/O read overhead.",
      },
      {
        name: "Hash Slot & Dict Execution",
        subsystem: "16384-Slot Main Thread",
        latencySharePct: 55,
        bottleneckThreshold: 0.85,
        healthyDetail: "O(1) GET/HGET/ZADD executed atomically on RAM dict.",
        stressedDetail: "Command queue serialized behind O(N) command or big-key.",
      },
      {
        name: "AOF / Replica Stream",
        subsystem: "Replication Backlog",
        latencySharePct: 25,
        bottleneckThreshold: 0.85,
        healthyDetail: "Delta bytes streamed asynchronously to cluster replicas.",
        stressedDetail: "Fork/BGSAVE copy-on-write overhead spiking latency.",
      },
    ],
    generateTrace: (node, metric) => {
      const hitPct = getHitRatioPct(node, 80);
      return makeStandardTrace(COMPONENT_INTERNALS.redis.stages, {
        healthy: [
          "Parsed RESP frame on multiplexed epoll socket",
          `Executed O(1) key lookup in RAM (~${hitPct}% hit rate)`,
          "Pipelined reply and appended async replica stream",
        ],
        stressed: [
          "Network I/O thread saturation from unpipelined bursts",
          "Main thread blocked by large payload / hot slot skew",
          "Memory pressure triggering allkeys-lru evictions",
        ],
        offline: "Redis cluster slot state FAIL — failover promotion pending",
        idle: `16,384 hash slots healthy (${hitPct}% hit target); 0 ops/s`,
      })(node, metric);
    },
    failureModes: [
      "Using blocking O(N) commands like KEYS *, HGETALL on huge hashes, or SMEMBERS.",
      "Memory maxmemory eviction thrashing or fork OOM during RDB snapshots.",
      "Cluster slot imbalance from single hot key without read replicas.",
    ],
    tuningTips: [
      "Always prefer SCAN over KEYS and UNLINK over DEL for large values.",
      "Shard across multiple Redis nodes and enable read replicas for read-heavy keys.",
      "Set maxmemory-policy=allkeys-lru for pure caches and volatile-lru for mixed stores.",
    ],
  },

  "object-storage": {
    templateId: "object-storage",
    title: "Distributed Durable Blob & Metadata Store",
    summary:
      "Authenticates signed HTTP PUT/GET requests, resolves partition metadata indices, and erasure-codes immutable object chunks across AZs.",
    stages: [
      {
        name: "SigV4 Auth & Prefix Route",
        subsystem: "Front-End API Router",
        latencySharePct: 18,
        bottleneckThreshold: 0.85,
        healthyDetail: "Validated presigned URL / IAM signature and prefix partition.",
        stressedDetail: "Prefix hotspotting throttling high-QPS key paths (503 SlowDown).",
      },
      {
        name: "Metadata Index Resolution",
        subsystem: "Distributed Partition Map",
        latencySharePct: 27,
        bottleneckThreshold: 0.85,
        healthyDetail: "Resolved object manifest and erasure stripe locations.",
        stressedDetail: "High LIST/HEAD metadata contention increasing first-byte delay.",
      },
      {
        name: "Erasure-Coded Chunk Stream",
        subsystem: "Multi-AZ Storage Nodes",
        latencySharePct: 55,
        bottleneckThreshold: 0.85,
        healthyDetail: "Streamed multi-AZ chunks with CRC checksum verification.",
        stressedDetail: "Concurrent large-blob transfers saturating ingress/egress bandwidth.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "SigV4 Auth & Prefix Route", subsystem: "Front-End API Router", latencySharePct: 18, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Metadata Index Resolution", subsystem: "Distributed Partition Map", latencySharePct: 27, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Erasure-Coded Chunk Stream", subsystem: "Multi-AZ Storage Nodes", latencySharePct: 55, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Verified presigned request signature and bucket policy",
          "Looked up versioned object key in partition index",
          "Streamed erasure-coded chunks across availability zones",
        ],
        stressed: [
          "Prefix partition limit reached — HTTP 503 SlowDown throttling",
          "Metadata index lookups queueing under burst uploads",
          "High egress bandwidth inflating time-to-last-byte",
        ],
        offline: "object endpoint unreachable — uploads/downloads failing",
        idle: "bucket storage durability nominal (11 nines); 0 req/s",
      }
    ),
    failureModes: [
      "HTTP 503 SlowDown throttling under thousands of requests per second on one key prefix.",
      "Bandwidth bottlenecks and high egress cost when serving hot assets directly without CDN.",
      "Multipart upload leaks leaving orphaned uncompleted parts.",
    ],
    tuningTips: [
      "Put a CDN in front of object storage for public read assets.",
      "Use presigned URLs so clients upload/download directly without proxying through API servers.",
      "Configure lifecycle rules to expire incomplete multipart uploads and archive cold blobs.",
    ],
  },

  cassandra: {
    templateId: "cassandra",
    title: "Masterless Ring & LSM-Tree Write Engine",
    summary:
      "Routes writes/reads via consistent hashing, appends immediately to CommitLog + MemTable, and merges SSTables asynchronously via compaction.",
    stages: [
      {
        name: "Coordinator & Token Ring",
        subsystem: "Consistent Hash Ring",
        latencySharePct: 15,
        bottleneckThreshold: 0.85,
        healthyDetail: "Token-aware driver bypassed coordinator hop to owning node.",
        stressedDetail: "Coordinator heap & speculative retry pressure rising.",
      },
      {
        name: "CommitLog & MemTable Append",
        subsystem: "LSM-Tree Write Path",
        latencySharePct: 35,
        bottleneckThreshold: 0.85,
        healthyDetail: "Sequential CommitLog append + in-memory MemTable write (<1ms).",
        stressedDetail: "MemTable flush stalls waiting on disk compaction bandwidth.",
      },
      {
        name: "Bloom Filter & SSTable Read",
        subsystem: "Compaction & Read Repair",
        latencySharePct: 50,
        bottleneckThreshold: 0.8,
        healthyDetail: "Row cache & Bloom filter narrowed read to single SSTable.",
        stressedDetail: "Tombstone scans & pending compactions degrading read p99.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Coordinator & Token Ring", subsystem: "Consistent Hash Ring", latencySharePct: 15, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "CommitLog & MemTable Append", subsystem: "LSM-Tree Write Path", latencySharePct: 35, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Bloom Filter & SSTable Read", subsystem: "Compaction & Read Repair", latencySharePct: 50, bottleneckThreshold: 0.8, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Token-aware coordinator routed to replica set (RF=3)",
          "Appended sequential CommitLog & updated MemTable",
          "Achieved LOCAL_QUORUM without tombstone scan penalty",
        ],
        stressed: [
          "Coordinator hint handoff backlog growing across nodes",
          "Compaction I/O starving read/write threads",
          "Large partitions or tombstones causing GC pauses & read timeouts",
        ],
        offline: "insufficient healthy replicas to satisfy LOCAL_QUORUM",
        idle: "gossip ring UP/NORMAL; background compaction clean",
      }
    ),
    failureModes: [
      "Tombstone accumulation from frequent deletes/overwrites causing read timeouts.",
      "Unbounded wide partitions (>100MB) triggering JVM stop-the-world GC pauses.",
      "Insufficient nodes alive for strict QUORUM consistency.",
    ],
    tuningTips: [
      "Bound partition sizes with time-bucketing (e.g. device_id + day).",
      "Use TimeWindowCompactionStrategy (TWCS) for append-only time-series workloads.",
      "Use LOCAL_QUORUM with token-aware drivers to avoid cross-AZ coordinator hops.",
    ],
  },

  "read-replica": {
    templateId: "read-replica",
    title: "Asynchronous Read-Only Follower Engine",
    summary:
      "Applies streamed WAL segments from the primary database continuously while serving high-concurrency read SELECT queries.",
    stages: [
      {
        name: "Read Pool Dispatch",
        subsystem: "Read Router / Pool",
        latencySharePct: 15,
        bottleneckThreshold: 0.85,
        healthyDetail: "Read-only connection cleanly dispatched to replica pool.",
        stressedDetail: "Read connection queue backing up across follower nodes.",
      },
      {
        name: "WAL Replay & MVCC Snapshot",
        subsystem: "Streaming Replication",
        latencySharePct: 25,
        bottleneckThreshold: 0.8,
        healthyDetail: "WAL stream replayed with <15ms replication lag.",
        stressedDetail: "Long analytical queries causing replication conflict stalls.",
      },
      {
        name: "Index Scan & Buffer Hit",
        subsystem: "Follower Buffer Cache",
        latencySharePct: 60,
        bottleneckThreshold: 0.8,
        healthyDetail: "SELECT satisfied out of replica RAM page cache.",
        stressedDetail: "Disk read IOPS saturated on heavy joins / unindexed scans.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Read Pool Dispatch", subsystem: "Read Router / Pool", latencySharePct: 15, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "WAL Replay & MVCC Snapshot", subsystem: "Streaming Replication", latencySharePct: 25, bottleneckThreshold: 0.8, healthyDetail: "", stressedDetail: "" },
        { name: "Index Scan & Buffer Hit", subsystem: "Follower Buffer Cache", latencySharePct: 60, bottleneckThreshold: 0.8, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Assigned read query to healthy replica connection",
          "Snapshot synced within 8ms of primary WAL LSN",
          "Completed indexed SELECT directly from RAM cache",
        ],
        stressed: [
          "Replica connection pool saturated by read surge",
          "WAL replay lag rising under heavy primary write volume",
          "Slow query scan thrashing buffer cache across replicas",
        ],
        offline: "replica replication stream severed — falling back to primary",
        idle: "streaming WAL heartbeats from primary; 0 active SELECTs",
      }
    ),
    failureModes: [
      "Read-after-write inconsistency if freshly written rows are queried before WAL lag catches up.",
      "Replication conflicts canceling long-running analytical queries on the replica.",
      "All read traffic falling back to primary if replicas go offline simultaneously.",
    ],
    tuningTips: [
      "Route session/post-write reads to primary briefly, and bulk reads to replicas.",
      "Scale read-replica count horizontally when read QPS exceeds 75% capacity.",
      "Pair with Redis cache-aside to shield replicas from repetitive key lookups.",
    ],
  },

  "search-engine": {
    templateId: "search-engine",
    title: "Distributed Inverted Index & Lucene Shard Engine",
    summary:
      "Tokenizes documents into immutable Lucene segments and executes scatter-gather BM25 ranking & faceted aggregations across shards.",
    stages: [
      {
        name: "Query Parse & Scatter",
        subsystem: "Coordinating Node",
        latencySharePct: 18,
        bottleneckThreshold: 0.85,
        healthyDetail: "Parsed DSL query and fanned out across primary/replica shards.",
        stressedDetail: "Coordinating node merge queue stressed by deep pagination.",
      },
      {
        name: "Inverted Index & FST Lookup",
        subsystem: "Lucene Segment Readers",
        latencySharePct: 52,
        bottleneckThreshold: 0.78,
        healthyDetail: "Hit OS page cache & filter bitsets for fast term intersections.",
        stressedDetail: "Search thread pool rejecting queries (429 es_rejected_execution).",
      },
      {
        name: "Scoring & Aggregation Merge",
        subsystem: "BM25 + DocValues Gather",
        latencySharePct: 30,
        bottleneckThreshold: 0.82,
        healthyDetail: "Merged top-K scored IDs and fetched stored fields.",
        stressedDetail: "Heavy wildcard/regex/facet aggregations spiking JVM heap.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Query Parse & Scatter", subsystem: "Coordinating Node", latencySharePct: 18, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Inverted Index & FST Lookup", subsystem: "Lucene Segment Readers", latencySharePct: 52, bottleneckThreshold: 0.78, healthyDetail: "", stressedDetail: "" },
        { name: "Scoring & Aggregation Merge", subsystem: "BM25 + DocValues Gather", latencySharePct: 30, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Scattered DSL query to nearest shard replicas",
          "Evaluated term filter bitset in OS filesystem cache",
          "Merged top-20 BM25 documents and facet buckets",
        ],
        stressed: [
          "Coordinating merge buffers waiting on slow shard replies",
          "Search thread pool queue near limit — 429 rejections imminent",
          "High JVM GC pause during multi-field aggregation",
        ],
        offline: "cluster health RED — primary shards unassigned",
        idle: "cluster health GREEN; refresh_interval index merge idle",
      }
    ),
    failureModes: [
      "Write/refresh storms creating thousands of tiny Lucene segments and OOMing heap.",
      "Deep pagination (from=10000) causing quadratic coordinator memory growth.",
      "Unbounded wildcard queries triggering search thread-pool rejections.",
    ],
    tuningTips: [
      "Keep ~50% of node RAM free for OS page cache (Lucene segments live in OS cache).",
      "Index asynchronously via Kafka/queue bulk batches rather than per-request writes.",
      "Use search_after cursors instead of deep from/size offsets.",
    ],
  },

  "message-queue": {
    templateId: "message-queue",
    title: "Durable FIFO Broker & Delivery Ledger",
    summary:
      "Persists incoming producer messages to durable queues, manages consumer prefetch credits, and tracks ACKs/NACKs and Dead-Letter routing.",
    stages: [
      {
        name: "Channel Enqueue & Routing",
        subsystem: "Exchange / Router",
        latencySharePct: 25,
        bottleneckThreshold: 0.85,
        healthyDetail: "Matched routing key and enqueued message into memory index.",
        stressedDetail: "Publisher confirms slowing due to disk paging watermark.",
      },
      {
        name: "Durable Buffer & Queue Store",
        subsystem: "Message Ledger",
        latencySharePct: 45,
        bottleneckThreshold: 0.8,
        healthyDetail: "Buffer draining faster than arrival; minimal queued backlog.",
        stressedDetail: "Queue depth growing rapidly; consumer drain cap exceeded.",
      },
      {
        name: "Consumer Dispatch & ACK Track",
        subsystem: "Delivery / DLQ Tracker",
        latencySharePct: 30,
        bottleneckThreshold: 0.85,
        healthyDetail: "Delivered to healthy consumer prefetch slot and cleared on ACK.",
        stressedDetail: "Unacked count pinned at prefetch ceiling; redeliveries climbing.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Channel Enqueue & Routing", subsystem: "Exchange / Router", latencySharePct: 25, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Durable Buffer & Queue Store", subsystem: "Message Ledger", latencySharePct: 45, bottleneckThreshold: 0.8, healthyDetail: "", stressedDetail: "" },
        { name: "Consumer Dispatch & ACK Track", subsystem: "Delivery / DLQ Tracker", latencySharePct: 30, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Validated publisher frame and routed to target queue",
          "Buffered payload cleanly (arrival <= consumer drain rate)",
          "Dispatched message and cleared tracking state on ACK",
        ],
        stressed: [
          "Publisher flow-control active near memory high-watermark",
          "Queue depth accumulating faster than worker drain rate",
          "Retry cycles pushing unacknowledged messages toward DLQ",
        ],
        offline: "broker quorum lost — producers unable to enqueue jobs",
        idle: "queue depth = 0; consumers subscribed and waiting",
      }
    ),
    failureModes: [
      "Unbounded queue growth causing disk exhaustion and broker publisher blocks.",
      "Head-of-line blocking when slow consumers fail to ACK.",
      "Lost messages if durability/publisher confirms are turned off.",
    ],
    tuningTips: [
      "Always pair queues with Dead-Letter Exchanges (DLX) and max-delivery limits.",
      "Scale consumer workers so drain_rate_rps exceeds sustained arrival rate.",
      "Use quorum/mirrored queues across AZs for critical workflows.",
    ],
  },

  "event-streaming": {
    templateId: "event-streaming",
    title: "Partitioned Append-Only Event Stream",
    summary:
      "Ingests ordered event batches into topic partitions, replicates follower ISR logs, and lets independent consumer groups read by offset.",
    stages: [
      {
        name: "Producer Batch & Partitioner",
        subsystem: "Partition Hash / LZ4",
        latencySharePct: 20,
        bottleneckThreshold: 0.85,
        healthyDetail: "Compressed record batch routed uniformly across partitions.",
        stressedDetail: "Key skew overloading a single partition leader.",
      },
      {
        name: "Sequential Segment Append",
        subsystem: "PageCache Log Writer",
        latencySharePct: 45,
        bottleneckThreshold: 0.85,
        healthyDetail: "Zero-copy sequential append written directly to OS PageCache.",
        stressedDetail: "Disk flush pressure & ISR shrink stalling acks=all writes.",
      },
      {
        name: "Consumer Group Offset Fanout",
        subsystem: "Zero-Copy sendfile()",
        latencySharePct: 35,
        bottleneckThreshold: 0.82,
        healthyDetail: "Consumers tailing head offset with near-zero lag.",
        stressedDetail: "Consumer group lag widening; old reads missing OS PageCache.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Producer Batch & Partitioner", subsystem: "Partition Hash / LZ4", latencySharePct: 20, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Sequential Segment Append", subsystem: "PageCache Log Writer", latencySharePct: 45, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Consumer Group Offset Fanout", subsystem: "Zero-Copy sendfile()", latencySharePct: 35, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Batched compressed events across balanced partition keys",
          "Appended log segment to PageCache with healthy ISR quorum",
          "Streamed records via sendfile() to consumer groups",
        ],
        stressed: [
          "Hot partition key creating uneven broker CPU load",
          "Broker replication / acks=all trailing during burst",
          "Consumer lag building up behind head offset",
        ],
        offline: "under-replicated / offline partitions — producer writes blocked",
        idle: "topic partitions in-sync (ISR=3); consumer offset caught up",
      }
    ),
    failureModes: [
      "Consumer group rebalance storms halting consumption for tens of seconds.",
      "Under-partitioned topics capping maximum parallel consumer count.",
      "Consumers falling so far behind that reads miss RAM PageCache and thrash disks.",
    ],
    tuningTips: [
      "Size topic partition count >= peak desired consumer concurrency.",
      "Batch producer records (linger.ms + compression) for higher throughput.",
      "Monitor consumer offset lag per partition rather than just broker CPU.",
    ],
  },

  kafka: {
    templateId: "kafka",
    title: "Apache Kafka Partition Leader & ISR Log",
    summary:
      "Coordinates partitioned commit logs via KRaft/controller metadata, enforces In-Sync Replica (ISR) durability, and fans out events to consumer groups.",
    stages: [
      {
        name: "Batch Decode & Partition Route",
        subsystem: "Socket / Network Thread",
        latencySharePct: 18,
        bottleneckThreshold: 0.85,
        healthyDetail: "RecordBatch decoded and routed to partition leader.",
        stressedDetail: "Network processor threads saturated on small unbatched sends.",
      },
      {
        name: "Leader Log Append & ISR Sync",
        subsystem: "I/O Thread & Follower Fetch",
        latencySharePct: 50,
        bottleneckThreshold: 0.82,
        healthyDetail: "Appended to active log segment; min.insync.replicas satisfied.",
        stressedDetail: "ISR follower lag rising; purgatory queue holding produce acks.",
      },
      {
        name: "Zero-Copy Consumer Fetch",
        subsystem: "Group Coordinator",
        latencySharePct: 32,
        bottleneckThreshold: 0.82,
        healthyDetail: "sendfile() served warm PageCache bytes directly to NIC.",
        stressedDetail: "Consumer lag growing; disk reads competing with log appends.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Batch Decode & Partition Route", subsystem: "Socket / Network Thread", latencySharePct: 18, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Leader Log Append & ISR Sync", subsystem: "I/O Thread & Follower Fetch", latencySharePct: 50, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "Zero-Copy Consumer Fetch", subsystem: "Group Coordinator", latencySharePct: 32, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Routed lz4 batch to partition leader",
          "Committed segment offset across min.insync.replicas",
          "Streamed messages to consumer group at head offset",
        ],
        stressed: [
          "Producer batch queue stalled waiting on network threads",
          "Produce purgatory delaying acks=all confirmations",
          "Consumer lag exceeding PageCache window",
        ],
        offline: "offline partitions (leader=-1) — topic unavailable",
        idle: "KRaft quorum healthy; 0 under-replicated partitions",
      }
    ),
    failureModes: [
      "acks=all + min.insync.replicas=2 rejecting writes when 2 brokers fail.",
      "Unbalanced partition leadership piling network egress onto a single broker.",
      "Long poll intervals triggering continuous consumer group rebalances.",
    ],
    tuningTips: [
      "Enable lz4/zstd batch compression and tune batch.size / linger.ms.",
      "Ensure min.insync.replicas < replication.factor (typically 2 of 3).",
      "Keep consumer processing fast or decouple heavy work to async worker pools.",
    ],
  },

  "notification-service": {
    templateId: "notification-service",
    title: "Multi-Channel Alert & Delivery Dispatcher",
    summary:
      "Renders templates, enforces user preferences/dedup, and dispatches email/SMS/push notifications with provider rate-limit smoothing.",
    stages: [
      {
        name: "Preference & Dedup Gate",
        subsystem: "Policy & Rate Guard",
        latencySharePct: 20,
        bottleneckThreshold: 0.85,
        healthyDetail: "Verified opt-in status and deduplication window.",
        stressedDetail: "Policy lookup slowing under mass broadcast trigger.",
      },
      {
        name: "Template Render & Localize",
        subsystem: "MJML / I18n Engine",
        latencySharePct: 22,
        bottleneckThreshold: 0.85,
        healthyDetail: "Compiled personalized payload from cached templates.",
        stressedDetail: "Template render CPU contention during fan-out burst.",
      },
      {
        name: "Provider Gateway Dispatch",
        subsystem: "SES / FCM / Twilio Pool",
        latencySharePct: 58,
        bottleneckThreshold: 0.78,
        healthyDetail: "Delivered within external provider rate quota.",
        stressedDetail: "Provider 429 rate limits triggering backoff retries and backlog.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Preference & Dedup Gate", subsystem: "Policy & Rate Guard", latencySharePct: 20, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Template Render & Localize", subsystem: "MJML / I18n Engine", latencySharePct: 22, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Provider Gateway Dispatch", subsystem: "SES / FCM / Twilio Pool", latencySharePct: 58, bottleneckThreshold: 0.78, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Passed opt-in & idempotency check",
          "Rendered localized email/push template",
          "Accepted (202) by downstream SES/FCM delivery provider",
        ],
        stressed: [
          "High fan-out burst saturating dedup store",
          "Template workers queuing under notification storm",
          "External provider 429 throttling — exponential retry active",
        ],
        offline: "notification dispatcher offline — outbound alerts queued or dropped",
        idle: "delivery channels ready; 0 dispatches/sec",
      }
    ),
    failureModes: [
      "Calling notifications synchronously in checkout/API paths blocks users on external providers.",
      "Provider API rate limits causing delivery backlog during marketing or alert storms.",
      "Missing idempotency sending duplicate SMS/emails on retries.",
    ],
    tuningTips: [
      "Always trigger Notification Service over async-event / queue edges.",
      "Separate transactional priority (OTP/receipts) from bulk marketing queues.",
      "Maintain secondary provider fallback (e.g., SES + Postmark) for high reliability.",
    ],
  },

  "api-gateway": {
    templateId: "api-gateway",
    title: "L7 Edge API Gateway & Policy Enforcer",
    summary:
      "Terminates TLS, authenticates tokens, applies per-route quotas/transformations, and routes requests across backend services.",
    stages: [
      {
        name: "TLS Termination & Route Match",
        subsystem: "Envoy / Kong L7 Router",
        latencySharePct: 22,
        bottleneckThreshold: 0.85,
        healthyDetail: "Session ticket TLS resumed; radix-tree route matched.",
        stressedDetail: "High TLS handshake rate & regex route table lookup delay.",
      },
      {
        name: "JWT Verify & Quota Check",
        subsystem: "Auth & Rate Plugin",
        latencySharePct: 33,
        bottleneckThreshold: 0.82,
        healthyDetail: "Validated JWKS signature locally and checked token bucket.",
        stressedDetail: "Auth subrequests / quota sync adding latency overhead.",
      },
      {
        name: "Upstream Proxy & Retry",
        subsystem: "Upstream Connection Pool",
        latencySharePct: 45,
        bottleneckThreshold: 0.82,
        healthyDetail: "Forwarded cleanly across healthy backend targets.",
        stressedDetail: "Upstream timeouts causing connection saturation and 504s.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "TLS Termination & Route Match", subsystem: "Envoy / Kong L7 Router", latencySharePct: 22, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "JWT Verify & Quota Check", subsystem: "Auth & Rate Plugin", latencySharePct: 33, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "Upstream Proxy & Retry", subsystem: "Upstream Connection Pool", latencySharePct: 45, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Terminated TLS 1.3 and matched versioned API route",
          "Verified JWT signature via cached JWKS keys",
          "Proxied request to healthy upstream target",
        ],
        stressed: [
          "Worker processes saturated with TLS / header parsing",
          "Rate-limit / auth plugin adding queueing delay",
          "Upstream pool exhausted; returning 502/504 responses",
        ],
        offline: "gateway ingress down — total external API outage",
        idle: "listening on :443; upstream health checks PASSING",
      }
    ),
    failureModes: [
      "Single gateway instance creating an immediate ingress SPOF.",
      "Retries enabled on non-idempotent POST routes multiplying failure storms.",
      "Large request/response buffering exhausting gateway memory.",
    ],
    tuningTips: [
      "Run >= 2 gateway nodes across AZs behind DNS/NLB.",
      "Cache JWKS public keys locally to avoid calling Identity Provider on every request.",
      "Configure tight upstream connect & read timeouts per route.",
    ],
  },

  "load-balancer": {
    templateId: "load-balancer",
    title: "L4/L7 Traffic Distributor & Health Prober",
    summary:
      "Tracks active backend health checks, terminates/passes TCP/HTTP streams, and spreads connections via Least-Connections / Round-Robin.",
    stages: [
      {
        name: "Accept & Health Ring Select",
        subsystem: "epoll / Least-Conn Picker",
        latencySharePct: 30,
        bottleneckThreshold: 0.88,
        healthyDetail: "Selected least-loaded healthy backend from active ring.",
        stressedDetail: "High connection churn approaching socket/ephemeral limits.",
      },
      {
        name: "Keep-Alive Stream Splice",
        subsystem: "Zero-Copy Proxy Engine",
        latencySharePct: 50,
        bottleneckThreshold: 0.85,
        healthyDetail: "Forwarded packets over persistent backend keep-alive pool.",
        stressedDetail: "Backend pool saturation causing upstream queue backlog.",
      },
      {
        name: "Passive Outlier Ejection",
        subsystem: "Active/Passive Health Probe",
        latencySharePct: 20,
        bottleneckThreshold: 0.85,
        healthyDetail: "All targets passing consecutive health probes.",
        stressedDetail: "Failed targets ejected; remaining replicas absorbing surge.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Accept & Health Ring Select", subsystem: "epoll / Least-Conn Picker", latencySharePct: 30, bottleneckThreshold: 0.88, healthyDetail: "", stressedDetail: "" },
        { name: "Keep-Alive Stream Splice", subsystem: "Zero-Copy Proxy Engine", latencySharePct: 50, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Passive Outlier Ejection", subsystem: "Active/Passive Health Probe", latencySharePct: 20, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Picked healthy backend via least-outstanding-requests",
          "Multiplexed stream over persistent upstream socket",
          "Health checks green across all upstream targets",
        ],
        stressed: [
          "Accept queue filling under massive TCP/TLS spike",
          "Proxy buffers rising while waiting for slow backends",
          "Unhealthy backends ejected; active pool carrying overflow",
        ],
        offline: "load balancer offline — traffic cannot reach backend pool",
        idle: "health probing backends every 5s; 0 active streams",
      }
    ),
    failureModes: [
      "Sending traffic to dead/hung instances when health check intervals are too slow.",
      "Sticky sessions pinning traffic disproportionately onto one overloaded replica.",
      "Single LB node without HA pair causing full downtime.",
    ],
    tuningTips: [
      "Use least-connections or EWMA load balancing instead of naive round-robin for variable request times.",
      "Enable HTTP keep-alive to backends to avoid TCP/TLS handshake churn.",
      "Deploy active/active HA instances across multiple availability zones.",
    ],
  },

  cdn: {
    templateId: "cdn",
    title: "Global Anycast Edge PoP Cache",
    summary:
      "Routes users via Anycast BGP to nearest PoP, terminates TLS near users, serves cached assets, and coalesces origin misses.",
    stages: [
      {
        name: "Anycast TLS Edge Handshake",
        subsystem: "Edge PoP Termination",
        latencySharePct: 25,
        bottleneckThreshold: 0.88,
        healthyDetail: "TLS 1.3 0-RTT terminated at nearest regional Edge PoP.",
        stressedDetail: "Edge DDoS / cache-bust flood straining PoP CPU.",
      },
      {
        name: "NVMe Edge Cache Lookup",
        subsystem: "Tiered Edge Cache",
        latencySharePct: 45,
        bottleneckThreshold: 0.85,
        healthyDetail: "Edge HIT returned directly without touching origin.",
        stressedDetail: "High cache miss rate propagating traffic spikes to origin.",
      },
      {
        name: "Request Collapse & Origin Shield",
        subsystem: "Origin Shield Coalescer",
        latencySharePct: 30,
        bottleneckThreshold: 0.82,
        healthyDetail: "Misses collapsed at Origin Shield to protect origin servers.",
        stressedDetail: "Uncacheable dynamic paths saturating origin shield connections.",
      },
    ],
    generateTrace: (node, metric) => {
      const hitPct = getHitRatioPct(node, 85);
      return makeStandardTrace(COMPONENT_INTERNALS.cdn.stages, {
        healthy: [
          "Terminated TLS at local Anycast PoP (<4ms RTT)",
          `Edge HIT served (${hitPct}% offload ratio)`,
          "Misses coalesced safely through Origin Shield",
        ],
        stressed: [
          "Edge connection spike / cache-busting query string burst",
          "Cache miss flood passing through to origin tier",
          "Origin Shield connections saturated waiting on slow origin",
        ],
        offline: "CDN distribution disabled / DNS edge outage",
        idle: `PoP cache primed (${hitPct}% hit target); 0 req/s`,
      })(node, metric);
    },
    failureModes: [
      "Cache-busting query parameters bypassing edge cache and flooding origin.",
      "Accidental caching of Set-Cookie or personalized headers leaking user data.",
      "Global cache invalidation storms overloading origin simultaneously.",
    ],
    tuningTips: [
      "Enable Origin Shield (mid-tier cache) to collapse concurrent cache misses.",
      "Normalize query strings and strip irrelevant tracking parameters from cache keys.",
      "Set long immutable max-age for hashed static assets and stale-while-revalidate for API reads.",
    ],
  },

  "rate-limiter": {
    templateId: "rate-limiter",
    title: "Distributed Token-Bucket Quota Gatekeeper",
    summary:
      "Evaluates client identity keys against atomic token-bucket/sliding-window counters and sheds excess load with 429 Retry-After.",
    stages: [
      {
        name: "Key Extract (IP / API Key)",
        subsystem: "Classifier Rule Engine",
        latencySharePct: 25,
        bottleneckThreshold: 0.85,
        healthyDetail: "Extracted tenant/IP bucket key cleanly from header.",
        stressedDetail: "Rule evaluation CPU contention under volumetric spike.",
      },
      {
        name: "Atomic Counter Lua Check",
        subsystem: "Local + Redis Counter",
        latencySharePct: 50,
        bottleneckThreshold: 0.82,
        healthyDetail: "Atomic token decrement completed in ~1ms.",
        stressedDetail: "Distributed counter contention causing tail check latency.",
      },
      {
        name: "Allow / 429 Shed Decision",
        subsystem: "Admission Controller",
        latencySharePct: 25,
        bottleneckThreshold: 0.85,
        healthyDetail: "Allowed within quota; X-RateLimit headers attached.",
        stressedDetail: "Excess traffic shed cleanly with HTTP 429 + Retry-After.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Key Extract (IP / API Key)", subsystem: "Classifier Rule Engine", latencySharePct: 25, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Atomic Counter Lua Check", subsystem: "Local + Redis Counter", latencySharePct: 50, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "Allow / 429 Shed Decision", subsystem: "Admission Controller", latencySharePct: 25, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Resolved per-tenant rate bucket key",
          "Executed atomic sliding-window counter check",
          "Admitted request with remaining quota headers",
        ],
        stressed: [
          "High cardinality of spoofing IPs straining classifier table",
          "Centralized quota counter sync under heavy contention",
          "Actively shedding abusive burst traffic (HTTP 429)",
        ],
        offline: "rate-limiter store unreachable (fail-open vs fail-closed risk)",
        idle: "token buckets topped up to burst ceiling; 0 req/s",
      }
    ),
    failureModes: [
      "Failing closed when backing Redis store glitches causes a self-inflicted total outage.",
      "Single global quota without per-tenant fairness lets noisy neighbors starve other users.",
      "Missing Retry-After jitter triggers synchronized client retry spikes.",
    ],
    tuningTips: [
      "Default to fail-open with local in-memory fallback if distributed counter store blips.",
      "Use sliding-window log/counter or leaky bucket to smooth boundary spikes.",
      "Combine global capacity limits with per-tenant / per-IP quotas.",
    ],
  },

  "circuit-breaker": {
    templateId: "circuit-breaker",
    title: "Resilience State Machine (Closed / Open / Half-Open)",
    summary:
      "Monitors rolling downstream error rates and latency budgets, tripping OPEN to fail fast and protect upstream threads from cascading stalls.",
    stages: [
      {
        name: "State Gate Evaluation",
        subsystem: "Ring-Buffer State Machine",
        latencySharePct: 20,
        bottleneckThreshold: 0.85,
        healthyDetail: "Breaker CLOSED; zero-allocation ring buffer recording nominal.",
        stressedDetail: "Failure threshold crossed — breaker tripping OPEN to fail fast.",
      },
      {
        name: "Protected Call & Timeout Guard",
        subsystem: "Bulkhead / Semaphore",
        latencySharePct: 55,
        bottleneckThreshold: 0.82,
        healthyDetail: "Downstream call completed well inside timeout & bulkhead limit.",
        stressedDetail: "Bulkhead concurrent permits full; slow calls timing out.",
      },
      {
        name: "Fallback & Half-Open Probe",
        subsystem: "Recovery Prober",
        latencySharePct: 25,
        bottleneckThreshold: 0.85,
        healthyDetail: "Outcome recorded in sliding window metrics.",
        stressedDetail: "Serving degraded fallback / cached response while probing recovery.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "State Gate Evaluation", subsystem: "Ring-Buffer State Machine", latencySharePct: 20, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Protected Call & Timeout Guard", subsystem: "Bulkhead / Semaphore", latencySharePct: 55, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "Fallback & Half-Open Probe", subsystem: "Recovery Prober", latencySharePct: 25, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Circuit CLOSED — downstream health 100%",
          "Acquired bulkhead permit and executed bounded call",
          "Updated sliding window stats cleanly",
        ],
        stressed: [
          "Error/slow-call ratio elevated — approaching OPEN trip threshold",
          "Bulkhead concurrency permits saturated; shedding excess waiters",
          "Fast-failing degraded calls to preserve upstream worker threads",
        ],
        offline: "breaker OPEN / proxy offline — fast-failing upstream calls",
        idle: "circuit CLOSED; sliding failure counter at 0%",
      }
    ),
    failureModes: [
      "Too-sensitive trip thresholds flapping prematurely on brief transient blips.",
      "Breaker placed above retries instead of wrapping individual retry attempts.",
      "Missing fallback behavior causing hard 500s instead of graceful degradation.",
    ],
    tuningTips: [
      "Combine circuit breakers with bulkheads so one slow dependency cannot exhaust shared thread pools.",
      "Ensure HALF-OPEN state limits probe concurrency to 1–3 requests before re-closing.",
      "Base trips on both HTTP/5xx failures and slow-call duration thresholds.",
    ],
  },

  "service-mesh": {
    templateId: "service-mesh",
    title: "Sidecar Envoy Proxy & mTLS Control Plane",
    summary:
      "Intercepts pod east-west traffic via iptables/eBPF, enforces mutual TLS SPIFFE identities, performs adaptive retries, and exports L7 metrics.",
    stages: [
      {
        name: "iptables / eBPF Intercept",
        subsystem: "Sidecar Data Plane",
        latencySharePct: 22,
        bottleneckThreshold: 0.85,
        healthyDetail: "Loopback socket redirected cleanly into Envoy worker.",
        stressedDetail: "Sidecar CPU throttling delaying socket handoff.",
      },
      {
        name: "mTLS Handshake & RBAC Policy",
        subsystem: "SPIFFE / xDS Certs",
        latencySharePct: 33,
        bottleneckThreshold: 0.82,
        healthyDetail: "Session resumed; SPIFFE SAN peer identity authorized.",
        stressedDetail: "Certificate churn / RBAC check overhead elevating p99.",
      },
      {
        name: "L7 Load Balance & Retry",
        subsystem: "Envoy Cluster Manager",
        latencySharePct: 45,
        bottleneckThreshold: 0.82,
        healthyDetail: "Routed via locality-weighted load balancing with OTel span.",
        stressedDetail: "Retry budget exhausted; circuit breaker limits kicking in.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "iptables / eBPF Intercept", subsystem: "Sidecar Data Plane", latencySharePct: 22, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "mTLS Handshake & RBAC Policy", subsystem: "SPIFFE / xDS Certs", latencySharePct: 33, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "L7 Load Balance & Retry", subsystem: "Envoy Cluster Manager", latencySharePct: 45, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Intercepted east-west call cleanly via sidecar data plane",
          "Verified mTLS SPIFFE identity & PeerAuthentication RBAC",
          "Routed to local-zone endpoint and emitted OTLP trace span",
        ],
        stressed: [
          "Sidecar proxy threads CPU-throttled under high fan-out",
          "mTLS connection churn adding tail handshake latency",
          "Upstream outlier ejection + retry budget near saturation",
        ],
        offline: "mesh sidecar / control plane failure — east-west mTLS traffic blocked",
        idle: "xDS config synced; mTLS SVID certificates valid",
      }
    ),
    failureModes: [
      "Unbounded per-hop retries multiplying downstream traffic exponentially (retry storms).",
      "Sidecar proxy CPU/RAM limits starving workloads during traffic bursts.",
      "Misconfigured strict mTLS policies breaking unmeshed health probes.",
    ],
    tuningTips: [
      "Enforce mesh-wide retry budgets (e.g. max 20% retry overhead) instead of fixed retries.",
      "Enable locality-weighted routing to keep traffic inside the same availability zone.",
      "Right-size sidecar CPU requests or use ambient/eBPF dataplane mode.",
    ],
  },

  "auth-service": {
    templateId: "auth-service",
    title: "OAuth 2.0 / OIDC Token & Session Engine",
    summary:
      "Authenticates user credentials/grants, performs Argon2/bcrypt verification, mints signed short-lived JWTs, and manages refresh token rotation.",
    stages: [
      {
        name: "Grant & Credential Verify",
        subsystem: "Auth Handler + Hasher",
        latencySharePct: 45,
        bottleneckThreshold: 0.78,
        healthyDetail: "Verified PKCE / password hash within dedicated CPU pool.",
        stressedDetail: "Password hashing CPU saturation slowing login throughput.",
      },
      {
        name: "Claims Assembly & RBAC",
        subsystem: "Scope & Policy Mapper",
        latencySharePct: 25,
        bottleneckThreshold: 0.85,
        healthyDetail: "Resolved roles/tenants cleanly from session cache.",
        stressedDetail: "Role lookup latency spiking during mass token refresh.",
      },
      {
        name: "Asymmetric JWT Sign & Audit",
        subsystem: "RS256/EdDSA Keyring",
        latencySharePct: 30,
        bottleneckThreshold: 0.85,
        healthyDetail: "Minted signed access + rotating refresh token.",
        stressedDetail: "Refresh token store lock contention under burst sign-ins.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Grant & Credential Verify", subsystem: "Auth Handler + Hasher", latencySharePct: 45, bottleneckThreshold: 0.78, healthyDetail: "", stressedDetail: "" },
        { name: "Claims Assembly & RBAC", subsystem: "Scope & Policy Mapper", latencySharePct: 25, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Asymmetric JWT Sign & Audit", subsystem: "RS256/EdDSA Keyring", latencySharePct: 30, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Validated OAuth2 PKCE / token introspection grant",
          "Loaded cached RBAC scopes & tenant claims",
          "Signed EdDSA JWT access token cleanly",
        ],
        stressed: [
          "Credential hashing / brute-force flood saturating auth CPU",
          "Downstream session DB slowing claims resolution",
          "Token issuance queue congested — login timeouts rising",
        ],
        offline: "auth service down — new logins and token refreshes blocked",
        idle: "JWKS rotation healthy; 0 auth grants/sec",
      }
    ),
    failureModes: [
      "Synchronous token introspection on every API request creating a central bottleneck.",
      "Credential stuffing floods exhausting CPU via expensive password-hashing calls.",
      "Missing refresh token reuse detection leaving compromised tokens active.",
    ],
    tuningTips: [
      "Verify stateless short-lived JWTs locally at the API Gateway using cached JWKS.",
      "Rate-limit /login and /token endpoints strictly by IP + account identifier.",
      "Run multi-replica auth nodes with shared Redis session revocation lists.",
    ],
  },

  "secrets-manager": {
    templateId: "secrets-manager",
    title: "KMS Envelope Encryption & Credential Vault",
    summary:
      "Authorizes workload IAM identity, unwraps envelope data keys via HSM/KMS, rotates DB/API secrets, and logs immutable audit events.",
    stages: [
      {
        name: "Workload IAM / mTLS Check",
        subsystem: "Policy Engine",
        latencySharePct: 25,
        bottleneckThreshold: 0.85,
        healthyDetail: "Verified service role identity and resource policy.",
        stressedDetail: "Policy evaluation queue growing during mass cold-starts.",
      },
      {
        name: "HSM Envelope Decrypt",
        subsystem: "KMS / AES-GCM Engine",
        latencySharePct: 50,
        bottleneckThreshold: 0.82,
        healthyDetail: "Unwrapped DEK via KMS and decrypted ciphertext in memory.",
        stressedDetail: "KMS API quota / decrypt rate nearing throttling limit.",
      },
      {
        name: "Audit Log & Secret Lease",
        subsystem: "Immutable Audit Stream",
        latencySharePct: 25,
        bottleneckThreshold: 0.88,
        healthyDetail: "Recorded CloudTrail/audit event and returned leased secret.",
        stressedDetail: "Audit sink backpressure delaying secret lease delivery.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Workload IAM / mTLS Check", subsystem: "Policy Engine", latencySharePct: 25, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "HSM Envelope Decrypt", subsystem: "KMS / AES-GCM Engine", latencySharePct: 50, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "Audit Log & Secret Lease", subsystem: "Immutable Audit Stream", latencySharePct: 25, bottleneckThreshold: 0.88, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Authorized workload IAM role for secret ARN",
          "Decrypted envelope payload via KMS master key",
          "Emitted audit log & issued leased credential (cached)",
        ],
        stressed: [
          "Mass pod restart storm requesting uncached secrets",
          "KMS decryption quota throttled — returning RateExceeded",
          "Audit log pipeline lagging under spike",
        ],
        offline: "secrets vault unreachable — fresh pods unable to fetch DB credentials",
        idle: "automatic credential rotation schedule active; 0 fetches/s",
      }
    ),
    failureModes: [
      "Fetching secrets on every user request instead of caching in memory with TTL refresh.",
      "Single-value password rotation without dual-credential overlap breaking active connections.",
      "Hitting KMS decrypt rate limits during simultaneous autoscaling / pod restarts.",
    ],
    tuningTips: [
      "Cache fetched secrets in process/sidecar memory and refresh asynchronously before TTL.",
      "Use alternating-user / two-slot credential rotation for zero-downtime DB password swaps.",
      "Never bake long-lived secrets into images or environment variable dumps.",
    ],
  },

  "waf-firewall": {
    templateId: "waf-firewall",
    title: "Edge L7 Packet Inspection & Rule Engine",
    summary:
      "Inspects headers, cookies, and URI/body payloads against OWASP Top-10 signatures, IP reputation feeds, and bot challenges before origin ingress.",
    stages: [
      {
        name: "IP Reputation & Geo Filter",
        subsystem: "Radix / Bloom IP Matcher",
        latencySharePct: 22,
        bottleneckThreshold: 0.88,
        healthyDetail: "O(1) edge CIDR check cleared client IP.",
        stressedDetail: "Volumetric L7 flood filling edge scrubbing counters.",
      },
      {
        name: "Header & Body Signature Scan",
        subsystem: "OWASP CRS / DFA Engine",
        latencySharePct: 53,
        bottleneckThreshold: 0.85,
        healthyDetail: "Payload scanned for SQLi/XSS/SSRF in ~1.5ms.",
        stressedDetail: "Large POST payload inspection increasing CPU regex cost.",
      },
      {
        name: "Allow / Block / Challenge",
        subsystem: "Action Dispatcher",
        latencySharePct: 25,
        bottleneckThreshold: 0.88,
        healthyDetail: "Forwarded clean request to internal gateway.",
        stressedDetail: "Dropping malicious flood (403 Forbidden) / issuing challenges.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "IP Reputation & Geo Filter", subsystem: "Radix / Bloom IP Matcher", latencySharePct: 22, bottleneckThreshold: 0.88, healthyDetail: "", stressedDetail: "" },
        { name: "Header & Body Signature Scan", subsystem: "OWASP CRS / DFA Engine", latencySharePct: 53, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Allow / Block / Challenge", subsystem: "Action Dispatcher", latencySharePct: 25, bottleneckThreshold: 0.88, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Passed edge IP reputation & geo allowlist",
          "Completed OWASP Core Rule Set inspection clean",
          "Allowed verified request onward to API Gateway",
        ],
        stressed: [
          "Botnet IP surge consuming edge scrubbing capacity",
          "Deep body inspection queues growing under large payloads",
          "High 403 block ratio — DDoS mitigation rules engaged",
        ],
        offline: "WAF edge control failure — traffic blocked at perimeter",
        idle: "OWASP signature bundle current; 0 inspections/s",
      }
    ),
    failureModes: [
      "Overly aggressive regex rules causing false-positive 403 blocks on legitimate JSON payloads.",
      "Latency spikes when scanning huge file upload bodies inline.",
      "Direct origin IP exposure allowing attackers to bypass the WAF completely.",
    ],
    tuningTips: [
      "Lock origin security groups so ONLY the WAF/CDN CIDR ranges can reach your gateway.",
      "Run new custom WAF rules in Count/Log mode before switching to Block mode.",
      "Bypass deep body scanning on verified binary upload endpoints (e.g. presigned S3).",
    ],
  },

  "auth-idp": {
    templateId: "auth-idp",
    title: "Centralized Enterprise SSO / OIDC / SAML Provider",
    summary:
      "Federates enterprise directories (SAML/OIDC/LDAP), evaluates MFA & conditional access policies, and serves token introspection & JWKS endpoints.",
    stages: [
      {
        name: "Federation & MFA Challenge",
        subsystem: "OIDC / SAML Broker",
        latencySharePct: 35,
        bottleneckThreshold: 0.82,
        healthyDetail: "Validated federated assertion and MFA device posture.",
        stressedDetail: "Upstream SAML / LDAP directory sync slowing auth.",
      },
      {
        name: "Policy & Group Claims Eval",
        subsystem: "RBAC / Conditional Access",
        latencySharePct: 35,
        bottleneckThreshold: 0.82,
        healthyDetail: "Evaluated tenant RBAC rules and role memberships.",
        stressedDetail: "Directory group graph queries causing latency spike.",
      },
      {
        name: "ID Token & JWKS Serve",
        subsystem: "Token Mint & Cache",
        latencySharePct: 30,
        bottleneckThreshold: 0.85,
        healthyDetail: "Returned signed ID/access tokens and JWKS cache hit.",
        stressedDetail: "Unthrottled introspection calls saturating IdP cluster.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Federation & MFA Challenge", subsystem: "OIDC / SAML Broker", latencySharePct: 35, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "Policy & Group Claims Eval", subsystem: "RBAC / Conditional Access", latencySharePct: 35, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "ID Token & JWKS Serve", subsystem: "Token Mint & Cache", latencySharePct: 30, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Verified OIDC authorization code & MFA step-up status",
          "Mapped enterprise group claims via cached directory snapshot",
          "Minted signed JWT & served cached JWKS endpoint",
        ],
        stressed: [
          "Morning login spike saturating federation handshake workers",
          "External LDAP/AD group resolution slowing token minting",
          "Introspection endpoints hitting IdP rate limits",
        ],
        offline: "Identity Provider unreachable — SSO logins failing globally",
        idle: "OIDC discovery metadata cached; 0 active logins/s",
      }
    ),
    failureModes: [
      "Calling IdP token introspection synchronously per API call rather than verifying JWTs locally.",
      "Single-region IdP outage locking out every downstream service simultaneously.",
      "Clock skew or key rotation without overlapping JWKS causing mass 401 errors.",
    ],
    tuningTips: [
      "Validate signed JWTs offline at your gateway using cached JWKS public keys.",
      "Publish overlapping old+new public keys in JWKS ahead of every key rotation.",
      "Keep access token lifetimes short (5–15m) paired with rotating refresh tokens.",
    ],
  },

  monitoring: {
    templateId: "monitoring",
    title: "Time-Series Metrics TSDB & Alert Evaluator",
    summary:
      "Scrapes/ingests Prometheus/OTLP metrics asynchronously, compresses Gorilla chunks into TSDB blocks, and evaluates SLO burn-rate alerts.",
    stages: [
      {
        name: "Remote-Write / Scrape Ingest",
        subsystem: "Metrics Receiver",
        latencySharePct: 30,
        bottleneckThreshold: 0.85,
        healthyDetail: "Ingested time-series samples out-of-band without blocking callers.",
        stressedDetail: "High label cardinality creating active series explosion.",
      },
      {
        name: "Head Block TSDB Compression",
        subsystem: "Gorilla / WAL Engine",
        latencySharePct: 45,
        bottleneckThreshold: 0.82,
        healthyDetail: "Delta-of-delta encoded samples in memory head block.",
        stressedDetail: "Head block RAM pressure triggering OOM / sample drops.",
      },
      {
        name: "PromQL & Alert Rule Eval",
        subsystem: "Rule Evaluator",
        latencySharePct: 25,
        bottleneckThreshold: 0.85,
        healthyDetail: "SLO recording & alert rules evaluated on schedule.",
        stressedDetail: "Expensive unindexed regex PromQL queries delaying alerts.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Remote-Write / Scrape Ingest", subsystem: "Metrics Receiver", latencySharePct: 30, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Head Block TSDB Compression", subsystem: "Gorilla / WAL Engine", latencySharePct: 45, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "PromQL & Alert Rule Eval", subsystem: "Rule Evaluator", latencySharePct: 25, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Accepted non-blocking sideband metrics batch",
          "Compressed time-series samples into TSDB head block",
          "Evaluated RED & SLO burn-rate alerting rules",
        ],
        stressed: [
          "Cardinality spike (e.g. user_id in labels) straining TSDB index",
          "TSDB head block memory near limit — dropping stale samples",
          "Slow dashboard PromQL scans exceeding evaluation interval",
        ],
        offline: "monitoring stack offline — blind to system metrics and alerts",
        idle: "TSDB blocks compacted; waiting on next scrape interval",
      }
    ),
    failureModes: [
      "Unbounded label cardinality (user_id, request_id, full URL) crashing TSDB memory.",
      "Synchronous metrics hooks blocking request threads when the collector slows down.",
      "Missing meta-monitoring causing silent alert pipeline failures.",
    ],
    tuningTips: [
      "Keep metric labels strictly low-cardinality (route template, status class, service).",
      "Always emit telemetry asynchronously out-of-band so it never adds user latency.",
      "Pre-compute heavy dashboards using TSDB recording rules.",
    ],
  },

  "log-aggregator": {
    templateId: "log-aggregator",
    title: "Structured Log Ingestion & Indexing Pipeline",
    summary:
      "Receives batched structured JSON logs, parses/redacts PII fields, and indexes inverted text chunks for instant operational search.",
    stages: [
      {
        name: "Shipper Batch & PII Scrub",
        subsystem: "Logstash / Vector Pipeline",
        latencySharePct: 30,
        bottleneckThreshold: 0.85,
        healthyDetail: "Parsed JSON batch and masked sensitive tokens/emails.",
        stressedDetail: "Regex grok parsing CPU saturated under debug log flood.",
      },
      {
        name: "Buffer & Shard Bulk Write",
        subsystem: "Bulk Indexing Queue",
        latencySharePct: 45,
        bottleneckThreshold: 0.82,
        healthyDetail: "Committed bulk index segments smoothly to warm shards.",
        stressedDetail: "Bulk queue full — dropping debug logs / backpressure active.",
      },
      {
        name: "Hot/Warm Tier Rotation",
        subsystem: "ILM Rollover Manager",
        latencySharePct: 25,
        bottleneckThreshold: 0.88,
        healthyDetail: "Indices rolled cleanly across hot NVMe & cold object tiers.",
        stressedDetail: "Disk watermark triggered read-only lock on active indices.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Shipper Batch & PII Scrub", subsystem: "Logstash / Vector Pipeline", latencySharePct: 30, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Buffer & Shard Bulk Write", subsystem: "Bulk Indexing Queue", latencySharePct: 45, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "Hot/Warm Tier Rotation", subsystem: "ILM Rollover Manager", latencySharePct: 25, bottleneckThreshold: 0.88, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Normalized structured JSON log batch & scrubbed PII",
          "Indexed bulk segment into hot log shards",
          "ILM rollover and retention policy healthy",
        ],
        stressed: [
          "Error loop / debug logging spike overwhelming parser threads",
          "Bulk indexing queue rejecting batches — log tail delay growing",
          "Hot shard disk approaching flood-stage watermark",
        ],
        offline: "log aggregator unreachable — shippers buffering locally until disk cap",
        idle: "indices rotated; 0 log events/sec",
      }
    ),
    failureModes: [
      "Verbose error loops during an outage saturating log storage and masking root-cause logs.",
      "Mapping explosions caused by dynamic keys inside unstructured log JSON.",
      "Blocking stdout/file logging crashing app containers when log buffer blocks.",
    ],
    tuningTips: [
      "Buffer logs via Kafka/message streams before indexing to absorb outage log storms.",
      "Emit strictly typed JSON schemas and disable dynamic field mapping explosions.",
      "Enforce Index Lifecycle Management (ILM) to tier old logs to object storage.",
    ],
  },

  tracing: {
    templateId: "tracing",
    title: "Distributed Span Collector & Trace Graph Assembler",
    summary:
      "Ingests W3C traceparent spans across microservice hops, applies tail-based sampling, and stitches causal request DAG waterfalls.",
    stages: [
      {
        name: "OTLP Span Ingest",
        subsystem: "gRPC / HTTP Span Receiver",
        latencySharePct: 25,
        bottleneckThreshold: 0.85,
        healthyDetail: "Batched OTLP spans ingested out-of-band without blocking.",
        stressedDetail: "Span bursts exceeding receiver memory limiter.",
      },
      {
        name: "Trace-ID Tail Sampling",
        subsystem: "Stateful Ring Buffer",
        latencySharePct: 45,
        bottleneckThreshold: 0.82,
        healthyDetail: "Kept 100% of error/slow traces and sampled nominal baselines.",
        stressedDetail: "Sampling buffer evicting incomplete traces prematurely.",
      },
      {
        name: "Waterfall DAG Storage",
        subsystem: "Span Index / Parquet Store",
        latencySharePct: 30,
        bottleneckThreshold: 0.85,
        healthyDetail: "Committed linked parent-child spans to trace store.",
        stressedDetail: "Trace storage write throughput falling behind ingestion.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "OTLP Span Ingest", subsystem: "gRPC / HTTP Span Receiver", latencySharePct: 25, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Trace-ID Tail Sampling", subsystem: "Stateful Ring Buffer", latencySharePct: 45, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "Waterfall DAG Storage", subsystem: "Span Index / Parquet Store", latencySharePct: 30, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Received async OTLP span batch with W3C traceparent",
          "Evaluated tail-sampling rule (retain errors & >p95)",
          "Persisted stitched cross-service span waterfall",
        ],
        stressed: [
          "Span volume burst hitting collector memory_limiter",
          "Tail-sampling buffer dropping orphaned child spans",
          "Backend span storage lagging behind trace arrival",
        ],
        offline: "tracing collector offline — spans dropped locally at SDKs",
        idle: "span pipelines idle; tail-sampling memory free",
      }
    ),
    failureModes: [
      "Broken W3C traceparent propagation across async queues creating fragmented traces.",
      "100% head-based sampling creating huge storage bills during high traffic.",
      "Collector OOM crashes from high-cardinality span attributes.",
    ],
    tuningTips: [
      "Inject traceparent headers into message queue/Kafka metadata so async spans stay linked.",
      "Use tail-based sampling to keep 100% of failed/slow traces and ~5% of healthy traffic.",
      "Always pair OTel SDKs with BatchSpanProcessor to export spans asynchronously.",
    ],
  },

  observability: {
    templateId: "observability",
    title: "Unified OTLP Telemetry Collector & Router",
    summary:
      "Ingests traces, metrics, and logs over one OTLP pipeline, enriches Kubernetes/host metadata, scrubs secrets, and fans out to storage backends.",
    stages: [
      {
        name: "OTLP gRPC Receiver",
        subsystem: "Multi-Signal Receiver",
        latencySharePct: 25,
        bottleneckThreshold: 0.85,
        healthyDetail: "Accepted traces, metrics, and logs in unified OTLP stream.",
        stressedDetail: "Memory limiter actively refusing signals to protect stability.",
      },
      {
        name: "Batch & Metadata Processor",
        subsystem: "Resource/Redaction Pipeline",
        latencySharePct: 40,
        bottleneckThreshold: 0.82,
        healthyDetail: "Attached pod/region tags and redacted secrets in batch.",
        stressedDetail: "Batch processor queue full; CPU throttled on regex transforms.",
      },
      {
        name: "Multi-Backend Exporters",
        subsystem: "Fan-Out Exporter Queues",
        latencySharePct: 35,
        bottleneckThreshold: 0.85,
        healthyDetail: "Routed spans→Jaeger, metrics→Prometheus, logs→ELK cleanly.",
        stressedDetail: "Slow downstream backend blocking exporter retry queue.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "OTLP gRPC Receiver", subsystem: "Multi-Signal Receiver", latencySharePct: 25, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Batch & Metadata Processor", subsystem: "Resource/Redaction Pipeline", latencySharePct: 40, bottleneckThreshold: 0.82, healthyDetail: "", stressedDetail: "" },
        { name: "Multi-Backend Exporters", subsystem: "Fan-Out Exporter Queues", latencySharePct: 35, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Received OTLP gRPC telemetry stream asynchronously",
          "Enriched resource attributes & scrubbed auth headers",
          "Exported cleanly to metrics, traces, and log sinks",
        ],
        stressed: [
          "Receiver memory_limiter triggered under telemetry flood",
          "Sending queue saturation causing tail batch drops",
          "Exporter backoff waiting on sluggish downstream sink",
        ],
        offline: "OTLP collector offline — application exporters dropping buffered telemetry",
        idle: "collector pipelines ready; 0 OTLP signals/sec",
      }
    ),
    failureModes: [
      "Missing memory_limiter processor causing OOM crash loops during outage log bursts.",
      "Head-of-line exporter stalls when one slow sink blocks shared pipeline queues.",
      "Leaking bearer tokens or PII in unredacted HTTP header attributes.",
    ],
    tuningTips: [
      "Always place memory_limiter first and batch processor last before exporters.",
      "Isolate exporter sending queues per signal (metrics vs logs vs traces).",
      "Deploy collector as a tiered DaemonSet/Gateway architecture for tail-sampling.",
    ],
  },

  "external-api": {
    templateId: "external-api",
    title: "Third-Party Partner HTTP / GraphQL Dependency",
    summary:
      "Represents an external SaaS/partner endpoint outside your VPC SLA with higher WAN latency, strict rate limits, and unpredictable tail spikes.",
    stages: [
      {
        name: "Public WAN & DNS/TLS",
        subsystem: "External Internet Transit",
        latencySharePct: 30,
        bottleneckThreshold: 0.85,
        healthyDetail: "Connection reused cleanly via outbound NAT & TLS pool.",
        stressedDetail: "WAN packet loss / DNS timeout inflating handshake time.",
      },
      {
        name: "Partner Quota & Processing",
        subsystem: "Third-Party Origin",
        latencySharePct: 50,
        bottleneckThreshold: 0.78,
        healthyDetail: "Partner API processed request within SLA.",
        stressedDetail: "Partner throttling (HTTP 429) or degraded p99 latency.",
      },
      {
        name: "Response Parse & Contract Check",
        subsystem: "Anti-Corruption Adapter",
        latencySharePct: 20,
        bottleneckThreshold: 0.85,
        healthyDetail: "Normalized external response into internal domain model.",
        stressedDetail: "Unexpected 5xx/malformed replies triggering retry policy.",
      },
    ],
    generateTrace: makeStandardTrace(
      [
        { name: "Public WAN & DNS/TLS", subsystem: "External Internet Transit", latencySharePct: 30, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
        { name: "Partner Quota & Processing", subsystem: "Third-Party Origin", latencySharePct: 50, bottleneckThreshold: 0.78, healthyDetail: "", stressedDetail: "" },
        { name: "Response Parse & Contract Check", subsystem: "Anti-Corruption Adapter", latencySharePct: 20, bottleneckThreshold: 0.85, healthyDetail: "", stressedDetail: "" },
      ],
      {
        healthy: [
          "Reused persistent outbound TLS connection",
          "Partner origin responded 200 OK within ~45ms SLA",
          "Validated response contract via adapter",
        ],
        stressed: [
          "Outbound NAT port exhaustion / WAN jitter",
          "Partner rate-limit quota saturated (429 / slow 5xx)",
          "Retry amplification worsening upstream worker exhaustion",
        ],
        offline: "external vendor outage (503 / DNS unreachable)",
        idle: "no active outbound partner requests",
      }
    ),
    failureModes: [
      "Vendor slowdown exhausting all caller worker threads when timeouts are missing.",
      "Rate-limit 429 bans from unthrottled synchronous fan-out bursts.",
      "Vendor outage breaking user-facing checkout/sign-up flows without fallback.",
    ],
    tuningTips: [
      "Always wrap external APIs in a Circuit Breaker + strict timeout + bulkhead.",
      "Move non-blocking partner webhooks/syncs onto async queues or background workers.",
      "Cache idempotent read responses locally to save external quota & cost.",
    ],
  },

  user: {
    templateId: "user",
    title: "End-User Client / Traffic Generator",
    summary:
      "Originates web/mobile requests, performs DNS + TLS setup, applies client-side backoff retries, and measures perceived end-to-end UX latency.",
    stages: [
      {
        name: "DNS & TCP/TLS Setup",
        subsystem: "Client Network Stack",
        latencySharePct: 30,
        bottleneckThreshold: 0.9,
        healthyDetail: "Anycast DNS resolved; TLS session resumed smoothly.",
        stressedDetail: "Packet retransmits / mobile network handoffs.",
      },
      {
        name: "Request Dispatch & Retry Policy",
        subsystem: "HTTP Client / SDK",
        latencySharePct: 45,
        bottleneckThreshold: 0.85,
        healthyDetail: "Single request sent cleanly over HTTP/2 or HTTP/3.",
        stressedDetail: "Client timeouts triggering automated retries (amplifying load!).",
      },
      {
        name: "Render & UX Perception",
        subsystem: "App UI",
        latencySharePct: 25,
        bottleneckThreshold: 0.85,
        healthyDetail: "Response rendered cleanly within 200ms UX target.",
        stressedDetail: "User abandonment / manual page refreshes compounding load.",
      },
    ],
    generateTrace: (node, metric) =>
      makeStandardTrace(COMPONENT_INTERNALS.user.stages, {
        healthy: [
          "Resolved Anycast edge endpoint cleanly",
          `Dispatched ${Math.round(metric?.incomingRps ?? 0)} req/s user traffic cleanly`,
          "Received response within interactive latency target",
        ],
        stressed: [
          "Client network retries amplifying upstream traffic",
          "High tail latency causing request cancellations",
          "Degraded user experience from upstream saturation",
        ],
        offline: "client connectivity severed / DNS failure",
        idle: "0 incoming user requests",
      })(node, metric),
    failureModes: [
      "Unjittered client retries causing thundering-herd outage recovery failures.",
      "Long-lived polling clients multiplying idle server connections.",
      "Heavy uncached client assets degrading mobile user conversion.",
    ],
    tuningTips: [
      "Always implement exponential backoff with full jitter on client SDK retries.",
      "Terminate static traffic at Edge CDN PoPs closest to users.",
      "Keep synchronous user-facing API paths under ~150–250ms.",
    ],
  },
};

function buildCustomFallbackBlueprint(
  node: ArchitectureNode
): ComponentInternalBlueprint {
  const stages: InternalExecutionStage[] = [
    {
      name: "Ingress & Framing",
      subsystem: `${node.category || "Runtime"} I/O`,
      latencySharePct: 25,
      bottleneckThreshold: 0.85,
      healthyDetail: "Accepted inbound request cleanly within socket budget.",
      stressedDetail: "Ingress queue building under high concurrent arrival rate.",
    },
    {
      name: "Core Processing",
      subsystem: node.technology || node.type || "Execution Engine",
      latencySharePct: 50,
      bottleneckThreshold: 0.8,
      healthyDetail: "Processed unit of work within configured base latency.",
      stressedDetail: "Resource saturation adding exponential queueing delay.",
    },
    {
      name: "Egress & Handoff",
      subsystem: "Downstream Dispatch",
      latencySharePct: 25,
      bottleneckThreshold: 0.85,
      healthyDetail: "Forwarded result cleanly to downstream connections.",
      stressedDetail: "Downstream wait / buffer contention slowing completion.",
    },
  ];

  return {
    templateId: String(node.properties?.template_id ?? node.type ?? "custom"),
    title: `${node.technology || node.type} Execution Pipeline`,
    summary:
      node.description ||
      `Internal execution stages for custom ${node.category} component (${node.name}).`,
    stages,
    generateTrace: makeStandardTrace(stages, {
      healthy: [
        `Accepted inbound frame on ${node.name}`,
        `Executed ${node.technology || node.type} workload cleanly`,
        "Completed egress dispatch",
      ],
      stressed: [
        `Ingress queue elevated on ${node.name}`,
        "Worker concurrency saturated — queueing delay rising",
        "Dropping excess load or waiting on downstream response",
      ],
      offline: `${node.name} forced offline by chaos fault`,
      idle: `${node.name} idle; 0 active requests/sec`,
    }),
    failureModes: [
      "Capacity saturation when incoming RPS exceeds replicas * capacity_rps.",
      "Single replica deployment without load-balanced sibling failover.",
    ],
    tuningTips: [
      "Scale replicas or increase per-instance capacity_rps in Capacity & Speed.",
      "Decouple slow downstream dependencies with caching or async events.",
    ],
  };
}

/**
 * Resolves the internal execution blueprint for any catalog or custom node.
 */
export function resolveComponentInternals(
  node: ArchitectureNode
): ComponentInternalBlueprint {
  const templateId =
    typeof node.properties?.template_id === "string"
      ? node.properties.template_id.trim().toLowerCase()
      : "";

  if (templateId && COMPONENT_INTERNALS[templateId]) {
    return COMPONENT_INTERNALS[templateId];
  }

  const key = `${templateId} ${node.type} ${node.category}`.toLowerCase();
  if (key.includes("kafka")) return COMPONENT_INTERNALS.kafka;
  if (key.includes("redis")) return COMPONENT_INTERNALS.redis;
  if (key.includes("cache")) return COMPONENT_INTERNALS.cache;
  if (key.includes("read-replica") || key.includes("read replica"))
    return COMPONENT_INTERNALS["read-replica"];
  if (key.includes("search")) return COMPONENT_INTERNALS["search-engine"];
  if (key.includes("cassandra")) return COMPONENT_INTERNALS.cassandra;
  if (key.includes("relational") || key.includes("sql"))
    return COMPONENT_INTERNALS["relational-database"];
  if (key.includes("nosql") || key.includes("mongo"))
    return COMPONENT_INTERNALS["nosql-database"];
  if (key.includes("load-balancer") || key.includes("load balancer"))
    return COMPONENT_INTERNALS["load-balancer"];
  if (key.includes("gateway")) return COMPONENT_INTERNALS["api-gateway"];
  if (key.includes("cdn")) return COMPONENT_INTERNALS.cdn;
  if (key.includes("worker")) return COMPONENT_INTERNALS.worker;
  if (key.includes("queue")) return COMPONENT_INTERNALS["message-queue"];
  if (key.includes("streaming")) return COMPONENT_INTERNALS["event-streaming"];
  if (key.includes("storage")) return COMPONENT_INTERNALS["object-storage"];
  if (key.includes("actor") || key.includes("user"))
    return COMPONENT_INTERNALS.user;
  if (key.includes("external")) return COMPONENT_INTERNALS["external-api"];
  if (key.includes("service")) return COMPONENT_INTERNALS["backend-service"];

  return buildCustomFallbackBlueprint(node);
}
