import {
  Activity,
  ArrowLeft,
  ChevronDown,
  Compass,
  Download,
  FileJson,
  FileText,
  Layers,
  Save,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { Badge, Button, type BadgeTone } from "../../components/ui";
import {
  BackendStatusPill,
  type HealthLoadState,
} from "./BackendStatusPill";

export interface WorkspaceTopBarProps {
  projectName: string;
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
  onImportJsonFile?: (file: File) => void;
  onExportJson?: () => void;
  healthState: HealthLoadState;
  onRecheckHealth: () => void;
  onNavigateDashboard: () => void;
}

export function WorkspaceTopBar({
  projectName,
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
  onImportJsonFile,
  onExportJson,
  healthState,
  onRecheckHealth,
  onNavigateDashboard,
}: WorkspaceTopBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fileMenuRef = useRef<HTMLDivElement | null>(null);
  const [isFileMenuOpen, setIsFileMenuOpen] = useState(false);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && onImportJsonFile) {
      onImportJsonFile(file);
    }
    event.target.value = "";
    setIsFileMenuOpen(false);
  };

  useEffect(() => {
    if (!isFileMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        fileMenuRef.current &&
        !fileMenuRef.current.contains(event.target as Node)
      ) {
        setIsFileMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsFileMenuOpen(false);
    };
    window.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isFileMenuOpen]);

  return (
    <header className="relative z-40 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-2.5 sm:h-14 sm:px-4">
      {/* Left: Navigation, Project Identity & Save Status */}
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={onNavigateDashboard}
          title="Return to projects dashboard"
          className="shrink-0"
          leftIcon={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          <span className="hidden sm:inline">Projects</span>
        </Button>

        <div
          className="hidden h-5 w-px shrink-0 bg-slate-200 sm:block"
          aria-hidden="true"
        />

        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 text-white">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <h1
            title={projectName}
            className="hidden max-w-[140px] truncate text-sm font-semibold text-slate-900 md:block md:max-w-[220px] lg:max-w-[300px]"
          >
            {projectName}
          </h1>
          <div className="hidden shrink-0 sm:block">
            <Badge tone={saveStatusTone}>{saveStatusLabel}</Badge>
          </div>
        </div>
      </div>

      {/* Right: Backend Status, Tour, File/Docs Menu & Primary Actions */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <div className="hidden xl:flex">
          <BackendStatusPill
            healthState={healthState}
            onRecheck={onRecheckHealth}
          />
        </div>

        {onStartTour ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onStartTour}
            title="Launch interactive 7-step workspace walkthrough"
            className="shrink-0"
            leftIcon={
              <Compass
                className="h-3.5 w-3.5 text-slate-500"
                aria-hidden="true"
              />
            }
          >
            <span className="hidden lg:inline">
              {isTourActive ? "Restart Tour" : "Tour"}
            </span>
          </Button>
        ) : null}

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          aria-label="Import architecture JSON file"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Unified File & Engineering Docs Menu */}
        <div ref={fileMenuRef} className="relative hidden sm:block">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsFileMenuOpen((prev) => !prev)}
            aria-expanded={isFileMenuOpen}
            aria-haspopup="menu"
            title="Import/export diagrams and generate ADR or Runbook docs"
            leftIcon={<FileJson className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            <span>File &amp; Docs</span>
            <ChevronDown
              className="h-3.5 w-3.5 text-slate-500"
              aria-hidden="true"
            />
          </Button>

          {isFileMenuOpen ? (
            <div
              role="menu"
              aria-label="File and documentation options"
              className="absolute right-0 z-50 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
            >
              {onOpenDocsModal ? (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsFileMenuOpen(false);
                      onOpenDocsModal();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                  >
                    <FileText
                      className="h-3.5 w-3.5 text-indigo-600"
                      aria-hidden="true"
                    />
                    <span>Export ADR / Runbook (.md)</span>
                  </button>
                  <div className="my-1 h-px bg-slate-100" />
                </>
              ) : null}
              <button
                type="button"
                role="menuitem"
                disabled={!onImportJsonFile}
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
              >
                <Upload
                  className="h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
                <span>Import JSON Diagram</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={!onExportJson}
                onClick={() => {
                  setIsFileMenuOpen(false);
                  onExportJson?.();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
              >
                <Download
                  className="h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
                <span>Export as JSON</span>
              </button>
            </div>
          ) : null}
        </div>

        <div
          className="mx-0.5 hidden h-5 w-px bg-slate-200 sm:block"
          aria-hidden="true"
        />

        {/* Primary Actions */}
        {onSimulate ? (
          <Button
            variant={isSimulating ? "primary" : "secondary"}
            size="sm"
            onClick={onSimulate}
            title="Run live traffic & capacity simulation"
            className="shrink-0 whitespace-nowrap"
            leftIcon={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {isSimulating ? "Simulating" : "Simulate"}
          </Button>
        ) : null}

        <Button
          variant="secondary"
          size="sm"
          loading={isValidating}
          disabled={!onValidate}
          onClick={onValidate}
          title="Audit architecture for risks and single points of failure"
          className="shrink-0 whitespace-nowrap"
          leftIcon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Validate
        </Button>

        <Button
          variant="primary"
          size="sm"
          loading={isSaving}
          disabled={!onSave || !canSave}
          onClick={onSave}
          title={canSave ? "Save changes" : "All changes saved"}
          className="shrink-0 whitespace-nowrap"
          leftIcon={<Save className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Save
        </Button>
      </div>
    </header>
  );
}
