import { RefreshCw } from "lucide-react";

import type { HealthStatus } from "../../api/health";
import { Badge, Button } from "../../components/ui";

export type HealthLoadState =
  | { kind: "loading" }
  | { kind: "ready"; data: HealthStatus }
  | { kind: "error"; message: string };

export interface BackendStatusPillProps {
  healthState: HealthLoadState;
  onRecheck: () => void;
}

export function BackendStatusPill({
  healthState,
  onRecheck,
}: BackendStatusPillProps) {
  if (healthState.kind === "loading") {
    return (
      <div className="flex items-center gap-2" role="status" aria-live="polite">
        <Badge tone="neutral">API: Checking...</Badge>
      </div>
    );
  }

  if (healthState.kind === "ready") {
    return (
      <div className="flex items-center gap-2" role="status" aria-live="polite">
        <Badge tone="success">
          API: Online ({healthState.data.environment})
        </Badge>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2" role="status" aria-live="polite">
      <Badge tone="danger" className="max-w-xs truncate">
        API: Offline
      </Badge>
      <Button
        variant="ghost"
        size="sm"
        onClick={onRecheck}
        leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
        aria-label="Recheck backend health"
      >
        Retry
      </Button>
    </div>
  );
}
