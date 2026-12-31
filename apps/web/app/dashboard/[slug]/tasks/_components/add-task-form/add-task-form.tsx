"use client";

import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { PlusIcon } from "~/components/icons";
import { Button, Input } from "~/components/ui";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { TASK_STATUS_LABELS } from "~/app/dashboard/_constants/tasks";
import { getErrorMessage } from "~/app/dashboard/_utils/get-error-message";
import { getTaskTitleError } from "~/app/dashboard/_utils/get-task-title-error";
import type { AddTaskFormProps } from "./types";

export default function AddTaskForm({ clientId, status }: AddTaskFormProps) {
  const invalidate = useInvalidate();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string>();
  const [added, setAdded] = useState("");
  const column = TASK_STATUS_LABELS[status];

  const createTask = trpc.task.create.useMutation({
    onSuccess: async (created) => {
      await Promise.all([
        invalidate(trpc.task.list),
        // The client list shows each client's open task count.
        invalidate(trpc.client.list),
      ]);
      setTitle("");
      setAdded(`Added "${created.title}" to ${column}.`);
      // Stays open for the next one.
      inputRef.current?.focus();
    },
    onError: (mutationError) => {
      setError(getErrorMessage(mutationError.message));
      inputRef.current?.focus();
    },
  });

  function close() {
    setOpen(false);
    setTitle("");
    setError(undefined);
    setAdded("");
    // The form (and the focus in it) is about to go away: return to the button that opened it.
    requestAnimationFrame(() => openButtonRef.current?.focus());
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const titleError = getTaskTitleError(title);
    setError(titleError);
    setAdded("");
    if (titleError) {
      inputRef.current?.focus();
      return;
    }
    createTask.mutate({ clientId, title, status });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape") close();
  }

  if (!open) {
    return (
      <Button
        ref={openButtonRef}
        type="button"
        variant="ghost"
        size="sm"
        // Says which column; starts with the visible text, as WCAG 2.5.3 asks.
        aria-label={`Add task to ${column}`}
        className="w-full justify-start px-2"
        onClick={() => {
          setOpen(true);
        }}
      >
        <PlusIcon />
        Add task
      </Button>
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      className="flex flex-col gap-2"
    >
      <Input
        ref={inputRef}
        autoFocus
        aria-label={`New task in ${column}`}
        placeholder="Task title"
        autoComplete="off"
        value={title}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => setTitle(event.target.value)}
      />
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
        {added}
      </p>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={createTask.isPending}>
          Add
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
