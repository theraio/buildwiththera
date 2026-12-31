"use client";

import { taskLabelsSchema } from "@thera/contracts/tasks";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { XIcon } from "~/components/icons";
import { Input } from "~/components/ui";
import { FOCUS_RING } from "../../_constants/focus-ring";
import { getErrorMessage } from "../../_utils/get-error-message";
import type { TaskLabelsInputProps } from "./types";
import { splitLabels } from "./utils";

export default function TaskLabelsInput({
  labels,
  onChange,
}: TaskLabelsInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string>();
  // Read out by screen readers: the chips appearing and vanishing aren't announced on their own.
  const [announcement, setAnnouncement] = useState("");

  function add(added: string[]) {
    const fresh = [...new Set(added)].filter(
      (label) => !labels.includes(label),
    );
    if (fresh.length === 0) return;

    const next = [...labels, ...fresh];
    const parsed = taskLabelsSchema.safeParse(next);
    if (!parsed.success) {
      setError(getErrorMessage(parsed.error.issues[0]?.message));
      return;
    }

    setError(undefined);
    setAnnouncement(`Added ${fresh.join(", ")}`);
    onChange(next);
  }

  function handleChange(value: string) {
    const { done, rest } = splitLabels(value);
    add(done);
    setDraft(rest);
  }

  function commitDraft() {
    const label = draft.trim();
    setDraft("");
    if (label) add([label]);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    // Enter adds the label; it mustn't also trigger anything around the field.
    event.preventDefault();
    commitDraft();
  }

  function remove(label: string) {
    setError(undefined);
    setAnnouncement(`Removed ${label}`);
    onChange(labels.filter((existing) => existing !== label));
    // The button that was pressed is gone: keep focus in the control.
    inputRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-medium text-foreground">
        Labels
      </label>
      {labels.length > 0 && (
        <ul aria-label="Current labels" className="flex flex-wrap gap-1.5">
          {labels.map((label) => (
            <li
              key={label}
              className="flex items-center gap-1 rounded-full border border-input bg-secondary py-0.5 pr-1 pl-2.5 text-xs text-secondary-foreground"
            >
              <span className="max-w-40 truncate" title={label}>
                {label}
              </span>
              <button
                type="button"
                aria-label={`Remove label ${label}`}
                onClick={() => remove(label)}
                className={`grid size-5 place-items-center rounded-full hover:bg-accent ${FOCUS_RING}`}
              >
                <XIcon className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Input
        ref={inputRef}
        id={inputId}
        value={draft}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        onChange={(event) => handleChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={commitDraft}
      />
      <p id={hintId} className="text-xs text-muted-foreground">
        Press Enter or type a comma to add a label.
      </p>
      {error && (
        // Magenta text on white misses AA (see DESIGN.md): the invalid border and dot carry the colour.
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-xs text-foreground"
        >
          <span
            aria-hidden
            className="size-1.5 shrink-0 rounded-full bg-destructive"
          />
          {error}
        </p>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
