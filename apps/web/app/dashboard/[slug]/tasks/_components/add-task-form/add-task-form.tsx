"use client";

import { taskTitleInputSchema } from "@thera/contracts/tasks";
import { useRef, useState, type KeyboardEvent } from "react";
import { PlusIcon } from "~/components/icons";
import { Button, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { TASK_STATUS_LABELS } from "~/app/dashboard/_constants/tasks";
import { getErrorMessage } from "~/app/dashboard/_utils/get-error-message";
import type { AddTaskFormProps } from "./types";

export default function AddTaskForm({ clientId, status }: AddTaskFormProps) {
  const invalidate = useInvalidate();
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState("");
  const form = useForm({
    schema: taskTitleInputSchema,
    defaultValues: { title: "" },
  });
  const column = TASK_STATUS_LABELS[status];

  const createTask = trpc.task.create.useMutation({
    onSuccess: async (created) => {
      await Promise.all([
        invalidate(trpc.task.list),
        // The client list shows each client's open task count.
        invalidate(trpc.client.list),
      ]);
      form.reset();
      setAdded(`Added "${created.title}" to ${column}.`);
      form.setFocus("title");
    },
    onError: (error) => {
      form.setError("root", { message: error.message });
      form.setFocus("title");
    },
  });

  function close() {
    setOpen(false);
    form.reset();
    setAdded("");
    // The form (and the focus in it) is about to go away: return to the button that opened it.
    requestAnimationFrame(() => openButtonRef.current?.focus());
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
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
        onClick={() => setOpen(true)}
      >
        <PlusIcon />
        Add task
      </Button>
    );
  }

  return (
    <div onKeyDown={handleKeyDown}>
      <Form
        form={form}
        onSubmit={(values) => {
          setAdded("");
          createTask.mutate({ clientId, status, ...values });
        }}
        getErrorMessage={getErrorMessage}
        className="flex flex-col gap-2"
      >
        <Form.Input
          name="title"
          label={`New task in ${column}`}
          hideLabel
          autoFocus
          placeholder="Task title"
          autoComplete="off"
        />
        <Form.Error />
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
      </Form>
    </div>
  );
}
