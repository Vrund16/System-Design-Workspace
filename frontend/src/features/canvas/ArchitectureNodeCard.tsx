import { Handle, Position, type NodeProps } from "@xyflow/react";
import { memo } from "react";

import type { ArchitectureFlowNode } from "./adapter";
import { resolveNodeSymbolTheme } from "./nodeSymbols";

const PORT_CLASSES =
  "!h-3.5 !w-3.5 !rounded-full !border-2 !border-slate-900 !bg-slate-300 shadow-sm opacity-75 transition-all duration-150 group-hover:opacity-100 hover:!scale-125 hover:!bg-sky-400";

function ArchitectureNodeCardInner({
  data,
  selected,
}: NodeProps<ArchitectureFlowNode>) {
  const theme = resolveNodeSymbolTheme(
    data.templateId,
    data.nodeType,
    data.category
  );

  const simStatus = data.simStatus;
  const simRps = data.simRps;
  const simLatencyMs = data.simLatencyMs;
  const isFailed = simStatus === "failed";
  const isTracerActive = Boolean(data.isTracerActiveNode);

  let stateRing = "group-hover:scale-105";
  if (isTracerActive) {
    stateRing =
      "rounded-full ring-4 ring-sky-400 bg-sky-500/20 scale-110 shadow-[0_0_24px_rgba(56,189,248,0.65)]";
  } else if (data.isConnectSource) {
    stateRing = "rounded-full ring-2 ring-sky-400/80 bg-sky-500/10 scale-105";
  } else if (data.isConnectCandidate) {
    stateRing =
      "rounded-full ring-2 ring-emerald-400/80 bg-emerald-500/10 hover:scale-110 cursor-crosshair";
  } else if (isFailed) {
    stateRing = "rounded-full ring-2 ring-rose-500 bg-rose-500/15";
  } else if (simStatus === "bottleneck") {
    stateRing =
      "rounded-full ring-2 ring-rose-500 bg-rose-500/15 animate-pulse scale-105";
  } else if (simStatus === "active") {
    stateRing = "rounded-full ring-2 ring-emerald-400/75 bg-emerald-500/10";
  } else if (selected) {
    stateRing = `rounded-full ring-2 ${theme.ringColor} bg-white/5 scale-105`;
  }

  return (
    <div
      aria-label={`Component ${data.label}`}
      data-symbol={theme.templateKey}
      title={data.description || data.label}
      className="group relative h-16 w-16 select-none"
    >
      {isTracerActive ? (
        <span className="absolute -top-6 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-sky-500 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wide text-slate-950 shadow-sm ring-1 ring-white">
          PACKET HERE
        </span>
      ) : data.isConnectSource ? (
        <span className="absolute -top-6 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-slate-950 shadow-xs">
          Source
        </span>
      ) : data.isConnectCandidate ? (
        <span className="absolute -top-6 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-slate-950 shadow-xs">
          Click to connect
        </span>
      ) : isFailed ? (
        <span className="absolute -top-6 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-rose-600 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white shadow-sm ring-1 ring-rose-300/60">
          OFFLINE
        </span>
      ) : typeof simRps === "number" && simRps > 0 ? (
        <span
          className={`absolute -top-6 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold shadow-xs ${simStatus === "bottleneck"
              ? "bg-rose-500 text-white"
              : "bg-emerald-500 text-slate-950"
            }`}
        >
          {Math.round(simRps)} rps · {Math.round(simLatencyMs ?? 0)}ms
        </span>
      ) : null}

      <div
        className={`relative flex h-16 w-16 items-center justify-center transition-all duration-150 ${stateRing}`}
      >
        <Handle
          id="top"
          type="source"
          position={Position.Top}
          title="Drag to connect"
          className={PORT_CLASSES}
        />
        <Handle
          id="right"
          type="source"
          position={Position.Right}
          title="Drag to connect"
          className={PORT_CLASSES}
        />
        <Handle
          id="bottom"
          type="source"
          position={Position.Bottom}
          title="Drag to connect"
          className={PORT_CLASSES}
        />
        <Handle
          id="left"
          type="source"
          position={Position.Left}
          title="Drag to connect"
          className={PORT_CLASSES}
        />

        <div className={isFailed ? "opacity-45 grayscale contrast-75" : undefined}>
          {theme.renderGlyph(
            "h-12 w-12 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
          )}
        </div>
      </div>

      {/* Minimal caption: component name only */}
      <div className="pointer-events-none absolute top-full left-1/2 mt-2 flex w-44 -translate-x-1/2 flex-col items-center text-center">
        <span
          className={`max-w-full truncate rounded-md px-2 py-0.5 text-xs font-semibold shadow-xs ring-1 ${isTracerActive
              ? "bg-sky-600 text-white ring-sky-300"
              : isFailed
                ? "bg-rose-950/90 text-rose-200 line-through opacity-80 ring-rose-500/60"
                : "bg-slate-900/90 text-slate-100 ring-slate-700/80"
            }`}
        >
          {data.label}
        </span>
      </div>
    </div>
  );
}

export const ArchitectureNodeCard = memo(ArchitectureNodeCardInner);