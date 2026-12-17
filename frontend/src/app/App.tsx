import { Layers, WifiOff } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { getApiErrorMessage } from "../api/client";
import { fetchHealth } from "../api/health";
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
  type ProjectDetail,
  type ProjectSummary,
} from "../api/projects";
import {
  Badge,
  DashboardSkeleton,
  StatusRecoveryScreen,
  WorkspaceSkeleton,
  type RecoveryVariant,
} from "../components/ui";
import { DashboardPage } from "../features/dashboard";
import { WorkspacePage, type WorkspacePageProps } from "../features/workspace";

type HealthLoadState = WorkspacePageProps["healthState"];

type AppRoute =
  | { view: "dashboard" }
  | { view: "workspace"; projectId: string };

function parseHashRoute(hash: string): AppRoute {
  const cleaned = hash.replace(/^#/, "").trim();
  if (cleaned.startsWith("project=")) {
    const id = decodeURIComponent(cleaned.slice("project=".length));
    if (id) return { view: "workspace", projectId: id };
  }
  return { view: "dashboard" };
}

function navigateToHash(nextHash: string) {
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  }
}

function inferRecoveryVariant(
  message: string | null,
  isOffline: boolean
): RecoveryVariant {
  if (isOffline) return "offline";
  const lower = (message ?? "").toLowerCase();
  if (lower.includes("not found") || lower.includes("404")) return "404";
  return "500";
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseHashRoute(window.location.hash)
  );
  const [isOffline, setIsOffline] = useState<boolean>(
    () => typeof navigator !== "undefined" && navigator.onLine === false
  );
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [activeProject, setActiveProject] = useState<ProjectDetail | null>(
    null
  );
  const [isLoadingProject, setIsLoadingProject] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);

  const [healthState, setHealthState] = useState<HealthLoadState>({
    kind: "loading",
  });

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);

    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const refreshHealth = useCallback(async () => {
    setHealthState({ kind: "loading" });
    try {
      const data = await fetchHealth();
      setHealthState({
        kind: "ready",
        data,
      });
    } catch (err) {
      setHealthState({
        kind: "error",
        message: getApiErrorMessage(err, "Backend offline"),
      } as Extract<HealthLoadState, { kind: "error" }>);
    }
  }, []);

  const loadProjectsList = useCallback(async () => {
    setIsLoadingList(true);
    setListError(null);
    try {
      const items = await listProjects();
      setProjects(Array.isArray(items) ? items : []);
    } catch (err) {
      setListError(getApiErrorMessage(err, "Unable to load projects."));
      setProjects([]);
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
    void loadProjectsList();
  }, [refreshHealth, loadProjectsList]);

  const loadWorkspaceProject = useCallback((projectId: string) => {
    let cancelled = false;
    setIsLoadingProject(true);
    setProjectError(null);

    getProject(projectId)
      .then((detail) => {
        if (cancelled) return;
        setActiveProject(detail);
      })
      .catch((err) => {
        if (!cancelled) {
          setProjectError(getApiErrorMessage(err, "Failed to open project."));
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingProject(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (route.view !== "workspace") {
      setActiveProject(null);
      setProjectError(null);
      return;
    }

    if (activeProject && activeProject.id === route.projectId) {
      return;
    }

    return loadWorkspaceProject(route.projectId);
  }, [route, activeProject, loadWorkspaceProject]);

  const handleCreateProject = useCallback(
    async (name: string, description: string) => {
      const created = await createProject({ name, description });
      setActiveProject(created);
      navigateToHash(`#project=${created.id}`);
      void loadProjectsList();
    },
    [loadProjectsList]
  );

  const handleRenameProject = useCallback(
    async (projectId: string, newName: string) => {
      await updateProject(projectId, { name: newName });
      await loadProjectsList();
    },
    [loadProjectsList]
  );

  const handleDeleteProject = useCallback(
    async (projectId: string) => {
      await deleteProject(projectId);
      await loadProjectsList();
    },
    [loadProjectsList]
  );

  if (route.view === "workspace") {
    if (isLoadingProject) {
      return <WorkspaceSkeleton />;
    }

    if (projectError || !activeProject) {
      const variant = inferRecoveryVariant(projectError, isOffline);
      return (
        <div className="min-h-svh-safe bg-slate-50">
          <StatusRecoveryScreen
            variant={variant}
            message={projectError ?? undefined}
            onPrimaryAction={() => navigateToHash("#")}
            primaryLabel="Back to Projects"
            onSecondaryAction={() => loadWorkspaceProject(route.projectId)}
            secondaryLabel="Retry"
          />
        </div>
      );
    }

    return (
      <WorkspacePage
        project={activeProject}
        healthState={healthState}
        onRecheckHealth={refreshHealth}
        onProjectSaved={(updated) => {
          setActiveProject(updated);
          void loadProjectsList();
        }}
        onNavigateDashboard={() => {
          navigateToHash("#");
          void loadProjectsList();
        }}
      />
    );
  }

  return (
    <div className="min-h-svh-safe bg-slate-50/40">
      {isOffline ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs font-medium text-amber-900"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
          <span>
            You are offline — changes cannot be saved until your connection returns.
          </span>
        </div>
      ) : null}

      <header className="border-b border-slate-200 bg-white px-6 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-bold text-slate-900">
              Architecture Engineering Workspace
            </span>
            <span className="text-xs font-medium text-slate-500">Dashboard</span>
          </div>

          <Badge
            tone={
              isOffline
                ? "warning"
                : healthState.kind === "ready"
                  ? "success"
                  : healthState.kind === "loading"
                    ? "neutral"
                    : "danger"
            }
          >
            {isOffline
              ? "Network: Offline"
              : healthState.kind === "ready"
                ? `API: Online (${healthState.data.environment})`
                : healthState.kind === "loading"
                  ? "API: Checking..."
                  : "API: Offline"}
          </Badge>
        </div>
      </header>

      {isLoadingList ? (
        <DashboardSkeleton count={6} />
      ) : (
        <DashboardPage
          projects={projects}
          isLoading={false}
          error={listError}
          onRetry={() => void loadProjectsList()}
          onCreateProject={handleCreateProject}
          onOpenProject={(id) => navigateToHash(`#project=${id}`)}
          onRenameProject={handleRenameProject}
          onDeleteProject={handleDeleteProject}
        />
      )}
    </div>
  );
}

export default App;