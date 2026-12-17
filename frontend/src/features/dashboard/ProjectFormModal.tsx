import { useEffect, useId, useState, type FormEvent } from "react";

import { Button, ErrorState, Input } from "../../components/ui";

export interface ProjectFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  initialName?: string;
  initialDescription?: string;
  submitting?: boolean;
  errorMessage?: string | null;
  onSubmit: (values: { name: string; description: string }) => void;
  onCancel: () => void;
}

export function ProjectFormModal({
  open,
  mode,
  initialName = "",
  initialDescription = "",
  submitting = false,
  errorMessage = null,
  onSubmit,
  onCancel,
}: ProjectFormModalProps) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [nameError, setNameError] = useState<string | null>(null);

  const titleId = useId();
  const descriptionInputId = useId();

  useEffect(() => {
    if (open) {
      setName(initialName);
      setDescription(initialDescription);
      setNameError(null);
    }
  }, [open, initialName, initialDescription]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onCancel]);

  if (!open) {
    return null;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError("Project name is required.");
      return;
    }
    if (trimmedName.length > 120) {
      setNameError("Project name must be 120 characters or fewer.");
      return;
    }
    setNameError(null);
    onSubmit({
      name: trimmedName,
      description: description.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={() => {
        if (!submitting) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId} className="text-base font-semibold text-slate-900">
          {mode === "create" ? "New Architecture Project" : "Rename Project"}
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {errorMessage ? <ErrorState message={errorMessage} /> : null}

          <Input
            label="Project name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (nameError) setNameError(null);
            }}
            placeholder="e.g. Order Fulfillment Platform"
            maxLength={120}
            error={nameError ?? undefined}
            autoFocus
            disabled={submitting}
          />

          <div className="space-y-1.5">
            <label
              htmlFor={descriptionInputId}
              className="block text-xs font-medium text-slate-700"
            >
              Description (optional)
            </label>
            <textarea
              id={descriptionInputId}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Brief summary of system scope and goals"
              rows={3}
              maxLength={500}
              disabled={submitting}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={submitting}
            >
              {mode === "create" ? "Create Project" : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
