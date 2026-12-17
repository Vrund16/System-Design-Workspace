import { describe, expect, it } from "vitest";

import type { ArchitectureDocument } from "../../types/architecture";
import {
  addNodeToDocument,
  deleteNodesFromDocument,
  duplicateNodeInDocument,
  generateUniqueId,
  isFinitePosition,
  moveNodeInDocument,
} from "./operations";

const EMPTY_DOC: ArchitectureDocument = {
  schema_version: 1,
  nodes: [],
  edges: [],
  canvas_settings: {},
};

describe("isFinitePosition", () => {
  it("returns true for valid finite numbers", () => {
    expect(isFinitePosition({ x: 0, y: 0 })).toBe(true);
    expect(isFinitePosition({ x: -120, y: 999 })).toBe(true);
  });

  it("returns false for Infinity and NaN", () => {
    expect(isFinitePosition({ x: Infinity, y: 0 })).toBe(false);
    expect(isFinitePosition({ x: 0, y: NaN })).toBe(false);
  });
});

describe("generateUniqueId", () => {
  it("generates non-colliding IDs", () => {
    const existing = new Set(["node-001"]);
    const id1 = generateUniqueId("node", existing);
    expect(id1).not.toBe("node-001");
    existing.add(id1);
    const id2 = generateUniqueId("node", existing);
    expect(id2).not.toBe(id1);
  });
});

describe("addNodeToDocument", () => {
  it("appends a node with a unique ID and finite position", () => {
    const { document, createdNode } = addNodeToDocument(EMPTY_DOC, {
      type: "backend",
      category: "backend",
      name: "Order Service",
      technology: "FastAPI",
      position: { x: 100, y: 200 },
    });

    expect(document.nodes).toHaveLength(1);
    expect(createdNode.id).toBeTruthy();
    expect(createdNode.name).toBe("Order Service");
    expect(createdNode.position).toEqual({ x: 100, y: 200 });
    expect(document.edges).toHaveLength(0);
  });

  it("falls back to safe position for non-finite input", () => {
    const { createdNode } = addNodeToDocument(EMPTY_DOC, {
      type: "backend",
      category: "backend",
      name: "X",
      position: { x: NaN, y: Infinity },
    });
    expect(isFinitePosition(createdNode.position)).toBe(true);
  });

  it("isolates properties so mutations do not corrupt the document", () => {
    const props: Record<string, unknown> = { port: 8080 };
    const { document, createdNode } = addNodeToDocument(EMPTY_DOC, {
      type: "backend",
      category: "backend",
      name: "X",
      position: { x: 0, y: 0 },
      properties: props,
    });
    createdNode.properties["port"] = 9999;
    expect(document.nodes[0].properties["port"]).toBe(8080);
  });
});

describe("moveNodeInDocument", () => {
  it("updates a node position and returns a new reference", () => {
    const { document: withNode } = addNodeToDocument(EMPTY_DOC, {
      type: "backend",
      category: "backend",
      name: "X",
      position: { x: 0, y: 0 },
    });
    const nodeId = withNode.nodes[0].id;
    const moved = moveNodeInDocument(withNode, nodeId, { x: 50, y: 75 });
    expect(moved).not.toBe(withNode);
    expect(moved.nodes[0].position).toEqual({ x: 50, y: 75 });
  });

  it("returns the same reference when nothing changes", () => {
    const { document: withNode } = addNodeToDocument(EMPTY_DOC, {
      type: "backend",
      category: "backend",
      name: "X",
      position: { x: 0, y: 0 },
    });
    const nodeId = withNode.nodes[0].id;
    const same = moveNodeInDocument(withNode, nodeId, { x: 0, y: 0 });
    expect(same).toBe(withNode);
  });

  it("ignores non-finite positions", () => {
    const { document: withNode } = addNodeToDocument(EMPTY_DOC, {
      type: "backend",
      category: "backend",
      name: "X",
      position: { x: 10, y: 20 },
    });
    const nodeId = withNode.nodes[0].id;
    const unchanged = moveNodeInDocument(withNode, nodeId, { x: NaN, y: 0 });
    expect(unchanged).toBe(withNode);
  });
});

describe("duplicateNodeInDocument", () => {
  it("creates a copy with unique ID, offset position, and name suffix", () => {
    const { document: withNode } = addNodeToDocument(EMPTY_DOC, {
      type: "backend",
      category: "backend",
      name: "Order Service",
      position: { x: 100, y: 100 },
    });
    const nodeId = withNode.nodes[0].id;
    const result = duplicateNodeInDocument(withNode, nodeId);
    expect(result).not.toBeNull();
    expect(result!.document.nodes).toHaveLength(2);
    expect(result!.duplicatedNode.id).not.toBe(nodeId);
    expect(result!.duplicatedNode.name).toBe("Order Service (Copy)");
    expect(result!.duplicatedNode.position.x).toBe(140);
    expect(result!.duplicatedNode.position.y).toBe(140);
  });

  it("returns null for a missing node ID", () => {
    expect(duplicateNodeInDocument(EMPTY_DOC, "ghost")).toBeNull();
  });
});

describe("deleteNodesFromDocument", () => {
  it("removes the target node and its incident edges", () => {
    let doc = EMPTY_DOC;
    const r1 = addNodeToDocument(doc, {
      type: "backend",
      category: "backend",
      name: "A",
      position: { x: 0, y: 0 },
    });
    doc = r1.document;
    const r2 = addNodeToDocument(doc, {
      type: "backend",
      category: "backend",
      name: "B",
      position: { x: 200, y: 0 },
    });
    doc = r2.document;
    const idA = r1.createdNode.id;
    const idB = r2.createdNode.id;

    // Add a manual edge between A and B
    doc = {
      ...doc,
      edges: [
        {
          id: "edge-001",
          source: idA,
          target: idB,
          label: "",
          type: "default",
          properties: {},
        },
      ],
    };

    const result = deleteNodesFromDocument(doc, [idA]);
    expect(result.nodes.map((n) => n.id)).toEqual([idB]);
    expect(result.edges).toHaveLength(0);
  });

  it("returns the same reference for an empty nodeIds iterable", () => {
    const same = deleteNodesFromDocument(EMPTY_DOC, []);
    expect(same).toBe(EMPTY_DOC);
  });
});
