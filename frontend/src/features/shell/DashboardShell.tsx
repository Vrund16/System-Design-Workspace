import { FolderKanban, Layers, LayoutGrid, Plus } from "lucide-react";
import type { ReactNode } from "react";

import {
  Button,
  EmptyState,
  ErrorState,
  Panel,
  PanelBody,
  PanelHeader,
} from "../../components/ui";
import {
  BackendStatusPill,
  type HealthLoadState,
} from "./BackendStatusPill";

export interface DashboardShellProps {
  healthState: HealthLoadState;
  onRecheckHealth: () => void;
  onOpenWorkspaceShell?: () => void;
  onCreateProject?: () => void;
  projectListSlot?: ReactNode;
  headerBadge?: ReactNode;
}

export function DashboardShell({
  healthState,
  onRecheckHealth,
  onOpenWorkspaceShell,
  onCreateProject,
  projectListSlot,
  headerBadge,
}: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-white">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <span className="text-sm font-semibold tracking-tight text-slate-900">
                Architecture Engineering Workspace
              </span>
              <span className="ml-2 text-xs text-slate-500">Dashboard</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <BackendStatusPill
              healthState={healthState}
              onRecheck={onRecheckHealth}
            />
            {onOpenWorkspaceShell ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={onOpenWorkspaceShell}
                leftIcon={
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                }
              >
                Open Workspace Shell
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {healthState.kind === "error" ? (
          <ErrorState
            title="Backend connection unavailable"
            message={healthState.message}
            onRetry={onRecheckHealth}
            retryLabel="Recheck API"
          />
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Projects
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Create, organize, and validate software architecture designs.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {headerBadge}
            <Button
              variant="primary"
              disabled={!onCreateProject}
              onClick={onCreateProject}
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              New Project
            </Button>
          </div>
        </div>

        <Panel>
          <PanelHeader
            title="Architecture Projects"
            subtitle="Ordered by most recently updated"
          />
          <PanelBody>
            {projectListSlot ?? (
              <EmptyState
                icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
                title="Project dashboard shell ready"
                description="This region will list your saved architecture projects ordered by most recently updated."
              />
            )}
          </PanelBody>
        </Panel>
      </main>
    </div>
  );
}
