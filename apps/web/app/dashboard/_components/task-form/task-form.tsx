"use client";

import {
  MAX_LABEL_LENGTH,
  MAX_LABELS,
  MAX_TASK_TITLE_LENGTH,
  taskFieldsInputSchema,
  type TaskFieldsInput,
} from "@thera/contracts/tasks";
import { useRef, useState } from "react";
import { LazyRichTextEditor } from "~/components/widgets/rich-text-editor";
import { Button, ConditionalContainer, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import DeleteTaskDialog from "~/app/dashboard/_components/delete-task-dialog";
import SaveStatus from "~/app/dashboard/_components/save-status";
import { useAutosave } from "~/app/dashboard/_hooks/use-autosave";
import { getErrorMessage } from "~/app/dashboard/_utils/get-error-message";
import { PRIORITY_ITEMS } from "./constants";
import type { TaskFormProps, TaskPatch } from "./types";

export default function TaskForm({ task, onDeleted }: TaskFormProps) {
  const invalidate = useInvalidate();
  const form = useForm({
    schema: taskFieldsInputSchema,
    defaultValues: {
      title: task.title,
      priority: task.priority,
      dueDate: task.dueDate,
      labels: task.labels,
    },
  });
  const titleInvalid = Boolean(form.formState.errors.title);
  const invalid = Object.keys(form.formState.errors).length > 0;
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
    invalid,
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

  function handleValidChange(values: TaskFieldsInput) {
    savedTitleRef.current = values.title;
    schedule(values);
  }

  function handleTitleBlur() {
    if (titleInvalid)
      form.resetField("title", { defaultValue: savedTitleRef.current });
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
        invalid={invalid}
        onRetry={() => void flush()}
      />

      <Form
        form={form}
        onSubmit={() => flush()}
        onValidChange={handleValidChange}
        getErrorMessage={getErrorMessage}
        className="flex flex-col gap-5"
      >
        <Form.Input
          name="title"
          label="Title"
          maxLength={MAX_TASK_TITLE_LENGTH}
          autoComplete="off"
          onBlur={handleTitleBlur}
        />

        <Form.RadioGroup
          name="priority"
          label="Priority"
          orientation="horizontal"
          items={PRIORITY_ITEMS}
        />
        <Form.DatePicker
          name="dueDate"
          label="Due date"
          placeholder="No due date"
        />
        <Form.ChipsInput
          name="labels"
          label="Labels"
          description="Press Enter or type a comma to add a label."
          itemName="label"
          max={MAX_LABELS}
          maxLength={MAX_LABEL_LENGTH}
        />
      </Form>

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-foreground">Description</span>
        <ConditionalContainer conditional={Boolean(descriptionError)}>
          <p role="alert" className="text-sm text-foreground">
            {getErrorMessage(descriptionError?.message)}
          </p>
        </ConditionalContainer>
        <ConditionalContainer conditional={Boolean(full)}>
          <LazyRichTextEditor
            initialContent={full?.description ?? []}
            onContentChange={(content) => schedule({ description: content })}
            aria-label="Task description"
          />
        </ConditionalContainer>
        <ConditionalContainer conditional={!full && !descriptionError}>
          <div role="status" className="h-40 animate-pulse rounded-lg bg-muted">
            <span className="sr-only">Loading description</span>
          </div>
        </ConditionalContainer>
      </div>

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
