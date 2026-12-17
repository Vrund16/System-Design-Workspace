import type {
  ArchitectureDocument,
  ArchitectureEdge,
  ArchitectureNode,
  Position,
} from "../../types/architecture";

export interface NewNodeInput {
  type: string;
  category: string;
  name: string;
  technology?: string;
  description?: string;
  position: Position;
  properties?: Record<string, unknown>;
}

export interface UpdateNodeInput {
  name?: string;
  technology?: string;
  description?: string;
  category?: string;
  type?: string;
  position?: Position;
  properties?: Record<string, unknown>;
}

export interface NewEdgeInput {
  source: string;
  target: string;
  label?: string;
  type?: string;
  properties?: Record<string, unknown>;
}

export interface UpdateEdgeInput {
  label?: string;
  type?: string;
  properties?: Record<string, unknown>;
}

/** Check that a canvas position contains finite numbers (model invariant). */
export function isFinitePosition(position: Position): boolean {
  return Number.isFinite(position.x) && Number.isFinite(position.y);
}

/** Clone plain JSON-compatible properties without aliasing existing objects. */
function cloneProperties(
  properties: Record<string, unknown> | undefined
): Record<string, unknown> {
  if (!properties) return {};
  return structuredClone(properties);
}

/** Generate a unique element ID that does not collide with existing IDs. */
export function generateUniqueId(
  prefix: "node" | "edge",
  existingIds: Iterable<string>
): string {
  const used = new Set(existingIds);
  let counter = used.size + 1;
  while (true) {
    const candidate = `${prefix}-${String(counter).padStart(3, "0")}`;
    if (!used.has(candidate)) {
      return candidate;
    }
    counter += 1;
  }
}

/** Add a new node to the canonical architecture document with a unique ID. */
export function addNodeToDocument(
  document: ArchitectureDocument,
  input: NewNodeInput
): { document: ArchitectureDocument; createdNode: ArchitectureNode } {
  const safePosition: Position = isFinitePosition(input.position)
    ? { x: Math.round(input.position.x), y: Math.round(input.position.y) }
    : { x: 120, y: 120 };

  const newId = generateUniqueId(
    "node",
    document.nodes.map((node) => node.id)
  );

  const createdNode: ArchitectureNode = {
    id: newId,
    type: input.type,
    category: input.category,
    name: input.name,
    technology: input.technology ?? "",
    description: input.description ?? "",
    position: safePosition,
    properties: cloneProperties(input.properties),
  };

  return {
    createdNode,
    document: {
      ...document,
      nodes: [...document.nodes, structuredClone(createdNode)],
    },
  };
}

/** Update editable metadata, position, and custom properties of an existing node. */
export function updateNodeInDocument(
  document: ArchitectureDocument,
  nodeId: string,
  updates: UpdateNodeInput
): ArchitectureDocument {
  let changed = false;
  const nextPosition =
    updates.position !== undefined && isFinitePosition(updates.position)
      ? {
          x: Math.round(updates.position.x),
          y: Math.round(updates.position.y),
        }
      : undefined;

  const nextNodes = document.nodes.map((node) => {
    if (node.id !== nodeId) return node;
    changed = true;
    return {
      ...node,
      name: updates.name !== undefined ? updates.name : node.name,
      technology:
        updates.technology !== undefined ? updates.technology : node.technology,
      description:
        updates.description !== undefined
          ? updates.description
          : node.description,
      category:
        updates.category !== undefined ? updates.category : node.category,
      type: updates.type !== undefined ? updates.type : node.type,
      position: nextPosition ?? node.position,
      properties:
        updates.properties !== undefined
          ? cloneProperties(updates.properties)
          : node.properties,
    };
  });

  return changed ? { ...document, nodes: nextNodes } : document;
}

/** Update a node's position in the canonical architecture document. */
export function moveNodeInDocument(
  document: ArchitectureDocument,
  nodeId: string,
  position: Position
): ArchitectureDocument {
  if (!isFinitePosition(position)) {
    return document;
  }

  let changed = false;
  const nextNodes = document.nodes.map((node) => {
    if (node.id !== nodeId) return node;
    if (node.position.x === position.x && node.position.y === position.y) {
      return node;
    }
    changed = true;
    return {
      ...node,
      position: { x: position.x, y: position.y },
    };
  });

  return changed ? { ...document, nodes: nextNodes } : document;
}

/** Duplicate an existing node with a new unique ID and offset position. */
export function duplicateNodeInDocument(
  document: ArchitectureDocument,
  nodeId: string
): { document: ArchitectureDocument; duplicatedNode: ArchitectureNode } | null {
  const source = document.nodes.find((node) => node.id === nodeId);
  if (!source) {
    return null;
  }

  const newId = generateUniqueId(
    "node",
    document.nodes.map((node) => node.id)
  );

  const duplicatedNode: ArchitectureNode = {
    ...source,
    id: newId,
    name: `${source.name} (Copy)`,
    position: {
      x: source.position.x + 40,
      y: source.position.y + 40,
    },
    properties: cloneProperties(source.properties),
  };

  return {
    duplicatedNode,
    document: {
      ...document,
      nodes: [...document.nodes, duplicatedNode],
    },
  };
}

/**
 * Remove one or more nodes and consistently remove any incident edges
 * referencing those nodes.
 */
export function deleteNodesFromDocument(
  document: ArchitectureDocument,
  nodeIds: Iterable<string>
): ArchitectureDocument {
  const targetIds = new Set(nodeIds);
  if (targetIds.size === 0) {
    return document;
  }

  const nextNodes = document.nodes.filter((node) => !targetIds.has(node.id));
  if (nextNodes.length === document.nodes.length) {
    return document;
  }

  const nextEdges = document.edges.filter(
    (edge) => !targetIds.has(edge.source) && !targetIds.has(edge.target)
  );

  return {
    ...document,
    nodes: nextNodes,
    edges: nextEdges,
  };
}

/** Add a directed edge between two distinct existing nodes. */
export function addEdgeToDocument(
  document: ArchitectureDocument,
  input: NewEdgeInput
): { document: ArchitectureDocument; createdEdge: ArchitectureEdge } | null {
  if (!input.source || !input.target || input.source === input.target) {
    return null;
  }

  const nodeIds = new Set(document.nodes.map((n) => n.id));
  if (!nodeIds.has(input.source) || !nodeIds.has(input.target)) {
    return null;
  }

  const newId = generateUniqueId(
    "edge",
    document.edges.map((edge) => edge.id)
  );

  const createdEdge: ArchitectureEdge = {
    id: newId,
    source: input.source,
    target: input.target,
    label: input.label ?? "",
    type: input.type ?? "http",
    properties: cloneProperties(input.properties),
  };

  return {
    createdEdge,
    document: {
      ...document,
      edges: [...document.edges, structuredClone(createdEdge)],
    },
  };
}

/** Update label, protocol/type, or custom properties on an existing edge. */
export function updateEdgeInDocument(
  document: ArchitectureDocument,
  edgeId: string,
  updates: UpdateEdgeInput
): ArchitectureDocument {
  let changed = false;
  const nextEdges = document.edges.map((edge) => {
    if (edge.id !== edgeId) return edge;
    changed = true;
    return {
      ...edge,
      label: updates.label !== undefined ? updates.label : edge.label,
      type: updates.type !== undefined ? updates.type : edge.type,
      properties:
        updates.properties !== undefined
          ? cloneProperties(updates.properties)
          : edge.properties,
    };
  });

  return changed ? { ...document, edges: nextEdges } : document;
}

/** Remove one or more edges by ID. */
export function deleteEdgesFromDocument(
  document: ArchitectureDocument,
  edgeIds: Iterable<string>
): ArchitectureDocument {
  const targetIds = new Set(edgeIds);
  if (targetIds.size === 0) {
    return document;
  }

  const nextEdges = document.edges.filter((edge) => !targetIds.has(edge.id));
  if (nextEdges.length === document.edges.length) {
    return document;
  }

  return {
    ...document,
    edges: nextEdges,
  };
}