import { FolderOpen, Pencil, Trash2 } from "lucide-react";

import type { ProjectSummary } from "../../api/projects";
import { Badge, Button } from "../../components/ui";

export interface ProjectRowProps {
  project: ProjectSummary;
  isOpening?: boolean;
  onOpen: (projectId: string) => void;
  onRename: (project: ProjectSummary) => void;
  onDelete: (project: ProjectSummary) => void;
}

function formatUpdatedTimestamp(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function ProjectRow({
  project,
  isOpening = false,
  onOpen,
  onRename,
  onDelete,
}: ProjectRowProps) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-semibold text-slate-900">
            {project.name}
          </h3>
          <Badge tone="neutral">
            {project.node_count} {project.node_count === 1 ? "node" : "nodes"}
          </Badge>
          <Badge tone="neutral">
            {project.edge_count} {project.edge_count === 1 ? "edge" : "edges"}
          </Badge>
        </div>

        {project.description ? (
          <p className="line-clamp-2 text-xs text-slate-600">
            {project.description}
          </p>
        ) : null}

        <p className="text-xs text-slate-500">
          Updated {formatUpdatedTimestamp(project.updated_at)}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          variant="primary"
          size="sm"
          loading={isOpening}
          onClick={() => onOpen(project.id)}
          leftIcon={<FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Open
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onRename(project)}
          aria-label={`Rename ${project.name}`}
          leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Rename
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(project)}
          aria-label={`Delete ${project.name}`}
          className="text-rose-700 hover:bg-rose-50"
          leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Delete
        </Button>
      </div>
    </li>
  );
}
