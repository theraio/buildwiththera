"use client";

import { MAX_TASK_TITLE_LENGTH } from "@thera/contracts/tasks";
import type { TaskPriority } from "@thera/contracts/tasks";
import { useId, useRef, useState } from "react";
import { LazyRichTextEditor } from "~/components/widgets/rich-text-editor";
import { Button, DatePicker, Input, RadioGroup } from "~/components/ui";
import { DATE_FORMATS, formatDate, parseDateOnly } from "~/utils/date";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { useAutosave } from "../../_hooks/use-autosave";
import { getErrorMessage } from "../../_utils/get-error-message";
import DeleteTaskDialog from "../delete-task-dialog";
import SaveStatus from "../save-status";
import TaskLabelsInput from "../task-labels-input";
import { PRIORITY_ITEMS } from "./constants";
import type { TaskFormProps, TaskPatch } from "./types";
import { getTaskTitleError } from "../../_utils/get-task-title-error";

export default function TaskForm({ task, onDeleted }: TaskFormProps) {
  const invalidate = useInvalidate();
  const titleId = useId();
  const titleErrorId = useId();
  const priorityLabelId = useId();
  const dueValueId = useId();
  const [title, setTitle] = useState(task.title);
  const [titleError, setTitleError] = useState<string>();
  const [priority, setPriority] = useState(task.priority);
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [labels, setLabels] = useState(task.labels);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  // The last title that was valid: restored when a blank or too long one is left in the field.
  const savedTitleRef = useRef(task.title);

  // The list leaves descriptions out (they're large): fetched when the sheet opens, fresh each
  // time, since the editor keeps what it starts with and would save it over newer edits.
  const { data: full, error: descriptionError } = trpc.task.get.useQuery(
    { id: task.id },
    {
      gcTime: 0,
      staleTime: 0,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  );
  const updateTask = trpc.task.update.useMutation();
  const { status, schedule, flush } = useAutosave<TaskPatch>({
    save: async (patch) => {
      await updateTask.mutateAsync({ id: task.id, ...patch });
      await invalidate(trpc.task.list);
    },
  });

  const deleteTask = trpc.task.delete.useMutation({
    onSuccess: async () => {
      await Promise.all([
        invalidate(trpc.task.list),
        // The client list shows each client's open task count.
        invalidate(trpc.client.list),
      ]);
      setDeleteOpen(false);
      onDeleted();
    },
    onError: (error) => setDeleteError(getErrorMessage(error.message)),
  });

  function handleTitleChange(value: string) {
    setTitle(value);
    const error = getTaskTitleError(value);
    setTitleError(error);
    // A blank or too long title isn't saved; the last good one stays.
    if (!error) {
      savedTitleRef.current = value.trim();
      schedule({ title: savedTitleRef.current });
    }
  }

  function handleTitleBlur() {
    if (!titleError) return;
    setTitle(savedTitleRef.current);
    setTitleError(undefined);
  }

  function handlePriorityChange(value: string) {
    const next = value as TaskPriority;
    setPriority(next);
    schedule({ priority: next });
  }

  function handleLabelsChange(next: string[]) {
    setLabels(next);
    schedule({ labels: next });
  }

  async function handleDelete() {
    setDeleteError(undefined);
    // Edits still waiting to be sent would hit a task that no longer exists.
    await flush();
    deleteTask.mutate({ id: task.id });
  }

  // `ph-no-capture`: PostHog never records or autocaptures the task's text.
  return (
    <div className="ph-no-capture flex flex-col gap-5 pb-2">
      <SaveStatus
        status={status}
        titleInvalid={titleError !== undefined}
        onRetry={() => void flush()}
      />

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={titleId}
          className="text-sm font-medium text-foreground"
        >
          Title
        </label>
        <Input
          id={titleId}
          value={title}
          maxLength={MAX_TASK_TITLE_LENGTH}
          autoComplete="off"
          aria-invalid={titleError ? true : undefined}
          aria-describedby={titleError ? titleErrorId : undefined}
          onChange={(event) => handleTitleChange(event.target.value)}
          onBlur={handleTitleBlur}
        />
        {titleError && (
          // Magenta text on white misses AA (see DESIGN.md): the invalid border and dot carry the colour.
          <p
            id={titleErrorId}
            role="alert"
            className="flex items-center gap-1.5 text-xs text-foreground"
          >
            <span
              aria-hidden
              className="size-1.5 shrink-0 rounded-full bg-destructive"
            />
            {titleError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-foreground">Description</span>
        {descriptionError ? (
          <p role="alert" className="text-sm text-foreground">
            {getErrorMessage(descriptionError.message)}
          </p>
        ) : full ? (
          <LazyRichTextEditor
            initialContent={full.description ?? []}
            onContentChange={(content) => schedule({ description: content })}
            aria-label="Task description"
          />
        ) : (
          <div role="status" className="h-40 animate-pulse rounded-lg bg-muted">
            <span className="sr-only">Loading description</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span
          id={priorityLabelId}
          className="text-sm font-medium text-foreground"
        >
          Priority
        </span>
        <RadioGroup
          name="task-priority"
          orientation="horizontal"
          items={PRIORITY_ITEMS}
          value={priority}
          onValueChange={handlePriorityChange}
          aria-labelledby={priorityLabelId}
        />
      </div>

      <div className="flex flex-col items-start gap-1.5">
        <span className="text-sm font-medium text-foreground">Due date</span>
        <DatePicker
          aria-label="Due date"
          aria-describedby={dueValueId}
          defaultValue={task.dueDate ? parseDateOnly(task.dueDate) : undefined}
          placeholder="No due date"
          onValueChange={(date) => {
            const next = date ? formatDate(date, DATE_FORMATS.ISO)! : null;
            setDueDate(next);
            schedule({ dueDate: next });
          }}
        />
        {/* The picker's name is just "Due date": this gives its value to assistive tech. */}
        <span id={dueValueId} className="sr-only">
          {dueDate
            ? formatDate(parseDateOnly(dueDate), DATE_FORMATS.LONG)
            : "No due date"}
        </span>
      </div>

      <TaskLabelsInput labels={labels} onChange={handleLabelsChange} />

      <div className="border-t border-border pt-4">
        <Button
          type="button"
          variant="destructive"
          onClick={() => {
            setDeleteError(undefined);
            setDeleteOpen(true);
          }}
        >
          Delete task
        </Button>
      </div>
      <DeleteTaskDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        taskTitle={task.title}
        pending={deleteTask.isPending}
        error={deleteError}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
