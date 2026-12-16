"""Deterministic, conservative architectural rule evaluator."""

from collections import defaultdict

from app.schemas.project import ArchitectureDocument, ArchitectureEdge, ArchitectureNode
from app.schemas.validation import (
    ValidateArchitectureResponse,
    ValidationFinding,
    ValidationSummary,
)

_ENTRY_TYPES = {"client", "frontend", "web-app", "mobile-app", "gateway", "api-gateway", "load-balancer"}
_DATA_TYPES = {"database", "cache", "storage", "object-storage", "search-index", "queue", "message-broker"}


def _is_entry_node(node: ArchitectureNode) -> bool:
    t = node.type.strip().lower()
    c = node.category.strip().lower()
    return t in _ENTRY_TYPES or c in {"client", "frontend", "edge", "gateway"}


def _is_data_node(node: ArchitectureNode) -> bool:
    t = node.type.strip().lower()
    c = node.category.strip().lower()
    return t in _DATA_TYPES or c in {"data", "database", "storage", "messaging"}


def _has_cycle(node_ids: list[str], edges: list[ArchitectureEdge]) -> list[str]:
    """Return node IDs participating in a directed cycle, or an empty list if DAG."""
    adj: dict[str, list[str]] = defaultdict(list)
    for edge in edges:
        adj[edge.source].append(edge.target)

    # 0 = unvisited, 1 = visiting, 2 = visited
    state: dict[str, int] = {nid: 0 for nid in node_ids}
    stack: list[str] = []

    def dfs(u: str) -> list[str]:
        state[u] = 1
        stack.append(u)
        for v in adj[u]:
            if state[v] == 1:
                idx = stack.index(v)
                return stack[idx:]
            if state[v] == 0:
                cycle = dfs(v)
                if cycle:
                    return cycle
        stack.pop()
        state[u] = 2
        return []

    for nid in node_ids:
        if state[nid] == 0:
            cycle = dfs(nid)
            if cycle:
                return cycle
    return []


def evaluate_architecture(document: ArchitectureDocument) -> ValidateArchitectureResponse:
    """Run conservative, deterministic checks over a canonical ArchitectureDocument."""
    findings: list[ValidationFinding] = []
    nodes = document.nodes
    edges = document.edges

    if not nodes:
        findings.append(
            ValidationFinding(
                rule_id="ARCH-001",
                severity="info",
                category="completeness",
                title="Empty architecture diagram",
                message="The architecture document contains zero components.",
                evidence="nodes count is 0.",
                recommendation="Add components from the catalog to define your system topology.",
            )
        )
        return _build_response(findings)

    nodes_by_id = {n.id: n for n in nodes}
    in_degree: dict[str, int] = {n.id: 0 for n in nodes}
    out_degree: dict[str, int] = {n.id: 0 for n in nodes}
    pair_edges: dict[tuple[str, str], list[ArchitectureEdge]] = defaultdict(list)

    for edge in edges:
        out_degree[edge.source] += 1
        in_degree[edge.target] += 1
        pair_edges[(edge.source, edge.target)].append(edge)

    # ARCH-002: Isolated / disconnected components (when there is > 1 node)
    if len(nodes) > 1:
        for node in nodes:
            if in_degree[node.id] == 0 and out_degree[node.id] == 0:
                findings.append(
                    ValidationFinding(
                        rule_id="ARCH-002",
                        severity="warning",
                        category="topology",
                        title=f"Disconnected component: {node.name}",
                        message=f"Component '{node.name}' has no incoming or outgoing connections.",
                        evidence=f"Node '{node.id}' has in-degree 0 and out-degree 0 among {len(nodes)} nodes.",
                        recommendation="Connect this component to its upstream callers or downstream dependencies, or remove it if unused.",
                        affected_node_ids=[node.id],
                    )
                )

    # ARCH-003: Client / Frontend directly calling a Data store without an API/Service layer
    for edge in edges:
        src = nodes_by_id[edge.source]
        dst = nodes_by_id[edge.target]
        src_is_client = src.type.strip().lower() in {"client", "frontend", "web-app", "mobile-app"} or src.category.strip().lower() in {"client", "frontend"}
        if src_is_client and _is_data_node(dst):
            findings.append(
                ValidationFinding(
                    rule_id="ARCH-003",
                    severity="error",
                    category="security",
                    title=f"Direct client-to-data connection ({src.name} → {dst.name})",
                    message=f"Client/frontend component '{src.name}' connects directly to data component '{dst.name}'.",
                    evidence=f"Edge '{edge.id}' connects source '{src.id}' (type='{src.type}') directly to target '{dst.id}' (type='{dst.type}').",
                    recommendation="Route client traffic through an API gateway or backend service layer that enforces authentication and authorization.",
                    affected_node_ids=[src.id, dst.id],
                    affected_edge_ids=[edge.id],
                )
            )

    # ARCH-004: Directed dependency cycle
    cycle_nodes = _has_cycle([n.id for n in nodes], edges)
    if cycle_nodes:
        cycle_names = " → ".join(nodes_by_id[nid].name for nid in cycle_nodes)
        findings.append(
            ValidationFinding(
                rule_id="ARCH-004",
                severity="warning",
                category="reliability",
                title="Directed dependency cycle detected",
                message=f"A circular dependency exists across {len(cycle_nodes)} components.",
                evidence=f"Cycle path: {cycle_names} → {nodes_by_id[cycle_nodes[0]].name}.",
                recommendation="Break synchronous cycles using async events/queues or invert the dependency direction.",
                affected_node_ids=cycle_nodes,
            )
        )

    # ARCH-005: Duplicate directed edges between the exact same source and target
    for (src_id, dst_id), group in pair_edges.items():
        if len(group) > 1:
            src_name = nodes_by_id[src_id].name
            dst_name = nodes_by_id[dst_id].name
            findings.append(
                ValidationFinding(
                    rule_id="ARCH-005",
                    severity="info",
                    category="topology",
                    title=f"Multiple parallel connections ({src_name} → {dst_name})",
                    message=f"{len(group)} separate directed edges connect '{src_name}' to '{dst_name}'.",
                    evidence=f"Edge IDs: {', '.join(e.id for e in group)}.",
                    recommendation="Verify whether parallel edges represent distinct protocols or can be consolidated.",
                    affected_node_ids=[src_id, dst_id],
                    affected_edge_ids=[e.id for e in group],
                )
            )

    # ARCH-006: Unspecified technology metadata on non-client components
    for node in nodes:
        if not node.technology.strip() and not _is_entry_node(node):
            findings.append(
                ValidationFinding(
                    rule_id="ARCH-006",
                    severity="info",
                    category="completeness",
                    title=f"Missing technology specification: {node.name}",
                    message=f"Component '{node.name}' does not specify a concrete technology or runtime.",
                    evidence=f"Node '{node.id}' has an empty 'technology' field.",
                    recommendation="Set the Technology field in the Properties Inspector (e.g., FastAPI, PostgreSQL, Redis).",
                    affected_node_ids=[node.id],
                )
            )

    # ARCH-007: Data store with zero incoming connections
    for node in nodes:
        if _is_data_node(node) and in_degree[node.id] == 0:
            findings.append(
                ValidationFinding(
                    rule_id="ARCH-007",
                    severity="warning",
                    category="completeness",
                    title=f"Unreferenced data component: {node.name}",
                    message=f"Data/messaging component '{node.name}' has no incoming connections writing or reading from it.",
                    evidence=f"Node '{node.id}' (type='{node.type}') has in-degree 0.",
                    recommendation="Connect a service or worker to this component, or remove it if not needed.",
                    affected_node_ids=[node.id],
                )
            )

    return _build_response(findings)


def _build_response(findings: list[ValidationFinding]) -> ValidateArchitectureResponse:
    errors = sum(1 for f in findings if f.severity == "error")
    warnings = sum(1 for f in findings if f.severity == "warning")
    info = sum(1 for f in findings if f.severity == "info")
    return ValidateArchitectureResponse(
        valid=errors == 0,
        summary=ValidationSummary(
            total=len(findings),
            errors=errors,
            warnings=warnings,
            info=info,
        ),
        findings=findings,
    )