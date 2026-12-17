import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { WorkspaceShell } from "./WorkspaceShell";

describe("WorkspaceShell", () => {
  it("renders all baseline workspace regions and toggles panels", () => {
    const onNavigateDashboard = vi.fn();

    render(
      <WorkspaceShell
        projectName="Order Service"
        healthState={{
          kind: "ready",
          data: {
            status: "ok",
            service: "Architecture Engineering Workspace API",
            version: "0.1.0",
            environment: "development",
          },
        }}
        onRecheckHealth={vi.fn()}
        onNavigateDashboard={onNavigateDashboard}
      />
    );

    expect(
      screen.getByRole("heading", { name: "Order Service" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("complementary", { name: "Component Catalog" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("main", { name: "Architecture Canvas" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("complementary", { name: "Properties Inspector" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Validation Findings" })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Toggle catalog panel" })
    );
    expect(
      screen.queryByRole("complementary", { name: "Component Catalog" })
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Toggle properties panel" })
    );
    expect(
      screen.queryByRole("complementary", { name: "Properties Inspector" })
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Close validation drawer" })
    );
    expect(
      screen.queryByRole("region", { name: "Validation Findings" })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /dashboard/i }));
    expect(onNavigateDashboard).toHaveBeenCalledTimes(1);
  });

  it("displays dynamic preset count and switches to Smart Advisor tab", () => {
    render(
      <WorkspaceShell
        projectName="Order Service"
        presetCount={8}
        onOpenPresets={vi.fn()}
        advisorBadgeLabel="2"
        advisorSlot={<div>Advisor findings list</div>}
        healthState={{
          kind: "ready",
          data: {
            status: "ok",
            service: "Architecture Engineering Workspace API",
            version: "0.1.0",
            environment: "development",
          },
        }}
        onRecheckHealth={vi.fn()}
        onNavigateDashboard={vi.fn()}
      />
    );

    expect(screen.getByText("8 presets")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /smart advisor/i }));
    expect(screen.getByText("Advisor findings list")).toBeInTheDocument();
  });
});
