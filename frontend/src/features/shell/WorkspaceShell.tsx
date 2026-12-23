import {
  Activity,
  Boxes,
  Compass,
  Lightbulb,
  PanelRightClose,
  PanelRightOpen,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import {
  Badge,
  Button,
  EmptyState,
  Input,
  type BadgeTone,
} from "../../components/ui";
import type { HealthLoadState } from "./BackendStatusPill";
import { WorkspaceTopBar } from "./WorkspaceTopBar";

export type StudioRailTab = "build" | "inspect" | "diagnostics";
export type DiagnosticsSubTab = "simulation" | "validation" | "advisor";

export interface WorkspaceShellProps {
  projectName?: string;
  saveStatusLabel?: string;
  saveStatusTone?: BadgeTone;
  canSave?: boolean;
  isSaving?: boolean;
  onSave?: () => void;
  onValidate?: () => void;
  isValidating?: boolean;
  onSimulate?: () => void;
  isSimulating?: boolean;
  onStartTour?: () => void;
  isTourActive?: boolean;
  onOpenDocsModal?: () => void;
  onOpenPresets?: () => void;
  presetCount?: number;
  onImportJsonFile?: (file: File) => void;
  onExportJson?: () => void;
  healthState: HealthLoadState;
  onRecheckHealth: () => void;
  onNavigateDashboard: () => void;
  bannerSlot?: ReactNode;
  catalogSlot?: ReactNode;
  canvasSlot?: ReactNode;
  propertiesSlot?: ReactNode;
  hasSelection?: boolean;
  validationBadgeLabel?: string;
  validationBadgeTone?: BadgeTone;
  validationSlot?: ReactNode;
  simulationSlot?: ReactNode;
  advisorBadgeLabel?: string;
  advisorBadgeTone?: BadgeTone;
  advisorSlot?: ReactNode;
  requestedStudioTab?: {
    rail: StudioRailTab;
    subTab?: DiagnosticsSubTab;
    seq: number;
  } | null;
}

export function WorkspaceShell({
  projectName = "Untitled Architecture",
  saveStatusLabel = "Shell preview",
  saveStatusTone = "neutral",
  canSave = false,
  isSaving = false,
  onSave,
  onValidate,
  isValidating = false,
  onSimulate,
  isSimulating = false,
  onStartTour,
  isTourActive = false,
  onOpenDocsModal,
  onOpenPresets,
  presetCount = 8,
  onImportJsonFile,
  onExportJson,
  healthState,
  onRecheckHealth,
  onNavigateDashboard,
  bannerSlot,
  catalogSlot,
  canvasSlot,
  propertiesSlot,
  hasSelection = false,
  validationBadgeLabel = "0 findings",
  validationBadgeTone = "neutral",
  validationSlot,
  simulationSlot,
  advisorBadgeLabel = "0",
  advisorBadgeTone = "neutral",
  advisorSlot,
  requestedStudioTab,
}: WorkspaceShellProps) {
  const [activeRail, setActiveRail] = useState<StudioRailTab>("build");
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [diagnosticsTab, setDiagnosticsTab] =
    useState<DiagnosticsSubTab>("simulation");

  useEffect(() => {
    if (!requestedStudioTab) return;
    setActiveRail(requestedStudioTab.rail);
    if (requestedStudioTab.subTab) {
      setDiagnosticsTab(requestedStudioTab.subTab);
    }
    setIsPanelOpen(true);
    setIsMobileDrawerOpen(true);
  }, [requestedStudioTab]);

  useEffect(() => {
    if (!isMobileDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileDrawerOpen]);

  const selectRailMode = (mode: StudioRailTab, subTab?: DiagnosticsSubTab) => {
    if (subTab) {
      setDiagnosticsTab(subTab);
    }
    if (isPanelOpen && activeRail === mode && !subTab) {
      setIsPanelOpen(false);
    } else {
      setActiveRail(mode);
      setIsPanelOpen(true);
    }
    setIsMobileDrawerOpen(true);
  };

  const handleTopBarValidate = () => {
    setActiveRail("diagnostics");
    setDiagnosticsTab("validation");
    setIsPanelOpen(true);
    setIsMobileDrawerOpen(true);
    onValidate?.();
  };

  const handleTopBarSimulate = () => {
    setActiveRail("diagnostics");
    setDiagnosticsTab("simulation");
    setIsPanelOpen(true);
    setIsMobileDrawerOpen(true);
    onSimulate?.();
  };

  const catalogBody = (
    <div className="flex min-h-0 flex-1 flex-col">
      {onOpenPresets ? (
        <div className="border-b border-slate-200 bg-slate-50/70 px-3 py-2.5">
          <button
            type="button"
            onClick={() => {
              setIsMobileDrawerOpen(false);
              onOpenPresets();
            }}
            className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs font-semibold text-slate-800 transition-colors hover:border-slate-900 hover:bg-slate-900 hover:text-white"
          >
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              <span>Starter Blueprints</span>
            </span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
              {presetCount}
            </span>
          </button>
        </div>
      ) : null}

      {catalogSlot ?? (
        <div className="p-4">
          <Input label="Search catalog" placeholder="Filter components" disabled />
          <div className="mt-4">
            <EmptyState
              icon={<Boxes className="h-5 w-5" aria-hidden="true" />}
              title="Component Catalog"
              description="Categorized architecture templates will appear here."
            />
          </div>
        </div>
      )}
    </div>
  );

  const inspectorBody = (
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      {propertiesSlot ?? (
        <EmptyState
          icon={<SlidersHorizontal className="h-5 w-5" aria-hidden="true" />}
          title="No element selected"
          description="Click any node or connection on the canvas to configure its capacity, latency, and properties."
        />
      )}
    </div>
  );

  const diagnosticsBody = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        role="tablist"
        aria-label="Diagnostics tools"
        className="grid shrink-0 grid-cols-3 border-b border-slate-200 bg-slate-50/70 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={diagnosticsTab === "simulation"}
          onClick={() => setDiagnosticsTab("simulation")}
          className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-medium transition-colors sm:gap-1.5 sm:text-xs ${
            diagnosticsTab === "simulation"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Activity className="h-3.5 w-3.5 text-indigo-600" />
          <span>Simulate</span>
          {isSimulating ? (
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          ) : null}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={diagnosticsTab === "validation"}
          onClick={() => setDiagnosticsTab("validation")}
          className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-medium transition-colors sm:gap-1.5 sm:text-xs ${
            diagnosticsTab === "validation"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <ShieldAlert className="h-3.5 w-3.5 text-slate-600" />
          <span>Audit</span>
          {validationBadgeLabel !== "Not run" ? (
            <span className="rounded bg-slate-100 px-1 font-mono text-[10px] text-slate-700">
              {validationBadgeLabel.split(" ")[0]}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={diagnosticsTab === "advisor"}
          onClick={() => setDiagnosticsTab("advisor")}
          className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-medium transition-colors sm:gap-1.5 sm:text-xs ${
            diagnosticsTab === "advisor"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
          <span>Advisor</span>
          {advisorBadgeLabel !== "0" ? (
            <span className="rounded bg-slate-100 px-1 font-mono text-[10px] text-slate-700">
              {advisorBadgeLabel}
            </span>
          ) : null}
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-3.5">
        {diagnosticsTab === "simulation" && simulationSlot ? (
          simulationSlot
        ) : diagnosticsTab === "advisor" && advisorSlot ? (
          advisorSlot
        ) : (
          validationSlot ?? (
            <p className="text-xs text-slate-600">
              Click Validate to inspect architectural risks and reliability findings.
            </p>
          )
        )}
      </div>
    </div>
  );

  const panelTitleMap: Record<StudioRailTab, { title: string; subtitle: string }> = {
    build: {
      title: "Component Library",
      subtitle: "Drag or add building blocks to canvas",
    },
    inspect: {
      title: "Element Inspector",
      subtitle: "Configure selected node or link",
    },
    diagnostics: {
      title: "System Diagnostics",
      subtitle: "Traffic simulation, audit & advisor",
    },
  };

  return (
    <div className="flex h-svh-safe flex-col overflow-hidden bg-slate-100 text-slate-900">
      <WorkspaceTopBar
        projectName={projectName}
        saveStatusLabel={saveStatusLabel}
        saveStatusTone={saveStatusTone}
        canSave={canSave}
        isSaving={isSaving}
        onSave={onSave}
        onValidate={onValidate ? handleTopBarValidate : undefined}
        isValidating={isValidating}
        onSimulate={onSimulate ? handleTopBarSimulate : undefined}
        isSimulating={isSimulating}
        onStartTour={onStartTour}
        isTourActive={isTourActive}
        onOpenDocsModal={onOpenDocsModal}
        onImportJsonFile={onImportJsonFile}
        onExportJson={onExportJson}
        healthState={healthState}
        onRecheckHealth={onRecheckHealth}
        onNavigateDashboard={onNavigateDashboard}
      />

      {bannerSlot ? (
        <div className="shrink-0 border-b border-slate-200 bg-white px-2.5 py-1.5 sm:px-4 sm:py-2">
          {bannerSlot}
        </div>
      ) : null}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Primary Full-Height Architecture Canvas */}
        <main
          aria-label="Architecture Canvas"
          className="relative h-full min-h-[180px] w-full min-w-0 flex-1 overflow-hidden bg-slate-50"
        >
          {canvasSlot ?? (
            <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] p-4 sm:p-6">
              <div className="max-w-md rounded-xl border border-slate-200 bg-white/95 p-5 sm:p-6">
                <EmptyState
                  icon={<Compass className="h-5 w-5" aria-hidden="true" />}
                  title="Architecture Canvas"
                  description="Interactive system architecture diagram canvas."
                />
              </div>
            </div>
          )}
        </main>

        {/* Desktop Unified Studio Context Panel */}
        {isPanelOpen ? (
          <aside
            aria-label={panelTitleMap[activeRail].title}
            className={`hidden shrink-0 flex-col border-l border-slate-200 bg-white transition-[width] duration-150 lg:flex ${
              activeRail === "diagnostics" ? "w-[460px]" : "w-[360px]"
            }`}
          >
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-slate-200 px-3.5">
              <div className="min-w-0">
                <h2 className="truncate text-xs font-semibold text-slate-900">
                  {panelTitleMap[activeRail].title}
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                {activeRail === "diagnostics" && diagnosticsTab === "validation" ? (
                  <Badge tone={validationBadgeTone}>{validationBadgeLabel}</Badge>
                ) : null}
                {activeRail === "diagnostics" && diagnosticsTab === "advisor" ? (
                  <Badge tone={advisorBadgeTone}>{advisorBadgeLabel}</Badge>
                ) : null}
                <button
                  type="button"
                  onClick={() => setIsPanelOpen(false)}
                  title="Collapse Studio Panel"
                  aria-label="Collapse Studio Panel"
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <PanelRightClose className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {activeRail === "build"
              ? catalogBody
              : activeRail === "inspect"
                ? inspectorBody
                : diagnosticsBody}
          </aside>
        ) : null}

        {/* Desktop Compact Activity Rail */}
        <nav
          aria-label="Studio tools"
          className="hidden w-14 shrink-0 flex-col items-center justify-between border-l border-slate-200 bg-slate-50 py-2.5 lg:flex"
        >
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => selectRailMode("build")}
              aria-pressed={isPanelOpen && activeRail === "build"}
              title="Build: Browse & add architecture components"
              className={`flex w-11 flex-col items-center gap-1 rounded-lg py-2 text-[10px] font-semibold transition-colors ${
                isPanelOpen && activeRail === "build"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
              }`}
            >
              <Boxes className="h-4 w-4" aria-hidden="true" />
              <span>Build</span>
            </button>

            <button
              type="button"
              onClick={() => selectRailMode("inspect")}
              aria-pressed={isPanelOpen && activeRail === "inspect"}
              title="Inspect: Edit selected node or connection properties"
              className={`relative flex w-11 flex-col items-center gap-1 rounded-lg py-2 text-[10px] font-semibold transition-colors ${
                isPanelOpen && activeRail === "inspect"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Inspect</span>
              {hasSelection ? (
                <span className="absolute top-1.5 right-2 h-1.5 w-1.5 rounded-full bg-indigo-500" />
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => selectRailMode("diagnostics")}
              aria-pressed={isPanelOpen && activeRail === "diagnostics"}
              title="Diagnostics: Live simulation, audit findings & smart advisor"
              className={`relative flex w-11 flex-col items-center gap-1 rounded-lg py-2 text-[10px] font-semibold transition-colors ${
                isPanelOpen && activeRail === "diagnostics"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
              }`}
            >
              <Activity className="h-4 w-4" aria-hidden="true" />
              <span>Analyze</span>
              {isSimulating ? (
                <span className="absolute top-1.5 right-2 h-1.5 w-1.5 rounded-full bg-emerald-500" />
              ) : null}
            </button>
          </div>

          {!isPanelOpen ? (
            <button
              type="button"
              onClick={() => setIsPanelOpen(true)}
              title="Expand Studio Panel"
              aria-label="Expand Studio Panel"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
            >
              <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </nav>

        {/* Mobile / Tablet Slide-Over Backdrop (< lg) */}
        {isMobileDrawerOpen ? (
          <div
            role="presentation"
            onClick={() => setIsMobileDrawerOpen(false)}
            className="fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-[1px] lg:hidden"
          />
        ) : null}

        {/* Mobile / Tablet Unified Slide-Over Drawer (< lg) */}
        <aside
          aria-label={panelTitleMap[activeRail].title}
          aria-hidden={!isMobileDrawerOpen}
          className={`fixed inset-y-0 right-0 z-40 flex w-[min(24rem,92vw)] flex-col border-l border-slate-200 bg-white shadow-xl transition-transform duration-200 ease-out lg:hidden ${
            isMobileDrawerOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-slate-200 px-3.5 sm:h-12 sm:px-4">
            <span className="text-xs font-semibold text-slate-900">
              {panelTitleMap[activeRail].title}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMobileDrawerOpen(false)}
              aria-label="Close studio panel"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
          {activeRail === "build"
            ? catalogBody
            : activeRail === "inspect"
              ? inspectorBody
              : diagnosticsBody}
        </aside>
      </div>

      {/* Mobile / Tablet Bottom Switcher Bar (< lg) */}
      <nav
        aria-label="Mobile studio navigation"
        className="flex h-11 shrink-0 items-center justify-around border-t border-slate-200 bg-white px-2 sm:h-12 lg:hidden"
      >
        <button
          type="button"
          onClick={() => {
            setActiveRail("build");
            setIsMobileDrawerOpen((prev) => !(prev && activeRail === "build"));
          }}
          className={`flex min-w-[68px] flex-col items-center justify-center gap-0.5 rounded-md px-2 py-1 text-[10px] font-semibold sm:min-w-[72px] sm:text-[11px] ${
            isMobileDrawerOpen && activeRail === "build"
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Boxes className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Build</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveRail("inspect");
            setIsMobileDrawerOpen((prev) => !(prev && activeRail === "inspect"));
          }}
          className={`flex min-w-[68px] flex-col items-center justify-center gap-0.5 rounded-md px-2 py-1 text-[10px] font-semibold sm:min-w-[72px] sm:text-[11px] ${
            isMobileDrawerOpen && activeRail === "inspect"
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Inspect</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveRail("diagnostics");
            setIsMobileDrawerOpen(
              (prev) => !(prev && activeRail === "diagnostics")
            );
          }}
          className={`flex min-w-[68px] flex-col items-center justify-center gap-0.5 rounded-md px-2 py-1 text-[10px] font-semibold sm:min-w-[72px] sm:text-[11px] ${
            isMobileDrawerOpen && activeRail === "diagnostics"
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Analyze</span>
        </button>
      </nav>
    </div>
  );
}
