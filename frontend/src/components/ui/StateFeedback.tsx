import {
  AlertCircle,
  Compass,
  Loader2,
  RefreshCw,
  ServerCrash,
  WifiOff,
} from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "./Button";

export interface LoadingStateProps {
  message?: string;
  className?: string;
}

export function LoadingState({
  message = "Loading...",
  className = "",
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center justify-center gap-2.5 rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600 ${className}`.trim()}
    >
      <Loader2 className="h-4 w-4 animate-spin text-slate-500" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export interface CatalogSkeletonProps {
  count?: number;
  className?: string;
}

export function CatalogSkeleton({
  count = 6,
  className = "",
}: CatalogSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading component templates"
      className={`space-y-2.5 ${className}`.trim()}
    >
      <span className="sr-only">Loading component templates...</span>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="animate-skeleton-shimmer rounded-xl border border-slate-200 bg-white p-3 shadow-2xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-1 items-start gap-2.5">
              <div className="h-9 w-9 shrink-0 rounded-lg bg-slate-100" />
              <div className="flex-1 space-y-2 pt-0.5">
                <div className="h-3.5 w-3/5 rounded bg-slate-200/80" />
                <div className="flex items-center gap-1.5">
                  <div className="h-4 w-14 rounded bg-slate-100" />
                  <div className="h-3 w-24 rounded bg-slate-100" />
                </div>
              </div>
            </div>
            <div className="h-7 w-14 shrink-0 rounded-md bg-slate-100" />
          </div>
          <div className="mt-2.5 space-y-1.5 pl-11">
            <div className="h-2.5 w-full rounded bg-slate-100" />
            <div className="h-2.5 w-4/5 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export interface DashboardSkeletonProps {
  count?: number;
}

export function DashboardSkeleton({ count = 6 }: DashboardSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading projects dashboard"
      className="mx-auto max-w-5xl px-6 py-8"
    >
      <span className="sr-only">Loading architecture projects...</span>

      {/* Top Hero & New Project CTA Skeleton */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-6 w-56 rounded-md bg-slate-200/90" />
          <div className="h-3.5 w-80 max-w-full rounded bg-slate-200/60" />
        </div>
        <div className="h-9 w-36 rounded-md bg-slate-200" />
      </div>

      {/* Search / Filter Bar Skeleton */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="h-9 w-72 max-w-full rounded-md border border-slate-200 bg-white" />
        <div className="h-5 w-24 rounded-full bg-slate-200/70" />
      </div>

      {/* Project Cards Grid Skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }).map((_, index) => (
          <div
            key={index}
            className="animate-skeleton-shimmer flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="h-9 w-9 shrink-0 rounded-lg bg-slate-100" />
                <div className="h-5 w-16 rounded-full bg-slate-100" />
              </div>
              <div className="mt-4 h-4 w-3/4 rounded bg-slate-200/90" />
              <div className="mt-2 space-y-1.5">
                <div className="h-3 w-full rounded bg-slate-100" />
                <div className="h-3 w-5/6 rounded bg-slate-100" />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
              <div className="h-3 w-28 rounded bg-slate-100" />
              <div className="flex items-center gap-1.5">
                <div className="h-7 w-14 rounded-md bg-slate-100" />
                <div className="h-7 w-7 rounded-md bg-slate-100" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InspectorSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading component properties"
      className="animate-skeleton-shimmer space-y-4"
    >
      <span className="sr-only">Loading component properties...</span>
      <div className="flex items-center gap-2.5">
        <div className="h-9 w-9 rounded-lg bg-slate-100" />
        <div className="flex-1 space-y-1.5">
          <div className="h-3.5 w-32 rounded bg-slate-200" />
          <div className="h-3 w-20 rounded bg-slate-100" />
        </div>
      </div>
      <div className="space-y-2 rounded-lg border border-slate-200 p-3">
        <div className="h-3 w-24 rounded bg-slate-200" />
        <div className="h-8 w-full rounded-md bg-slate-100" />
        <div className="h-8 w-full rounded-md bg-slate-100" />
      </div>
      <div className="space-y-2 rounded-lg border border-slate-200 p-3">
        <div className="h-3 w-28 rounded bg-slate-200" />
        <div className="h-16 w-full rounded-md bg-slate-100" />
      </div>
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Opening architecture workspace"
      className="flex h-svh-safe flex-col bg-slate-50"
    >
      <span className="sr-only">Opening architecture workspace...</span>
      {/* Top Workspace Header Skeleton */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-slate-200" />
          <div className="space-y-1.5">
            <div className="h-3.5 w-44 rounded bg-slate-200" />
            <div className="h-2.5 w-24 rounded bg-slate-100" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-24 rounded-md bg-slate-100" />
          <div className="h-8 w-24 rounded-md bg-slate-100" />
          <div className="h-8 w-20 rounded-md bg-slate-200" />
        </div>
      </div>

      {/* Main Responsive Studio Skeleton */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 p-3 lg:grid-cols-[280px_1fr_320px]">
        <div className="hidden rounded-xl border border-slate-200 bg-white p-3 lg:block">
          <div className="mb-3 h-8 w-full rounded-md bg-slate-100" />
          <CatalogSkeleton count={4} />
        </div>

        <div className="animate-skeleton-shimmer flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-900/95 p-4">
          <div className="mx-auto h-10 w-3/4 rounded-xl bg-slate-800" />
          <div className="mx-auto flex items-center gap-4 sm:gap-6">
            <div className="h-16 w-24 rounded-xl bg-slate-800 sm:w-28" />
            <div className="h-0.5 w-8 bg-slate-700 sm:w-10" />
            <div className="h-16 w-24 rounded-xl bg-slate-800 sm:w-28" />
            <div className="hidden h-0.5 w-10 bg-slate-700 sm:block" />
            <div className="hidden h-16 w-28 rounded-xl bg-slate-800 sm:block" />
          </div>
          <div className="h-24 w-full rounded-xl bg-slate-800/80" />
        </div>

        <div className="hidden animate-skeleton-shimmer space-y-4 rounded-xl border border-slate-200 bg-white p-4 lg:block">
          <div className="h-4 w-36 rounded bg-slate-200" />
          <div className="h-24 w-full rounded-lg bg-slate-100" />
          <div className="h-32 w-full rounded-lg bg-slate-100" />
          <div className="h-28 w-full rounded-lg bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center ${className}`.trim()}
    >
      {icon ? (
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600">
          {icon}
        </div>
      ) : null}
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-xs font-medium leading-relaxed text-slate-600">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  retryLabel = "Try again",
  className = "",
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 ${className}`.trim()}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold">{title}</p>
          <p className="mt-0.5 text-xs font-medium text-rose-800">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}

export type RecoveryVariant = "404" | "500" | "offline" | "crash";

export interface StatusRecoveryScreenProps {
  variant: RecoveryVariant;
  title?: string;
  message?: string;
  onPrimaryAction?: () => void;
  primaryLabel?: string;
  onSecondaryAction?: () => void;
  secondaryLabel?: string;
}

const RECOVERY_PRESETS: Record<
  RecoveryVariant,
  {
    code: string;
    defaultTitle: string;
    defaultMessage: string;
    icon: typeof Compass;
    badgeTone: string;
  }
> = {
  "404": {
    code: "404 • NOT FOUND",
    defaultTitle: "Project or route not found",
    defaultMessage:
      "This architecture project does not exist in your private browser workspace or may have been removed.",
    icon: Compass,
    badgeTone: "border-indigo-200 bg-indigo-50 text-indigo-700",
  },
  "500": {
    code: "500 • SERVER ERROR",
    defaultTitle: "Workspace service encountered an error",
    defaultMessage:
      "The backend API returned an unexpected error while processing your request. Your local canvas state is safe.",
    icon: ServerCrash,
    badgeTone: "border-rose-200 bg-rose-50 text-rose-700",
  },
  offline: {
    code: "OFFLINE • CONNECTION LOST",
    defaultTitle: "You appear to be offline",
    defaultMessage:
      "Reconnect to the network or ensure the backend API server is running, then retry.",
    icon: WifiOff,
    badgeTone: "border-amber-200 bg-amber-50 text-amber-800",
  },
  crash: {
    code: "RENDER RECOVERY",
    defaultTitle: "Unexpected interface error",
    defaultMessage:
      "An unexpected rendering error occurred. You can reload the workspace safely without losing saved projects.",
    icon: AlertCircle,
    badgeTone: "border-rose-200 bg-rose-50 text-rose-700",
  },
};

export function StatusRecoveryScreen({
  variant,
  title,
  message,
  onPrimaryAction,
  primaryLabel = "Back to Projects",
  onSecondaryAction,
  secondaryLabel = "Retry",
}: StatusRecoveryScreenProps) {
  const preset = RECOVERY_PRESETS[variant];
  const Icon = preset.icon;

  return (
    <div
      role="alert"
      className="flex min-h-[60vh] items-center justify-center px-6 py-12"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-xs">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
        <span
          className={`inline-block rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${preset.badgeTone}`}
        >
          {preset.code}
        </span>
        <h2 className="mt-3 text-base font-bold text-slate-900">
          {title ?? preset.defaultTitle}
        </h2>
        <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-600">
          {message ?? preset.defaultMessage}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {onPrimaryAction ? (
            <Button variant="primary" size="sm" onClick={onPrimaryAction}>
              {primaryLabel}
            </Button>
          ) : null}
          {onSecondaryAction ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={onSecondaryAction}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {secondaryLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}