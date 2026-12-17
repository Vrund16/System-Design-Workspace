import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ValidationDrawer } from "./ValidationDrawer";

describe("ValidationDrawer", () => {
    it("renders findings with evidence and selects affected elements on click", () => {
        const onRunValidation = vi.fn();
        const onSelectElements = vi.fn();

        render(
            <ValidationDrawer
                report={{
                    valid: false,
                    summary: { total: 1, errors: 1, warnings: 0, info: 0 },
                    findings: [
                        {
                            rule_id: "ARCH-003",
                            severity: "error",
                            category: "security",
                            title: "Direct client-to-data connection (Web → DB)",
                            message: "Frontend connects directly to database.",
                            evidence: "Edge 'edge-001' connects node-001 to node-002.",
                            recommendation: "Introduce an API service layer.",
                            affected_node_ids: ["node-001", "node-002"],
                            affected_edge_ids: ["edge-001"],
                        },
                    ],
                }}
                isValidating={false}
                error={null}
                onRunValidation={onRunValidation}
                onSelectElements={onSelectElements}
            />
        );

        expect(screen.getByText("1 errors")).toBeInTheDocument();
        const findingTitle = screen.getByText(
            "Direct client-to-data connection (Web → DB)"
        );
        fireEvent.click(findingTitle);
        expect(onSelectElements).toHaveBeenCalledWith(
            ["node-001", "node-002"],
            ["edge-001"]
        );

        fireEvent.click(
            screen.getByRole("button", { name: "Validate Architecture" })
        );
        expect(onRunValidation).toHaveBeenCalledTimes(1);
    });
});