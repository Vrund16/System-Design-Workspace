import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as catalogApi from "../api/catalog";
import * as healthApi from "../api/health";
import * as projectsApi from "../api/projects";
import App from "./App";

// Isolate App-level integration tests from React Flow internals.
// Canvas rendering and canvas operations are tested separately in
// operations.test.ts, adapter.test.ts, and WorkspacePage tests.
vi.mock("../features/canvas", () => ({
  ArchitectureCanvas: ({ onAddStarterNode }: { onAddStarterNode?: () => void }) => (
    <div data-testid="architecture-canvas">
      {onAddStarterNode ? (
        <button onClick={onAddStarterNode}>Add Sample Component</button>
      ) : null}
    </div>
  ),
}));

const MOCK_PROJECT = {
  id: "proj-canvas",
  name: "Event Mesh",
  description: "Async events",
  architecture_json: {
    schema_version: 1 as const,
    nodes: [],
    edges: [],
    canvas_settings: {},
  },
  created_at: "2026-11-29T00:00:00Z",
  updated_at: "2026-11-29T00:00:00Z",
};

describe("App canvas workflow", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(catalogApi, "listCatalogTemplates").mockResolvedValue([]);
  });

  it("opens project, shows Saved badge, and navigates back cleanly when no edits made", async () => {
    vi.spyOn(healthApi, "fetchHealth").mockResolvedValue({
      status: "ok",
      service: "Architecture Engineering Workspace API",
      version: "0.1.0",
      environment: "development",
    });
    vi.spyOn(projectsApi, "listProjects").mockResolvedValue([
      {
        id: "proj-canvas",
        name: "Event Mesh",
        description: "Async events",
        node_count: 0,
        edge_count: 0,
        created_at: "2026-11-29T00:00:00Z",
        updated_at: "2026-11-29T00:00:00Z",
      },
    ]);
    vi.spyOn(projectsApi, "getProject").mockResolvedValue(MOCK_PROJECT);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("Event Mesh")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^open$/i }));

    await waitFor(() => {
      expect(screen.getByTestId("architecture-canvas")).toBeInTheDocument();
    });

    // Shows "Saved" badge — no unsaved changes yet
    expect(screen.getByText("Saved")).toBeInTheDocument();

    // Navigate back without edits — no confirm dialog shown
    fireEvent.click(screen.getByRole("button", { name: /dashboard/i }));
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Projects" })
      ).toBeInTheDocument();
    });
  });

  it("shows Unsaved changes badge and confirm dialog on back with dirty state", async () => {
    vi.spyOn(healthApi, "fetchHealth").mockResolvedValue({
      status: "ok",
      service: "Architecture Engineering Workspace API",
      version: "0.1.0",
      environment: "development",
    });
    vi.spyOn(projectsApi, "listProjects").mockResolvedValue([
      {
        id: "proj-canvas",
        name: "Event Mesh",
        description: "Async events",
        node_count: 0,
        edge_count: 0,
        created_at: "2026-11-29T00:00:00Z",
        updated_at: "2026-11-29T00:00:00Z",
      },
    ]);
    vi.spyOn(projectsApi, "getProject").mockResolvedValue(MOCK_PROJECT);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("Event Mesh")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^open$/i }));

    await waitFor(() => {
      expect(screen.getByTestId("architecture-canvas")).toBeInTheDocument();
    });

    // Add a sample node to make the state dirty
    fireEvent.click(screen.getByRole("button", { name: /add sample component/i }));
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();

    // Navigate back — confirm dialog should appear
    fireEvent.click(screen.getByRole("button", { name: /dashboard/i }));
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Discard unsaved changes?");

    // Cancel keeps user in workspace
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(screen.getByTestId("architecture-canvas")).toBeInTheDocument();

    // Confirm discards and navigates to dashboard
    fireEvent.click(screen.getByRole("button", { name: /dashboard/i }));
    fireEvent.click(screen.getByRole("button", { name: /discard changes/i }));
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Projects" })
      ).toBeInTheDocument();
    });
  });
});