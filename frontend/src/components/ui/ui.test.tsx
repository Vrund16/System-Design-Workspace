import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
} from "./index";

describe("UI design primitives", () => {
  it("renders Button loading and disabled states", () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>
    );

    const button = screen.getByRole("button", { name: /save/i });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("associates Input label, hint, and error accessibly", () => {
    render(
      <Input
        label="Project name"
        hint="Enter a descriptive name"
        error="Name is required"
      />
    );

    const input = screen.getByLabelText("Project name");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Name is required")).toBeInTheDocument();
    expect(
      screen.queryByText("Enter a descriptive name")
    ).not.toBeInTheDocument();
  });

  it("renders loading, empty, and retryable error feedback states", () => {
    const onRetry = vi.fn();
    render(
      <div>
        <LoadingState message="Loading projects..." />
        <EmptyState title="No projects" description="Create your first project." />
        <ErrorState message="Server unreachable" onRetry={onRetry} />
      </div>
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading projects...");
    expect(screen.getByText("No projects")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Server unreachable");

    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("handles ConfirmDialog confirm, cancel button, and Escape key", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConfirmDialog
        open
        destructive
        title="Delete project?"
        description="This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    expect(screen.getByRole("dialog")).toHaveAccessibleName("Delete project?");

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
