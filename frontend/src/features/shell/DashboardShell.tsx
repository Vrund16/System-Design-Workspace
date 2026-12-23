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
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-900 text-white">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 truncate">
              <span className="text-sm font-semibold tracking-tight text-slate-900 sm:hidden">
                AEW
              </span>
              <span className="hidden text-sm font-semibold tracking-tight text-slate-900 sm:inline">
                Architecture Engineering Workspace
              </span>
              <span className="ml-2 hidden text-xs text-slate-500 md:inline">
                Dashboard
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <BackendStatusPill
              healthState={healthState}
              onRecheck={onRecheckHealth}
            />
            {onOpenWorkspaceShell ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={onOpenWorkspaceShell}
                className="shrink-0 whitespace-nowrap"
                leftIcon={
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                }
              >
                <span className="hidden sm:inline">Open Workspace Shell</span>
                <span className="sm:hidden">Workspace</span>
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        {healthState.kind === "error" ? (
          <ErrorState
            title="Backend connection unavailable"
            message={healthState.message}
            onRetry={onRecheckHealth}
            retryLabel="Recheck API"
          />
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
              Projects
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 sm:mt-1 sm:text-sm">
              Create, organize, and validate software architecture designs.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {headerBadge}
            <Button
              variant="primary"
              size="sm"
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
