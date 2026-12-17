import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DashboardPage } from "./DashboardPage";

describe("DashboardPage", () => {
  it("shows loading, error retry, and empty states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <DashboardPage projects={[]} isLoading={true} onRetry={onRetry} />
    );

    expect(
      screen.getByText(/loading your workspace projects/i)
    ).toBeInTheDocument();

    rerender(
      <DashboardPage
        projects={[]}
        isLoading={false}
        error="Backend unreachable"
        onRetry={onRetry}
      />
    );

    expect(screen.getByText(/failed to load projects/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(<DashboardPage projects={[]} isLoading={false} error={null} />);

    expect(
      screen.getByText(/no architecture projects yet/i)
    ).toBeInTheDocument();
  });

  it("creates a new project via the modal dialog", async () => {
    const onCreateProject = vi.fn().mockResolvedValue(undefined);

    render(
      <DashboardPage
        projects={[]}
        isLoading={false}
        onCreateProject={onCreateProject}
      />
    );

    fireEvent.click(screen.getAllByRole("button", { name: /new project/i })[0]);

    const nameInput = screen.getByPlaceholderText(/global payment gateway/i);
    const descInput = screen.getByPlaceholderText(/optional system overview/i);

    fireEvent.change(nameInput, {
      target: { value: "Billing Service" },
    });
    fireEvent.change(descInput, {
      target: { value: "Core invoicing" },
    });

    const form = nameInput.closest("form")!;
    fireEvent.click(within(form).getByRole("button", { name: /create project/i }));

    await waitFor(() => {
      expect(onCreateProject).toHaveBeenCalledWith(
        "Billing Service",
        "Core invoicing"
      );
    });
  });

  it("supports opening, renaming, and deleting a project", async () => {
    const initialSummary = {
      id: "proj-1",
      name: "Core API",
      description: "Backend gateway",
      node_count: 2,
      edge_count: 1,
      created_at: "2026-11-29T00:00:00Z",
      updated_at: "2026-11-29T00:00:00Z",
    };

    const onOpenProject = vi.fn();
    const onRenameProject = vi.fn().mockResolvedValue(undefined);
    const onDeleteProject = vi.fn().mockResolvedValue(undefined);

    vi.spyOn(window, "prompt").mockReturnValue("Core API v2");
    vi.spyOn(window, "confirm").mockReturnValue(true);

    render(
      <DashboardPage
        projects={[initialSummary]}
        isLoading={false}
        onOpenProject={onOpenProject}
        onRenameProject={onRenameProject}
        onDeleteProject={onDeleteProject}
      />
    );

    expect(screen.getByText("Core API")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^open$/i }));
    expect(onOpenProject).toHaveBeenCalledWith("proj-1");

    fireEvent.click(screen.getByRole("button", { name: /^rename$/i }));
    await waitFor(() => {
      expect(onRenameProject).toHaveBeenCalledWith("proj-1", "Core API v2");
    });

    fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));
    await waitFor(() => {
      expect(onDeleteProject).toHaveBeenCalledWith("proj-1");
    });
  });
});