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
import { SheetCore } from "~/components/ui/sheet";
import { TrashIcon, XIcon } from "~/components/icons";
import { useForm } from "~/hooks/use-form";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import DeleteTaskDialog from "~/app/dashboard/_components/delete-task-dialog";
import TaskComments from "~/app/dashboard/_components/task-comments";
import { TASK_PRIORITIES_HIGH_FIRST } from "~/app/dashboard/_constants/tasks";
import TaskPriorityLabel from "~/app/dashboard/_components/task-priority-label";
import TaskIdButton from "~/app/dashboard/_components/task-id-button";
import TaskShare from "~/app/dashboard/_components/task-share";
import TaskStatusSelect from "~/app/dashboard/_components/task-status-select";
import SaveStatus from "~/app/dashboard/_components/save-status";
import { useAutosave } from "~/app/dashboard/_hooks/use-autosave";
import { getErrorMessage } from "~/utils/error-message";
import { PROPERTY_ROW, QUIET_CONTROL } from "./constants";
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
  // The client's board is usually cached already; its tags are what the picker suggests.
  const { data: clientTasks } = trpc.task.list.useQuery({
    clientId: task.clientId,
  });
  const clientTags = [
    ...new Set((clientTasks ?? []).flatMap((clientTask) => clientTask.labels)),
  ];
  const priorityOptions = TASK_PRIORITIES_HIGH_FIRST.map((priority) => ({
    value: priority,
    label: <TaskPriorityLabel priority={priority} />,
  }));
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

  function handleDescriptionChange(content: unknown[]) {
    schedule({ description: content });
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

  function handleOpenDelete() {
    setDeleteError(undefined);
    setDeleteOpen(true);
  }

  // `ph-no-capture`: PostHog never records or autocaptures the task's text.
  return (
    <div className="ph-no-capture flex min-h-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4 sm:px-6">
        <p className="min-w-0 truncate text-sm text-muted-foreground">
          {task.client.name}
          <span aria-hidden className="px-1.5">
            /
          </span>
          <span className="text-foreground">Task</span>
        </p>
        <div className="ml-auto flex items-center gap-1">
          <SaveStatus
            status={status}
            invalid={invalid}
            onRetry={() => void flush()}
          />
          <TaskShare task={task} />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Delete task"
            onClick={handleOpenDelete}
            className="size-9 text-muted-foreground hover:text-foreground"
          >
            <TrashIcon />
          </Button>
          <SheetCore.Close asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close"
              className="size-9 text-muted-foreground hover:text-foreground"
            >
              <XIcon />
            </Button>
          </SheetCore.Close>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 max-md:overflow-y-auto md:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-8 px-4 py-8 sm:px-14 md:overflow-y-auto">
          <Form
            form={form}
            onSubmit={() => flush()}
            onValidChange={handleValidChange}
            getErrorMessage={getErrorMessage}
            className="flex flex-col gap-6"
          >
            <div className="flex flex-col gap-1">
              <TaskIdButton taskId={task.id} />
              <Form.Input
                name="title"
                label="Title"
                hideLabel
                size="lg"
                maxLength={MAX_TASK_TITLE_LENGTH}
                autoComplete="off"
                onBlur={handleTitleBlur}
                className="-mx-2 h-auto border-transparent px-2 py-1 text-3xl font-semibold tracking-tight hover:border-input"
              />
            </div>
            <div className="flex flex-col">
              <div className={PROPERTY_ROW}>
                <span aria-hidden>Status</span>
                <TaskStatusSelect task={task} className={QUIET_CONTROL} />
              </div>
              <Form.Select
                name="priority"
                label="Priority"
                options={priorityOptions}
                fieldClassName={PROPERTY_ROW}
                className={QUIET_CONTROL}
              />
              <Form.DatePicker
                name="dueDate"
                label="Due date"
                placeholder="Empty"
                fieldClassName={PROPERTY_ROW}
                className={QUIET_CONTROL}
              />
              <Form.TagsSelect
                name="labels"
                label="Tags"
                options={clientTags}
                max={MAX_LABELS}
                maxLength={MAX_LABEL_LENGTH}
                fieldClassName={`${PROPERTY_ROW} items-start [&>label]:pt-2.5`}
                className="min-h-9 w-fit min-w-40 border-transparent px-2 py-1.5 hover:border-input"
              />
            </div>
          </Form>

          <div className="flex flex-col border-t border-border pt-6">
            <ConditionalContainer conditional={Boolean(descriptionError)}>
              <p role="alert" className="text-sm text-foreground">
                {getErrorMessage(descriptionError?.message)}
              </p>
            </ConditionalContainer>
            <ConditionalContainer conditional={Boolean(full)}>
              <div className="min-h-40">
                <LazyRichTextEditor
                  initialContent={full?.description ?? []}
                  onContentChange={handleDescriptionChange}
                  focusOutline={false}
                  flush
                  aria-label="Task description"
                />
              </div>
            </ConditionalContainer>
            <ConditionalContainer conditional={!full && !descriptionError}>
              <div
                role="status"
                className="h-40 animate-pulse rounded-lg bg-muted"
              >
                <span className="sr-only">Loading description</span>
              </div>
            </ConditionalContainer>
          </div>
        </div>

        <aside
          aria-label="Comments"
          className="flex min-h-[28rem] flex-col border-t border-border bg-muted/40 md:min-h-0 md:border-t-0 md:border-l"
        >
          <TaskComments taskId={task.id} />
        </aside>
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
