import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ArchitectureDocument } from "../../types/architecture";
import {
    addEdgeToDocument,
    deleteEdgesFromDocument,
    updateEdgeInDocument,
    updateNodeInDocument,
} from "../architecture";
import { PropertiesPanel } from "./PropertiesPanel";

const BASE_DOC: ArchitectureDocument = {
    schema_version: 1,
    nodes: [
        {
            id: "node-001",
            type: "application",
            category: "Compute",
            name: "Web App",
            technology: "React",
            description: "",
            position: { x: 100, y: 100 },
            properties: {},
        },
        {
            id: "node-002",
            type: "service",
            category: "Compute",
            name: "API Server",
            technology: "FastAPI",
            description: "",
            position: { x: 400, y: 100 },
            properties: {},
        },
    ],
    edges: [],
    canvas_settings: {},
};

describe("Edge and Node model operations", () => {
    it("creates, updates, and deletes directed edges with invariants", () => {
        // Rejects self-loop and unknown target
        expect(
            addEdgeToDocument(BASE_DOC, { source: "node-001", target: "node-001" })
        ).toBeNull();
        expect(
            addEdgeToDocument(BASE_DOC, { source: "node-001", target: "missing" })
        ).toBeNull();

        const added = addEdgeToDocument(BASE_DOC, {
            source: "node-001",
            target: "node-002",
            label: "HTTPS",
            type: "http",
        });
        expect(added).not.toBeNull();
        expect(added!.createdEdge.id).toBe("edge-001");

        const updated = updateEdgeInDocument(added!.document, "edge-001", {
            label: "REST JSON",
            properties: { auth: "Bearer" },
        });
        expect(updated.edges[0].label).toBe("REST JSON");
        expect(updated.edges[0].properties).toEqual({ auth: "Bearer" });

        const deleted = deleteEdgesFromDocument(updated, ["edge-001"]);
        expect(deleted.edges).toHaveLength(0);
    });

    it("updates node fields and custom properties immutably", () => {
        const updated = updateNodeInDocument(BASE_DOC, "node-001", {
            name: "Customer Portal",
            technology: "Next.js",
            position: { x: 245.6, y: 180 },
            properties: { replicas: "2" },
        });
        expect(updated.nodes[0].name).toBe("Customer Portal");
        expect(updated.nodes[0].position).toEqual({ x: 246, y: 180 });
        expect(updated.nodes[0].properties).toEqual({ replicas: "2" });
        expect(BASE_DOC.nodes[0].name).toBe("Web App");
        expect(BASE_DOC.nodes[0].position).toEqual({ x: 100, y: 100 });
    });
});

describe("PropertiesPanel", () => {
    it("edits selected node properties and custom key-value entries", () => {
        const onUpdateNode = vi.fn();
        render(
            <PropertiesPanel
                selectedNode={BASE_DOC.nodes[0]}
                selectedEdge={null}
                nodesById={new Map(BASE_DOC.nodes.map((n) => [n.id, n]))}
                multiSelectionCount={1}
                onUpdateNode={onUpdateNode}
                onDeleteNode={vi.fn()}
                onUpdateEdge={vi.fn()}
                onDeleteEdge={vi.fn()}
            />
        );

        fireEvent.change(screen.getByLabelText("Name"), {
            target: { value: "Admin Portal" },
        });
        expect(onUpdateNode).toHaveBeenCalledWith("node-001", {
            name: "Admin Portal",
        });

        fireEvent.change(screen.getByLabelText("New property key"), {
            target: { value: "port" },
        });
        fireEvent.change(screen.getByLabelText("New property value"), {
            target: { value: "3000" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Add Property" }));
        expect(onUpdateNode).toHaveBeenCalledWith("node-001", {
            properties: { port: "3000" },
        });
    });

    it("edits canvas X and Y coordinates and syncs with external position or selection changes", () => {
        const onUpdateNode = vi.fn();
        const nodesById = new Map(BASE_DOC.nodes.map((n) => [n.id, n]));

        const { rerender } = render(
            <PropertiesPanel
                selectedNode={BASE_DOC.nodes[0]}
                selectedEdge={null}
                nodesById={nodesById}
                multiSelectionCount={1}
                onUpdateNode={onUpdateNode}
                onDeleteNode={vi.fn()}
                onUpdateEdge={vi.fn()}
                onDeleteEdge={vi.fn()}
            />
        );

        const xInput = screen.getByLabelText("X") as HTMLInputElement;
        const yInput = screen.getByLabelText("Y") as HTMLInputElement;
        expect(xInput.type).toBe("number");
        expect(xInput.step).toBe("10");
        expect(xInput.value).toBe("100");
        expect(yInput.value).toBe("100");

        // Editing X commits updated position immediately
        fireEvent.focus(xInput);
        fireEvent.change(xInput, { target: { value: "260" } });
        expect(onUpdateNode).toHaveBeenCalledWith("node-001", {
            position: { x: 260, y: 100 },
        });

        // External canvas drag updates X and Y inputs once not focused
        fireEvent.blur(xInput);
        rerender(
            <PropertiesPanel
                selectedNode={{
                    ...BASE_DOC.nodes[0],
                    position: { x: 380, y: 240 },
                }}
                selectedEdge={null}
                nodesById={nodesById}
                multiSelectionCount={1}
                onUpdateNode={onUpdateNode}
                onDeleteNode={vi.fn()}
                onUpdateEdge={vi.fn()}
                onDeleteEdge={vi.fn()}
            />
        );
        expect((screen.getByLabelText("X") as HTMLInputElement).value).toBe("380");
        expect((screen.getByLabelText("Y") as HTMLInputElement).value).toBe("240");

        // Switching selected node resets X and Y to the new node's coordinates
        rerender(
            <PropertiesPanel
                selectedNode={BASE_DOC.nodes[1]}
                selectedEdge={null}
                nodesById={nodesById}
                multiSelectionCount={1}
                onUpdateNode={onUpdateNode}
                onDeleteNode={vi.fn()}
                onUpdateEdge={vi.fn()}
                onDeleteEdge={vi.fn()}
            />
        );
        expect((screen.getByLabelText("X") as HTMLInputElement).value).toBe("400");
        expect((screen.getByLabelText("Y") as HTMLInputElement).value).toBe("100");
    });

    it("edits selected edge label and protocol type", () => {
        const onUpdateEdge = vi.fn();
        render(
            <PropertiesPanel
                selectedNode={null}
                selectedEdge={{
                    id: "edge-001",
                    source: "node-001",
                    target: "node-002",
                    label: "HTTPS",
                    type: "http",
                    properties: {},
                }}
                nodesById={new Map(BASE_DOC.nodes.map((n) => [n.id, n]))}
                multiSelectionCount={1}
                onUpdateNode={vi.fn()}
                onDeleteNode={vi.fn()}
                onUpdateEdge={onUpdateEdge}
                onDeleteEdge={vi.fn()}
            />
        );

        expect(screen.getByText("Web App → API Server")).toBeInTheDocument();
        fireEvent.change(screen.getByLabelText("Label"), {
            target: { value: "gRPC Stream" },
        });
        expect(onUpdateEdge).toHaveBeenCalledWith("edge-001", {
            label: "gRPC Stream",
        });
    });
});