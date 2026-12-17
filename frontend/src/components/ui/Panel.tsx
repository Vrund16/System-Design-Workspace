import type { ReactNode } from "react";

export interface PanelProps {
  children: ReactNode;
  className?: string;
}

export function Panel({ children, className = "" }: PanelProps) {
  return (
    <div
      className={`rounded-lg border border-slate-200 bg-white shadow-xs ${className}`.trim()}
    >
      {children}
    </div>
  );
}

export interface PanelHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
}

export function PanelHeader({
  title,
  subtitle,
  actions,
  className = "",
}: PanelHeaderProps) {
  return (
    <div
      className={`flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 ${className}`.trim()}
    >
      <div className="min-w-0">
        <h2 className="truncate text-sm font-semibold text-slate-900">
          {title}
        </h2>
        {subtitle ? (
          <p className="truncate text-xs text-slate-500">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export interface PanelBodyProps {
  children: ReactNode;
  className?: string;
}

export function PanelBody({ children, className = "" }: PanelBodyProps) {
  return <div className={`p-4 ${className}`.trim()}>{children}</div>;
}
