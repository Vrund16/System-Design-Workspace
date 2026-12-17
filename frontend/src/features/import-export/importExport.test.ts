import { describe, expect, it } from "vitest";

import type { ArchitectureDocument } from "../../types/architecture";
import {
    parseAndValidateArchitectureJson,
    serializeArchitectureJson,
    toSafeFilename,
} from "./documentCodec";

const VALID_DOC: ArchitectureDocument = {
    schema_version: 1,
    nodes: [
        {
            id: "node-001",
            type: "frontend",
            category: "Frontend",
            name: "Web Client",
            technology: "React",
            description: "",
            position: { x: 100, y: 120 },
            properties: { env: "prod" },
        },
        {
            id: "node-002",
            type: "service",
            category: "Compute",
            name: "API Server",
            technology: "FastAPI",
            description: "",
            position: { x: 380, y: 120 },
            properties: {},
        },
    ],
    edges: [
        {
            id: "edge-001",
            source: "node-001",
            target: "node-002",
            label: "HTTPS",
            type: "http",
            properties: {},
        },
    ],
    canvas_settings: {},
};

describe("Architecture JSON import/export codec", () => {
    it("round-trips a valid ArchitectureDocument cleanly", () => {
        const serialized = serializeArchitectureJson(VALID_DOC);
        const parsed = parseAndValidateArchitectureJson(serialized);
        expect(parsed.ok).toBe(true);
        if (parsed.ok) {
            expect(parsed.document).toEqual(VALID_DOC);
        }
    });

    it("rejects malformed JSON, wrong schema_version, duplicate IDs, and dangling edges", () => {
        expect(parseAndValidateArchitectureJson("{bad-json").ok).toBe(false);

        const wrongVersion = parseAndValidateArchitectureJson(
            JSON.stringify({ ...VALID_DOC, schema_version: 2 })
        );
        expect(wrongVersion.ok).toBe(false);

        const dupNodes = parseAndValidateArchitectureJson(
            JSON.stringify({
                ...VALID_DOC,
                nodes: [VALID_DOC.nodes[0], VALID_DOC.nodes[0]],
            })
        );
        expect(dupNodes.ok).toBe(false);

        const danglingEdge = parseAndValidateArchitectureJson(
            JSON.stringify({
                ...VALID_DOC,
                edges: [
                    {
                        id: "edge-001",
                        source: "node-001",
                        target: "node-missing",
                        label: "",
                        type: "http",
                        properties: {},
                    },
                ],
            })
        );
        expect(danglingEdge.ok).toBe(false);
    });

    it("generates safe download filenames", () => {
        expect(toSafeFilename("My Payments System v2!", "json")).toBe(
            "my-payments-system-v2.json"
        );
        expect(toSafeFilename("   ", "png")).toBe("architecture-diagram.png");
    });
});