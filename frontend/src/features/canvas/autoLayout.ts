import type { ArchitectureDocument, Position } from "../../types/architecture";

const LAYER_HORIZONTAL_GAP = 260;
const NODE_VERTICAL_GAP = 140;
const START_X = 120;
const START_Y = 120;

/**
 * Computes a clean, left-to-right topological layered layout (Kahn's algorithm
 * with cycle-safe fallback and barycenter vertical ordering) snapped to a 20px grid.
 */
export function computeTidyArchitectureLayout(
    document: ArchitectureDocument
): Record<string, Position> {
    const nodes = document.nodes;
    if (nodes.length === 0) return {};

    const nodeIds = new Set(nodes.map((n) => n.id));
    const outgoing = new Map<string, string[]>();
    const incoming = new Map<string, string[]>();
    const inDegree = new Map<string, number>();

    for (const node of nodes) {
        outgoing.set(node.id, []);
        incoming.set(node.id, []);
        inDegree.set(node.id, 0);
    }

    for (const edge of document.edges) {
        if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) continue;
        if (edge.source === edge.target) continue;
        outgoing.get(edge.source)!.push(edge.target);
        incoming.get(edge.target)!.push(edge.source);
        inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
    }

    // Assign topological rank (longest path from sources, cycle-safe)
    const rank = new Map<string, number>();
    const queue: string[] = [];

    for (const node of nodes) {
        const isActorOrEntry =
            node.type === "user" ||
            node.type === "actor" ||
            (inDegree.get(node.id) ?? 0) === 0;
        if (isActorOrEntry) {
            rank.set(node.id, 0);
            queue.push(node.id);
        }
    }

    // Fallback if every node is inside a cycle
    if (queue.length === 0 && nodes.length > 0) {
        rank.set(nodes[0].id, 0);
        queue.push(nodes[0].id);
    }

    const visitCount = new Map<string, number>();
    const maxVisits = nodes.length * 2;

    while (queue.length > 0) {
        const curr = queue.shift()!;
        const currRank = rank.get(curr) ?? 0;

        for (const next of outgoing.get(curr) ?? []) {
            const count = (visitCount.get(next) ?? 0) + 1;
            if (count > maxVisits) continue;
            visitCount.set(next, count);

            const candidateRank = currRank + 1;
            if (candidateRank > (rank.get(next) ?? -1)) {
                rank.set(next, candidateRank);
                queue.push(next);
            }
        }
    }

    // Any disconnected cycle components not yet assigned get placed cleanly
    for (const node of nodes) {
        if (!rank.has(node.id)) {
            rank.set(node.id, 0);
        }
    }

    // Group nodes by column layer
    const layers = new Map<number, string[]>();
    for (const node of nodes) {
        const r = rank.get(node.id) ?? 0;
        const bucket = layers.get(r) ?? [];
        bucket.push(node.id);
        layers.set(r, bucket);
    }

    const sortedRanks = Array.from(layers.keys()).sort((a, b) => a - b);
    const originalOrder = new Map(nodes.map((n, idx) => [n.id, idx]));
    const rowIndexByNode = new Map<string, number>();

    for (const r of sortedRanks) {
        const layerNodes = layers.get(r)!;
        if (r === 0) {
            // Preserve existing top-to-bottom order on entry column
            layerNodes.sort((a, b) => {
                const nodeA = nodes.find((n) => n.id === a)!;
                const nodeB = nodes.find((n) => n.id === b)!;
                const dy = nodeA.position.y - nodeB.position.y;
                return Math.abs(dy) > 10
                    ? dy
                    : (originalOrder.get(a) ?? 0) - (originalOrder.get(b) ?? 0);
            });
        } else {
            // Barycenter heuristic: align child vertically with average row of its parents
            layerNodes.sort((a, b) => {
                const parentsA = (incoming.get(a) ?? []).filter((p) =>
                    rowIndexByNode.has(p)
                );
                const parentsB = (incoming.get(b) ?? []).filter((p) =>
                    rowIndexByNode.has(p)
                );

                const avgA =
                    parentsA.length > 0
                        ? parentsA.reduce((acc, p) => acc + (rowIndexByNode.get(p) ?? 0), 0) /
                        parentsA.length
                        : (originalOrder.get(a) ?? 0);
                const avgB =
                    parentsB.length > 0
                        ? parentsB.reduce((acc, p) => acc + (rowIndexByNode.get(p) ?? 0), 0) /
                        parentsB.length
                        : (originalOrder.get(b) ?? 0);

                if (Math.abs(avgA - avgB) > 0.01) return avgA - avgB;
                return (originalOrder.get(a) ?? 0) - (originalOrder.get(b) ?? 0);
            });
        }

        layerNodes.forEach((id, idx) => rowIndexByNode.set(id, idx));
    }

    const maxLayerHeight = Math.max(
        ...sortedRanks.map((r) => (layers.get(r)?.length ?? 1) * NODE_VERTICAL_GAP)
    );

    const positions: Record<string, Position> = {};

    for (const r of sortedRanks) {
        const layerNodes = layers.get(r)!;
        const layerHeight = layerNodes.length * NODE_VERTICAL_GAP;
        const verticalCenterOffset = Math.max(
            0,
            (maxLayerHeight - layerHeight) / 2
        );

        layerNodes.forEach((id, rowIdx) => {
            const rawX = START_X + r * LAYER_HORIZONTAL_GAP;
            const rawY = START_Y + verticalCenterOffset + rowIdx * NODE_VERTICAL_GAP;
            positions[id] = {
                x: Math.round(rawX / 20) * 20,
                y: Math.round(rawY / 20) * 20,
            };
        });
    }

    return positions;
}