import { Activity, Coins, Layers, Sparkles, X } from "lucide-react";

import { Badge, Button } from "../../components/ui";
import { formatCost, useCurrency } from "../currency";
import {
  ARCHITECTURE_PRESETS,
  type ArchitecturePreset,
} from "./architecturePresets";

export interface PresetGalleryModalProps {
  open: boolean;
  hasExistingNodes: boolean;
  onSelectPreset: (preset: ArchitecturePreset) => void;
  onClose: () => void;
}

export function PresetGalleryModal({
  open,
  hasExistingNodes,
  onSelectPreset,
  onClose,
}: PresetGalleryModalProps) {
  const { currency, rate } = useCurrency();
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preset-gallery-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:items-center sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="preset-gallery-title"
                className="text-sm font-semibold text-slate-900"
              >
                Reference Architecture Blueprints
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Load a complete, pre-wired multi-tier architecture ready for
                live simulation and chaos testing.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close blueprints gallery"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {hasExistingNodes ? (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:px-6">
            Loading a blueprint will replace the current components on your
            canvas.
          </div>
        ) : null}

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-4 sm:gap-4 sm:p-6 md:grid-cols-2">
          {ARCHITECTURE_PRESETS.map((preset) => (
            <div
              key={preset.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition-all hover:border-slate-300 hover:bg-white hover:shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {preset.title}
                  </h3>
                  <Badge tone="info">{preset.badge}</Badge>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {preset.description}
                </p>

                <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Layers className="h-3.5 w-3.5 text-slate-400" />
                    {preset.document.nodes.length} components ·{" "}
                    {preset.document.edges.length} links
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Activity className="h-3.5 w-3.5 text-sky-600" />
                    {preset.recommendedRps.toLocaleString()} rps
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <Coins className="h-3.5 w-3.5" />~
                    {formatCost(preset.estimatedMonthlyCostUsd, currency, rate)}
                    /mo
                  </span>
                </div>
              </div>

              <div className="mt-4 flex justify-end border-t border-slate-200/80 pt-3">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onSelectPreset(preset)}
                >
                  Load onto Canvas
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
