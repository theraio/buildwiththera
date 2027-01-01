"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useId } from "react";
import { TASK_STATUS_LABELS } from "~/app/dashboard/_constants/tasks";
import { cn } from "~/utils/cn";
import AddTaskForm from "~/app/dashboard/[slug]/tasks/_components/add-task-form";
import SortableTaskRow from "~/app/dashboard/[slug]/tasks/_components/sortable-task-row";
import TaskListHeader from "~/app/dashboard/[slug]/tasks/_components/task-list-header";
import type { TaskListGroupProps } from "./types";

export default function TaskListGroup({
  clientId,
  status,
  taskIds,
  tasksById,
  onOpenTask,
  onMoveTask,
}: TaskListGroupProps) {
  const headingId = useId();
  // The group is a drop target of its own, so a row can land in an empty one.
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const rows = taskIds.flatMap((id, index) => {
    const task = tasksById.get(id);
    return task ? [{ task, index }] : [];
  });

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2
        id={headingId}
        className="flex items-baseline gap-2 px-1 text-sm font-semibold text-foreground"
      >
        {TASK_STATUS_LABELS[status]}
        <span className="text-xs font-normal text-muted-foreground tabular-nums">
          {taskIds.length}
          <span className="sr-only">
            {taskIds.length === 1 ? " task" : " tasks"}
          </span>
        </span>
      </h2>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <TaskListHeader />
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          <ul
            ref={setNodeRef}
            aria-labelledby={headingId}
            className={cn(
              "flex min-h-11 flex-col divide-y divide-border",
              isOver && "bg-accent/40",
            )}
          >
            {rows.map(({ task, index }) => (
              <SortableTaskRow
                key={task.id}
                task={task}
                index={index}
                count={taskIds.length}
                onOpen={() => onOpenTask(task.id)}
                onMove={(to, at) => onMoveTask(task.id, to, at)}
              />
            ))}
          </ul>
        </SortableContext>
        <div className="border-t border-border px-2 py-1">
          <AddTaskForm clientId={clientId} status={status} />
        </div>
      </div>
    </section>
  );
}
