"use client";

import { useRef, useState } from "react";
import { SheetCore } from "~/components/ui/sheet";
import { TASK_STATUS_LABELS } from "~/app/dashboard/_constants/tasks";
import TaskForm from "~/app/dashboard/_components/task-form";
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

  function handleDeleted() {
    deletedRef.current = true;
    onOpenChange(false);
  }

  if (!shown) return null;

  return (
    <SheetCore open={task !== undefined} onOpenChange={onOpenChange}>
      <SheetCore.Content
        open={task !== undefined}
        onCloseAutoFocus={handleCloseAutoFocus}
        className="max-w-5xl gap-0 p-0"
      >
        <SheetCore.Title className="sr-only">Task details</SheetCore.Title>
        <SheetCore.Description className="sr-only">
          {`${shown.client.name} · ${TASK_STATUS_LABELS[shown.status]}`}
        </SheetCore.Description>
        <TaskForm key={shown.id} task={shown} onDeleted={handleDeleted} />
      </SheetCore.Content>
    </SheetCore>
  );
}
