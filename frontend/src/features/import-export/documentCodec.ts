import type {
    ArchitectureDocument,
    ArchitectureEdge,
    ArchitectureNode,
} from "../../types/architecture";
import { isFinitePosition } from "../architecture";

export type ImportParseResult =
    | { ok: true; document: ArchitectureDocument }
    | { ok: false; error: string };

/** Serialize a canonical ArchitectureDocument into formatted JSON. */
export function serializeArchitectureJson(
    document: ArchitectureDocument
): string {
    return JSON.stringify(document, null, 2);
}

/** Build a filesystem-safe filename from a project name. */
export function toSafeFilename(projectName: string, extension: string): string {
    const slug = projectName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    const base = slug || "architecture-diagram";
    return `${base}.${extension}`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Parse and validate an imported JSON string against canonical AEW
 * ArchitectureDocument invariants (schema_version 1, unique IDs, finite
 * positions, and valid non-self-loop edge endpoints).
 */
export function parseAndValidateArchitectureJson(
    rawText: string
): ImportParseResult {
    let parsed: unknown;
    try {
        parsed = JSON.parse(rawText);
    } catch {
        return {
            ok: false,
            error: "Selected file is not valid JSON.",
        };
    }

    if (!isPlainObject(parsed)) {
        return {
            ok: false,
            error: "Imported JSON must be an object.",
        };
    }

    if (parsed.schema_version !== 1) {
        return {
            ok: false,
            error: `Unsupported schema_version '${String(parsed.schema_version ?? "missing")}'. Expected schema_version: 1.`,
        };
    }

    if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
        return {
            ok: false,
            error: "Architecture JSON must contain 'nodes' and 'edges' arrays.",
        };
    }

    const seenNodeIds = new Set<string>();
    const validatedNodes: ArchitectureNode[] = [];

    for (let i = 0; i < parsed.nodes.length; i += 1) {
        const rawNode = parsed.nodes[i];
        if (!isPlainObject(rawNode)) {
            return { ok: false, error: `Node at index ${i} must be an object.` };
        }

        const id = typeof rawNode.id === "string" ? rawNode.id.trim() : "";
        const type = typeof rawNode.type === "string" ? rawNode.type.trim() : "";
        const category =
            typeof rawNode.category === "string" ? rawNode.category.trim() : "";
        const name = typeof rawNode.name === "string" ? rawNode.name.trim() : "";

        if (!id || !type || !category || !name) {
            return {
                ok: false,
                error: `Node at index ${i} is missing required string fields (id, type, category, name).`,
            };
        }

        if (seenNodeIds.has(id)) {
            return {
                ok: false,
                error: `Duplicate node id '${id}' found in imported file.`,
            };
        }
        seenNodeIds.add(id);

        if (
            !isPlainObject(rawNode.position) ||
            typeof rawNode.position.x !== "number" ||
            typeof rawNode.position.y !== "number" ||
            !isFinitePosition({ x: rawNode.position.x, y: rawNode.position.y })
        ) {
            return {
                ok: false,
                error: `Node '${id}' has invalid or non-finite position coordinates.`,
            };
        }

        const properties = isPlainObject(rawNode.properties)
            ? structuredClone(rawNode.properties)
            : {};

        validatedNodes.push({
            id,
            type,
            category,
            name,
            technology:
                typeof rawNode.technology === "string" ? rawNode.technology : "",
            description:
                typeof rawNode.description === "string" ? rawNode.description : "",
            position: {
                x: rawNode.position.x,
                y: rawNode.position.y,
            },
            properties,
        });
    }

    const seenEdgeIds = new Set<string>();
    const validatedEdges: ArchitectureEdge[] = [];

    for (let i = 0; i < parsed.edges.length; i += 1) {
        const rawEdge = parsed.edges[i];
        if (!isPlainObject(rawEdge)) {
            return { ok: false, error: `Edge at index ${i} must be an object.` };
        }

        const id = typeof rawEdge.id === "string" ? rawEdge.id.trim() : "";
        const source =
            typeof rawEdge.source === "string" ? rawEdge.source.trim() : "";
        const target =
            typeof rawEdge.target === "string" ? rawEdge.target.trim() : "";

        if (!id || !source || !target) {
            return {
                ok: false,
                error: `Edge at index ${i} is missing required fields (id, source, target).`,
            };
        }

        if (seenEdgeIds.has(id)) {
            return {
                ok: false,
                error: `Duplicate edge id '${id}' found in imported file.`,
            };
        }
        seenEdgeIds.add(id);

        if (source === target) {
            return {
                ok: false,
                error: `Edge '${id}' cannot connect node '${source}' to itself.`,
            };
        }

        if (!seenNodeIds.has(source)) {
            return {
                ok: false,
                error: `Edge '${id}' references missing source node '${source}'.`,
            };
        }

        if (!seenNodeIds.has(target)) {
            return {
                ok: false,
                error: `Edge '${id}' references missing target node '${target}'.`,
            };
        }

        const properties = isPlainObject(rawEdge.properties)
            ? structuredClone(rawEdge.properties)
            : {};

        validatedEdges.push({
            id,
            source,
            target,
            label: typeof rawEdge.label === "string" ? rawEdge.label : "",
            type:
                typeof rawEdge.type === "string" && rawEdge.type.trim()
                    ? rawEdge.type.trim()
                    : "http",
            properties,
        });
    }

    const canvasSettings = isPlainObject(parsed.canvas_settings)
        ? structuredClone(parsed.canvas_settings)
        : {};

    return {
        ok: true,
        document: {
            schema_version: 1,
            nodes: validatedNodes,
            edges: validatedEdges,
            canvas_settings: canvasSettings,
        },
    };
}