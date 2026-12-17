import type { ArchitectureNode } from "../../types/architecture";

export interface ParameterFieldDef {
    key: string;
    label: string;
    unit: string;
    min: number;
    max: number;
    step: number;
    defaultValue: number;
    helpText?: string;
}

export interface ComponentParameterSchema {
    roleLabel: string;
    fields: ParameterFieldDef[];
}

const DEFAULT_SCHEMAS: Record<string, ComponentParameterSchema> = {
    "backend-service": {
        roleLabel: "Compute Service",
        fields: [
            { key: "capacity_rps", label: "Capacity / Instance", unit: "rps", min: 50, max: 50000, step: 50, defaultValue: 1400 },
            { key: "replicas", label: "Replicas", unit: "instances", min: 1, max: 32, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Base Latency", unit: "ms", min: 1, max: 2000, step: 1, defaultValue: 14 },
            { key: "timeout_ms", label: "Timeout", unit: "ms", min: 100, max: 30000, step: 100, defaultValue: 3000 },
        ],
    },
    "frontend-app": {
        roleLabel: "Client Application",
        fields: [
            { key: "capacity_rps", label: "Max Concurrent RPS", unit: "rps", min: 100, max: 50000, step: 100, defaultValue: 4000 },
            { key: "replicas", label: "Edge / SSR Instances", unit: "instances", min: 1, max: 32, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Render / TTFB", unit: "ms", min: 1, max: 1000, step: 1, defaultValue: 7 },
        ],
    },
    worker: {
        roleLabel: "Async Worker",
        fields: [
            { key: "capacity_rps", label: "Throughput / Worker", unit: "jobs/s", min: 20, max: 20000, step: 20, defaultValue: 1100 },
            { key: "replicas", label: "Worker Instances", unit: "workers", min: 1, max: 64, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Job Processing Time", unit: "ms", min: 1, max: 10000, step: 5, defaultValue: 22 },
        ],
    },
    "serverless-function": {
        roleLabel: "Serverless Compute",
        fields: [
            { key: "capacity_rps", label: "Max Burst Concurrency", unit: "rps", min: 50, max: 30000, step: 50, defaultValue: 1600 },
            { key: "base_latency_ms", label: "Execution + Cold Start", unit: "ms", min: 1, max: 5000, step: 1, defaultValue: 24 },
            { key: "timeout_ms", label: "Function Timeout", unit: "ms", min: 500, max: 900000, step: 500, defaultValue: 15000 },
        ],
    },
    "relational-database": {
        roleLabel: "Relational Database",
        fields: [
            { key: "capacity_rps", label: "Max Query Capacity", unit: "qps", min: 50, max: 50000, step: 50, defaultValue: 650 },
            { key: "replicas", label: "Nodes (Primary + Read)", unit: "nodes", min: 1, max: 16, step: 1, defaultValue: 1 },
            { key: "base_latency_ms", label: "Query Latency", unit: "ms", min: 1, max: 500, step: 1, defaultValue: 18 },
            { key: "max_connections", label: "Connection Pool", unit: "conns", min: 10, max: 5000, step: 10, defaultValue: 200 },
        ],
    },
    "nosql-database": {
        roleLabel: "NoSQL Store",
        fields: [
            { key: "capacity_rps", label: "Provisioned RCU/WCU", unit: "ops/s", min: 100, max: 100000, step: 100, defaultValue: 2200 },
            { key: "replicas", label: "Partitions / Shards", unit: "shards", min: 1, max: 64, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Read/Write Latency", unit: "ms", min: 1, max: 200, step: 1, defaultValue: 10 },
        ],
    },
    cache: {
        roleLabel: "In-Memory Cache",
        fields: [
            { key: "hit_ratio_pct", label: "Cache Hit Ratio", unit: "%", min: 0, max: 99, step: 1, defaultValue: 75 },
            { key: "capacity_rps", label: "Max Ops / Sec", unit: "ops/s", min: 500, max: 200000, step: 500, defaultValue: 7500 },
            { key: "replicas", label: "Cluster Nodes", unit: "nodes", min: 1, max: 16, step: 1, defaultValue: 1 },
            { key: "base_latency_ms", label: "Lookup Latency", unit: "ms", min: 0.2, max: 50, step: 0.2, defaultValue: 1.5 },
        ],
    },
    "object-storage": {
        roleLabel: "Object Storage",
        fields: [
            { key: "capacity_rps", label: "Max Request Rate", unit: "req/s", min: 100, max: 100000, step: 100, defaultValue: 2500 },
            { key: "base_latency_ms", label: "Read / Put Latency", unit: "ms", min: 1, max: 500, step: 1, defaultValue: 14 },
        ],
    },
    "message-queue": {
        roleLabel: "Message Broker",
        fields: [
            { key: "capacity_rps", label: "Max Enqueue Rate", unit: "msg/s", min: 100, max: 100000, step: 100, defaultValue: 5000 },
            { key: "drain_rate_rps", label: "Consumer Drain Rate", unit: "msg/s", min: 50, max: 50000, step: 50, defaultValue: 850 },
            { key: "base_latency_ms", label: "Broker Latency", unit: "ms", min: 1, max: 200, step: 1, defaultValue: 3 },
        ],
    },
    "event-streaming": {
        roleLabel: "Event Stream",
        fields: [
            { key: "capacity_rps", label: "Ingestion Throughput", unit: "events/s", min: 500, max: 250000, step: 500, defaultValue: 8000 },
            { key: "drain_rate_rps", label: "Partition Consumer Cap", unit: "events/s", min: 100, max: 100000, step: 100, defaultValue: 1800 },
            { key: "replicas", label: "Partitions", unit: "parts", min: 1, max: 128, step: 1, defaultValue: 4 },
            { key: "base_latency_ms", label: "Append Latency", unit: "ms", min: 1, max: 200, step: 1, defaultValue: 4 },
        ],
    },
    "api-gateway": {
        roleLabel: "API Gateway",
        fields: [
            { key: "capacity_rps", label: "Rate Limit / Throughput", unit: "rps", min: 100, max: 100000, step: 100, defaultValue: 4500 },
            { key: "replicas", label: "Gateway Nodes", unit: "nodes", min: 1, max: 16, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Routing Overhead", unit: "ms", min: 1, max: 200, step: 1, defaultValue: 6 },
        ],
    },
    "load-balancer": {
        roleLabel: "Load Balancer",
        fields: [
            { key: "capacity_rps", label: "Max Throughput", unit: "rps", min: 500, max: 250000, step: 500, defaultValue: 8000 },
            { key: "replicas", label: "HA Instances", unit: "nodes", min: 1, max: 8, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Proxy Latency", unit: "ms", min: 0.5, max: 100, step: 0.5, defaultValue: 3 },
        ],
    },
    cdn: {
        roleLabel: "Edge CDN",
        fields: [
            { key: "hit_ratio_pct", label: "Edge Cache Hit Ratio", unit: "%", min: 0, max: 99, step: 1, defaultValue: 85 },
            { key: "capacity_rps", label: "Edge Capacity", unit: "rps", min: 1000, max: 500000, step: 1000, defaultValue: 10000 },
            { key: "base_latency_ms", label: "Edge Latency", unit: "ms", min: 1, max: 100, step: 1, defaultValue: 4 },
        ],
    },
    "auth-service": {
        roleLabel: "Identity & Auth",
        fields: [
            { key: "capacity_rps", label: "Token Verify Rate", unit: "rps", min: 100, max: 50000, step: 100, defaultValue: 3000 },
            { key: "replicas", label: "Auth Nodes", unit: "nodes", min: 1, max: 16, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Auth Latency", unit: "ms", min: 1, max: 500, step: 1, defaultValue: 5 },
        ],
    },
    "secrets-manager": {
        roleLabel: "Secrets Vault",
        fields: [
            { key: "capacity_rps", label: "Secret Reads / Sec", unit: "rps", min: 100, max: 100000, step: 100, defaultValue: 10000 },
            { key: "base_latency_ms", label: "Fetch Latency", unit: "ms", min: 0.5, max: 100, step: 0.5, defaultValue: 1 },
        ],
    },
    monitoring: {
        roleLabel: "Metrics Telemetry",
        fields: [
            { key: "capacity_rps", label: "Ingestion Rate", unit: "samples/s", min: 500, max: 250000, step: 500, defaultValue: 12000 },
            { key: "base_latency_ms", label: "Scrape Overhead", unit: "ms", min: 0.5, max: 50, step: 0.5, defaultValue: 1 },
        ],
    },
    "log-aggregator": {
        roleLabel: "Log Pipeline",
        fields: [
            { key: "capacity_rps", label: "Log Ingestion Rate", unit: "logs/s", min: 500, max: 250000, step: 500, defaultValue: 12000 },
            { key: "base_latency_ms", label: "Ship Latency", unit: "ms", min: 0.5, max: 50, step: 0.5, defaultValue: 1 },
        ],
    },
    tracing: {
        roleLabel: "Distributed Tracing",
        fields: [
            { key: "capacity_rps", label: "Span Ingestion Rate", unit: "spans/s", min: 500, max: 250000, step: 500, defaultValue: 12000 },
            { key: "base_latency_ms", label: "Collector Overhead", unit: "ms", min: 0.5, max: 50, step: 0.5, defaultValue: 1 },
        ],
    },
    "external-api": {
        roleLabel: "Third-Party API",
        fields: [
            { key: "capacity_rps", label: "Vendor Rate Quota", unit: "rps", min: 10, max: 20000, step: 10, defaultValue: 500 },
            { key: "base_latency_ms", label: "External RTT", unit: "ms", min: 5, max: 5000, step: 5, defaultValue: 55 },
            { key: "timeout_ms", label: "Client Timeout", unit: "ms", min: 100, max: 30000, step: 100, defaultValue: 2000 },
        ],
    },
    user: {
        roleLabel: "Traffic Source",
        fields: [
            { key: "capacity_rps", label: "Max Traffic Weight", unit: "rps", min: 100, max: 500000, step: 100, defaultValue: 15000 },
            { key: "base_latency_ms", label: "Client Network RTT", unit: "ms", min: 1, max: 500, step: 1, defaultValue: 2 },
        ],
    },

    // ── Phase 1: 12 Dedicated Stack & Distributed Infrastructure Schemas ──
    redis: {
        roleLabel: "Redis In-Memory Store",
        fields: [
            { key: "hit_ratio_pct", label: "Cache Hit Ratio", unit: "%", min: 0, max: 99, step: 1, defaultValue: 85 },
            { key: "capacity_rps", label: "Max Ops / Sec", unit: "ops/s", min: 500, max: 250000, step: 500, defaultValue: 25000 },
            { key: "replicas", label: "Cluster Nodes", unit: "nodes", min: 1, max: 16, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Lookup Latency", unit: "ms", min: 0.2, max: 50, step: 0.2, defaultValue: 1 },
        ],
    },
    cassandra: {
        roleLabel: "Cassandra Wide-Column Ring",
        fields: [
            { key: "capacity_rps", label: "Throughput / Node", unit: "ops/s", min: 250, max: 100000, step: 250, defaultValue: 4500 },
            { key: "replicas", label: "Ring Nodes (Quorum >= 3)", unit: "nodes", min: 1, max: 64, step: 1, defaultValue: 3 },
            { key: "base_latency_ms", label: "Read/Write Latency", unit: "ms", min: 1, max: 200, step: 1, defaultValue: 6 },
        ],
    },
    kafka: {
        roleLabel: "Apache Kafka Event Log",
        fields: [
            { key: "capacity_rps", label: "Ingestion Throughput", unit: "msg/s", min: 500, max: 300000, step: 500, defaultValue: 20000 },
            { key: "drain_rate_rps", label: "Consumer Group Drain", unit: "msg/s", min: 100, max: 150000, step: 100, defaultValue: 6000 },
            { key: "replicas", label: "Brokers / Partitions", unit: "brokers", min: 1, max: 64, step: 1, defaultValue: 3 },
            { key: "base_latency_ms", label: "Broker Append Latency", unit: "ms", min: 1, max: 200, step: 1, defaultValue: 4 },
        ],
    },
    "rate-limiter": {
        roleLabel: "Token-Bucket Rate Limiter",
        fields: [
            { key: "capacity_rps", label: "Allowed Quota / Node", unit: "rps", min: 100, max: 150000, step: 100, defaultValue: 15000 },
            { key: "replicas", label: "Limiter Nodes", unit: "nodes", min: 1, max: 16, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Throttle Overhead", unit: "ms", min: 0.5, max: 100, step: 0.5, defaultValue: 2 },
        ],
    },
    "waf-firewall": {
        roleLabel: "Web Application Firewall",
        fields: [
            { key: "capacity_rps", label: "Inspection Throughput", unit: "rps", min: 500, max: 200000, step: 500, defaultValue: 12000 },
            { key: "replicas", label: "Edge WAF Nodes", unit: "nodes", min: 1, max: 16, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Rule Evaluation Latency", unit: "ms", min: 1, max: 150, step: 1, defaultValue: 4 },
        ],
    },
    "read-replica": {
        roleLabel: "Database Read Replica",
        fields: [
            { key: "capacity_rps", label: "Read Query Capacity", unit: "qps", min: 100, max: 50000, step: 100, defaultValue: 1200 },
            { key: "replicas", label: "Read Replicas", unit: "nodes", min: 1, max: 16, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Read Query Latency", unit: "ms", min: 1, max: 500, step: 1, defaultValue: 14 },
        ],
    },
    "search-engine": {
        roleLabel: "Search & Indexing Engine",
        fields: [
            { key: "capacity_rps", label: "Query Throughput / Node", unit: "qps", min: 100, max: 50000, step: 100, defaultValue: 2200 },
            { key: "replicas", label: "Data / Search Nodes", unit: "nodes", min: 1, max: 32, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Search Latency", unit: "ms", min: 1, max: 1000, step: 1, defaultValue: 18 },
        ],
    },
    "circuit-breaker": {
        roleLabel: "Resilience Circuit Breaker",
        fields: [
            { key: "capacity_rps", label: "Max Pass-Through RPS", unit: "rps", min: 500, max: 200000, step: 500, defaultValue: 18000 },
            { key: "replicas", label: "Proxy Instances", unit: "nodes", min: 1, max: 16, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Guard Overhead", unit: "ms", min: 0.2, max: 50, step: 0.2, defaultValue: 1 },
            { key: "timeout_ms", label: "Trip Timeout", unit: "ms", min: 100, max: 15000, step: 100, defaultValue: 1500 },
        ],
    },
    "notification-service": {
        roleLabel: "Async Notification Dispatch",
        fields: [
            { key: "capacity_rps", label: "Dispatch Rate / Worker", unit: "msg/s", min: 50, max: 30000, step: 50, defaultValue: 1800 },
            { key: "replicas", label: "Dispatcher Workers", unit: "workers", min: 1, max: 32, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Provider Delivery Time", unit: "ms", min: 5, max: 5000, step: 5, defaultValue: 35 },
        ],
    },
    "service-mesh": {
        roleLabel: "Service Mesh Sidecar",
        fields: [
            { key: "capacity_rps", label: "mTLS Proxy Throughput", unit: "rps", min: 500, max: 200000, step: 500, defaultValue: 14000 },
            { key: "replicas", label: "Mesh Control/Data Nodes", unit: "nodes", min: 1, max: 32, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Sidecar Hop Overhead", unit: "ms", min: 0.5, max: 100, step: 0.5, defaultValue: 2 },
            { key: "timeout_ms", label: "Mesh Retry Timeout", unit: "ms", min: 100, max: 15000, step: 100, defaultValue: 2000 },
        ],
    },
    "auth-idp": {
        roleLabel: "Identity Provider (SSO/OIDC)",
        fields: [
            { key: "capacity_rps", label: "Token Issue/Verify Rate", unit: "rps", min: 100, max: 50000, step: 100, defaultValue: 3200 },
            { key: "replicas", label: "IdP Cluster Nodes", unit: "nodes", min: 1, max: 16, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "OIDC Validation Latency", unit: "ms", min: 1, max: 500, step: 1, defaultValue: 12 },
            { key: "timeout_ms", label: "Auth Timeout", unit: "ms", min: 100, max: 10000, step: 100, defaultValue: 1500 },
        ],
    },
    observability: {
        roleLabel: "Unified Observability Stack",
        fields: [
            { key: "capacity_rps", label: "Telemetry Ingestion Rate", unit: "events/s", min: 500, max: 250000, step: 500, defaultValue: 16000 },
            { key: "replicas", label: "Collector Nodes", unit: "nodes", min: 1, max: 16, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Collector Overhead", unit: "ms", min: 0.5, max: 50, step: 0.5, defaultValue: 3 },
        ],
    },

    // ── Phase 2: AI / LLM & Real-Time Streaming Schemas ──
    "vector-database": {
        roleLabel: "Vector Embedding Store",
        fields: [
            { key: "capacity_rps", label: "ANN Vector QPS / Node", unit: "qps", min: 50, max: 50000, step: 50, defaultValue: 1800 },
            { key: "replicas", label: "Index Shards", unit: "shards", min: 1, max: 32, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "HNSW Search Latency", unit: "ms", min: 1, max: 500, step: 1, defaultValue: 14 },
        ],
    },
    "llm-inference": {
        roleLabel: "LLM GPU Inference Worker",
        fields: [
            { key: "capacity_rps", label: "Max Concurrent Prompts", unit: "req/s", min: 5, max: 5000, step: 5, defaultValue: 120 },
            { key: "replicas", label: "GPU Replicas (H100/A100)", unit: "nodes", min: 1, max: 32, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "TTFT + Generation Latency", unit: "ms", min: 10, max: 15000, step: 10, defaultValue: 180 },
            { key: "timeout_ms", label: "Stream Timeout", unit: "ms", min: 1000, max: 60000, step: 500, defaultValue: 30000 },
        ],
    },
    "semantic-cache": {
        roleLabel: "Semantic Embedding Cache",
        fields: [
            { key: "hit_ratio_pct", label: "Semantic Hit Ratio", unit: "%", min: 0, max: 95, step: 1, defaultValue: 45 },
            { key: "capacity_rps", label: "Embedding Lookup QPS", unit: "qps", min: 200, max: 100000, step: 200, defaultValue: 6000 },
            { key: "replicas", label: "Cache Nodes", unit: "nodes", min: 1, max: 16, step: 1, defaultValue: 1 },
            { key: "base_latency_ms", label: "Similarity Check Latency", unit: "ms", min: 0.5, max: 100, step: 0.5, defaultValue: 4 },
        ],
    },
    "websocket-gateway": {
        roleLabel: "Realtime WebSocket Gateway",
        fields: [
            { key: "capacity_rps", label: "Max Message Fanout / Node", unit: "msg/s", min: 500, max: 250000, step: 500, defaultValue: 15000 },
            { key: "replicas", label: "Stateful Socket Nodes", unit: "nodes", min: 1, max: 32, step: 1, defaultValue: 2 },
            { key: "base_latency_ms", label: "Frame Push Latency", unit: "ms", min: 0.5, max: 100, step: 0.5, defaultValue: 3 },
        ],
    },
};

export function resolveComponentParameterSchema(
    node: ArchitectureNode
): ComponentParameterSchema {
    const templateId = String(node.properties?.template_id ?? "").trim().toLowerCase();
    if (templateId && DEFAULT_SCHEMAS[templateId]) {
        return DEFAULT_SCHEMAS[templateId];
    }

    const key = `${templateId} ${node.type} ${node.category}`.toLowerCase();

    if (key.includes("vector")) return DEFAULT_SCHEMAS["vector-database"];
    if (key.includes("llm") || key.includes("inference") || key.includes("gpu")) return DEFAULT_SCHEMAS["llm-inference"];
    if (key.includes("semantic")) return DEFAULT_SCHEMAS["semantic-cache"];
    if (key.includes("websocket") || key.includes("realtime") || key.includes("socket")) return DEFAULT_SCHEMAS["websocket-gateway"];

    if (key.includes("redis")) return DEFAULT_SCHEMAS.redis;
    if (key.includes("cassandra")) return DEFAULT_SCHEMAS.cassandra;
    if (key.includes("kafka")) return DEFAULT_SCHEMAS.kafka;
    if (key.includes("rate-limiter") || key.includes("rate limiter")) return DEFAULT_SCHEMAS["rate-limiter"];
    if (key.includes("waf") || key.includes("firewall")) return DEFAULT_SCHEMAS["waf-firewall"];
    if (key.includes("read-replica") || key.includes("read replica")) return DEFAULT_SCHEMAS["read-replica"];
    if (key.includes("search")) return DEFAULT_SCHEMAS["search-engine"];
    if (key.includes("circuit")) return DEFAULT_SCHEMAS["circuit-breaker"];
    if (key.includes("notification")) return DEFAULT_SCHEMAS["notification-service"];
    if (key.includes("mesh")) return DEFAULT_SCHEMAS["service-mesh"];
    if (key.includes("idp") || key.includes("identity")) return DEFAULT_SCHEMAS["auth-idp"];
    if (key.includes("observability")) return DEFAULT_SCHEMAS.observability;

    if (key.includes("user") || key.includes("actor")) return DEFAULT_SCHEMAS.user;
    if (key.includes("cdn")) return DEFAULT_SCHEMAS.cdn;
    if (key.includes("load-balancer") || key.includes("load balancer")) return DEFAULT_SCHEMAS["load-balancer"];
    if (key.includes("gateway")) return DEFAULT_SCHEMAS["api-gateway"];
    if (key.includes("frontend") || key.includes("client")) return DEFAULT_SCHEMAS["frontend-app"];
    if (key.includes("cache")) return DEFAULT_SCHEMAS.cache;
    if (key.includes("queue")) return DEFAULT_SCHEMAS["message-queue"];
    if (key.includes("streaming")) return DEFAULT_SCHEMAS["event-streaming"];
    if (key.includes("relational") || key.includes("sql")) return DEFAULT_SCHEMAS["relational-database"];
    if (key.includes("nosql")) return DEFAULT_SCHEMAS["nosql-database"];
    if (key.includes("storage")) return DEFAULT_SCHEMAS["object-storage"];
    if (key.includes("auth")) return DEFAULT_SCHEMAS["auth-service"];
    if (key.includes("secret")) return DEFAULT_SCHEMAS["secrets-manager"];
    if (key.includes("monitoring")) return DEFAULT_SCHEMAS.monitoring;
    if (key.includes("log")) return DEFAULT_SCHEMAS["log-aggregator"];
    if (key.includes("tracing")) return DEFAULT_SCHEMAS.tracing;
    if (key.includes("worker")) return DEFAULT_SCHEMAS.worker;
    if (key.includes("serverless") || key.includes("function")) return DEFAULT_SCHEMAS["serverless-function"];
    if (key.includes("external")) return DEFAULT_SCHEMAS["external-api"];
    return DEFAULT_SCHEMAS["backend-service"];
}

export function getNumericNodeParam(
    node: ArchitectureNode,
    key: string,
    fallback: number
): number {
    const raw = Number(node.properties?.[key]);
    return Number.isFinite(raw) ? raw : fallback;
}