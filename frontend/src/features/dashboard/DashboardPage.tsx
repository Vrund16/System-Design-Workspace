import {
  Edit3,
  FolderOpen,
  Layers,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

import type { ProjectSummary } from "../../api/projects";
import {
  Badge,
  Button,
  ComponentSymbolBadge,
  ErrorState,
} from "../../components/ui";

export interface DashboardPageProps {
  projects?: ProjectSummary[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onCreateProject?: (name: string, description: string) => Promise<void>;
  onOpenProject?: (projectId: string) => void;
  onRenameProject?: (projectId: string, newName: string) => Promise<void>;
  onDeleteProject?: (projectId: string) => Promise<void>;
}

export function DashboardPage({
  projects = [],
  isLoading = false,
  error = null,
  onRetry,
  onCreateProject,
  onOpenProject,
  onRenameProject,
  onDeleteProject,
}: DashboardPageProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const safeProjects = Array.isArray(projects) ? projects : [];

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return safeProjects;
    return safeProjects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description ?? "").toLowerCase().includes(q)
    );
  }, [safeProjects, searchQuery]);

  const handleOpenProj = (projectId: string) => {
    if (typeof onOpenProject === "function") {
      onOpenProject(projectId);
    } else {
      window.location.hash = `#project=${encodeURIComponent(projectId)}`;
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !onCreateProject) return;
    setIsSubmitting(true);
    try {
      await onCreateProject(newName.trim(), newDesc.trim());
      setNewName("");
      setNewDesc("");
      setIsCreateOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl px-3 py-5 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-start justify-between gap-3 sm:items-center sm:gap-4">
          <div className="flex min-w-0 items-start gap-3 sm:gap-3.5">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600 shadow-2xs sm:h-11 sm:w-11">
              <Layers className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-2xl">
                Software Architecture Projects
              </h1>
              <p className="mt-0.5 text-xs text-slate-600 sm:mt-1 sm:text-sm">
                Design distributed systems, model traffic &amp; resilience, and export architecture blueprints.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              New Project
            </Button>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:mt-8 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 sm:pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Architecture Workspace
                </h2>
                <Badge tone="neutral">{safeProjects.length}</Badge>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
                Ordered by most recently updated &bull; Private to this browser workspace
              </p>
            </div>

            {safeProjects.length > 0 ? (
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter projects..."
                  className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none"
                />
              </div>
            ) : null}
          </div>

          {error ? (
            <div className="mt-4">
              <ErrorState
                title="Failed to load projects"
                message={error}
                onRetry={onRetry}
              />
            </div>
          ) : isLoading ? (
            <div className="py-10 text-center text-xs text-slate-500 sm:py-12 sm:text-sm">
              Loading your workspace projects...
            </div>
          ) : safeProjects.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center sm:mt-6 sm:p-10">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs sm:h-11 sm:w-11">
                <Layers className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                No architecture projects yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Create your first architecture project to design systems, simulate load, and export blueprints.
              </p>
              <div className="mt-4 flex justify-center gap-2.5">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setIsCreateOpen(true)}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  New Project
                </Button>
              </div>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No projects match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <div className="mt-4 space-y-2.5 sm:space-y-3">
              {filteredProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="group flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-all hover:border-blue-300 hover:shadow-xs sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-3.5">
                    <ComponentSymbolBadge
                      categoryOrKind="architecture"
                      name={proj.name}
                      tech={proj.description}
                      size="lg"
                      className="mt-0.5 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenProj(proj.id)}
                          className="truncate text-left text-sm font-bold text-slate-900 transition-colors group-hover:text-blue-700"
                        >
                          {proj.name}
                        </button>
                        <Badge tone="neutral">{proj.node_count} nodes</Badge>
                        <Badge tone="neutral">{proj.edge_count} edges</Badge>
                      </div>
                      {proj.description ? (
                        <p className="mt-1 line-clamp-1 text-xs text-slate-600">
                          {proj.description}
                        </p>
                      ) : null}
                      <p className="mt-1 text-[11px] text-slate-400">
                        Updated{" "}
                        {new Date(proj.updated_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 sm:border-t-0 sm:pt-0 sm:gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => handleOpenProj(proj.id)}
                      leftIcon={<FolderOpen className="h-3.5 w-3.5" />}
                    >
                      Open
                    </Button>
                    {onRenameProject ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          const next = window.prompt(
                            "Rename project:",
                            proj.name
                          );
                          if (next && next.trim() && next !== proj.name) {
                            void onRenameProject(proj.id, next.trim());
                          }
                        }}
                        leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                      >
                        Rename
                      </Button>
                    ) : null}
                    {onDeleteProject ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Delete "${proj.name}" permanently?`
                            )
                          ) {
                            void onDeleteProject(proj.id);
                          }
                        }}
                        leftIcon={
                          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                        }
                      >
                        Delete
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {isCreateOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[1px]">
          <form
            onSubmit={(e) => void handleCreateSubmit(e)}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-5"
          >
            <div className="flex items-center gap-2.5">
              <ComponentSymbolBadge
                categoryOrKind="architecture"
                name={newName || "System"}
                size="md"
              />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Create Software Architecture Project
                </h2>
                <p className="text-[11px] text-slate-500">
                  Start with an interactive system design canvas
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Project Name *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. Global Payment Gateway"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Description
              </label>
              <textarea
                rows={2}
                placeholder="Optional system overview..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 p-2.5 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                size="sm"
                type="button"
                onClick={() => setIsCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                loading={isSubmitting}
              >
                Create Project
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
