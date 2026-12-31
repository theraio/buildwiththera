"use client";

import { useRef, useState } from "react";
import { Sheet } from "~/components/ui";
import { TASK_STATUS_LABELS } from "../../_constants/tasks";
import TaskForm from "../task-form";
import type { TaskSheetProps } from "./types";

export default function TaskSheet({ task, onOpenChange }: TaskSheetProps) {
  // The task stays on screen while the sheet slides out, even once it's gone from the list.
  const [shown, setShown] = useState(task);
  if (task && task !== shown) setShown(task);
  const deletedRef = useRef(false);

  // Focus goes back to the task's own button, found again because its card or row may have
  // moved (a changed due date regroups My tasks). After a delete, or if it's gone, to the heading.
  function handleCloseAutoFocus(event: Event) {
    event.preventDefault();
    const opener =
      !deletedRef.current && shown
        ? document.querySelector<HTMLElement>(`[data-task-open="${shown.id}"]`)
        : null;
    deletedRef.current = false;
    (opener ?? document.querySelector<HTMLElement>("main h1"))?.focus();
  }

  return (
    <Sheet
      open={task !== undefined}
      onOpenChange={onOpenChange}
      title="Task details"
      description={
        shown && `${shown.client.name} · ${TASK_STATUS_LABELS[shown.status]}`
      }
      className="max-w-xl"
      onCloseAutoFocus={handleCloseAutoFocus}
    >
      {shown && (
        <TaskForm
          key={shown.id}
          task={shown}
          onDeleted={() => {
            deletedRef.current = true;
            onOpenChange(false);
          }}
        />
      )}
    </Sheet>
  );
}
