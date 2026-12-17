import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import * as catalogApi from "../../api/catalog";
import { CatalogPanel } from "./CatalogPanel";

const MOCK_TEMPLATES: catalogApi.CatalogTemplate[] = [
    {
        id: "backend-service",
        type: "service",
        category: "Compute",
        name: "Backend Service",
        technology: "FastAPI",
        description: "A backend REST or gRPC service handling business logic.",
        icon: "⚙️",
    },
    {
        id: "relational-database",
        type: "database",
        category: "Data",
        name: "Relational Database",
        technology: "PostgreSQL",
        description: "A SQL database for structured, relational data.",
        icon: "🗄️",
    },
];

describe("CatalogPanel", () => {
    it("renders templates, filters by category and search, and triggers onAddTemplate", async () => {
        vi.spyOn(catalogApi, "listCatalogTemplates").mockResolvedValue(
            MOCK_TEMPLATES
        );
        const onAdd = vi.fn();

        render(<CatalogPanel onAddTemplate={onAdd} />);

        await waitFor(() => {
            expect(screen.getByText("Backend Service")).toBeInTheDocument();
        });
        expect(screen.getByText("Relational Database")).toBeInTheDocument();

        // Filter by category tab
        fireEvent.click(screen.getByRole("tab", { name: "Data" }));
        expect(screen.queryByText("Backend Service")).not.toBeInTheDocument();
        expect(screen.getByText("Relational Database")).toBeInTheDocument();

        // Reset to All and search by technology
        fireEvent.click(screen.getByRole("tab", { name: "All" }));
        fireEvent.change(screen.getByLabelText("Search catalog"), {
            target: { value: "FastAPI" },
        });
        expect(screen.getByText("Backend Service")).toBeInTheDocument();
        expect(screen.queryByText("Relational Database")).not.toBeInTheDocument();

        // Add template to canvas
        fireEvent.click(
            screen.getByRole("button", { name: "Add Backend Service to canvas" })
        );
        expect(onAdd).toHaveBeenCalledTimes(1);
        expect(onAdd).toHaveBeenCalledWith(MOCK_TEMPLATES[0]);
    });

    it("shows error state and retries when catalog fetch fails", async () => {
        const spy = vi
            .spyOn(catalogApi, "listCatalogTemplates")
            .mockRejectedValueOnce(new Error("Network error"))
            .mockResolvedValueOnce(MOCK_TEMPLATES);

        render(<CatalogPanel onAddTemplate={vi.fn()} />);

        await waitFor(() => {
            expect(screen.getByText("Catalog unavailable")).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole("button", { name: "Retry" }));
        await waitFor(() => {
            expect(screen.getByText("Backend Service")).toBeInTheDocument();
        });
        expect(spy).toHaveBeenCalledTimes(2);
    });
});