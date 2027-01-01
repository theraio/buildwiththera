"use client";

import TaskStatusDot from "~/app/dashboard/_components/task-status-dot";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useId } from "react";
import { TASK_STATUS_LABELS } from "~/app/dashboard/_constants/tasks";
import { cn } from "~/utils/cn";
import AddTaskForm from "~/app/dashboard/[slug]/tasks/_components/add-task-form";
import SortableTaskCard from "~/app/dashboard/[slug]/tasks/_components/sortable-task-card";
import type { BoardColumnProps } from "./types";

export default function BoardColumn({
  clientId,
  status,
  taskIds,
  tasksById,
  onOpenTask,
  onMoveTask,
}: BoardColumnProps) {
  const headingId = useId();
  // The column is a drop target of its own, so a card can land in an empty one.
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const cards = taskIds.flatMap((id, index) => {
    const task = tasksById.get(id);
    return task ? [{ task, index }] : [];
  });

  return (
    <section
      aria-labelledby={headingId}
      className="flex w-72 shrink-0 flex-col gap-3 rounded-2xl bg-secondary p-3"
    >
      <h2
        id={headingId}
        className="flex items-center justify-between px-1 text-sm font-semibold text-foreground"
      >
        <span className="flex items-center gap-2">
          <TaskStatusDot status={status} />
          {TASK_STATUS_LABELS[status]}
        </span>
        <span className="text-xs font-normal text-muted-foreground">
          <span className="sr-only">Tasks: </span>
          {taskIds.length}
        </span>
      </h2>
      <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
        <ul
          ref={setNodeRef}
          aria-labelledby={headingId}
          className={cn(
            "flex min-h-12 flex-col gap-2 rounded-xl",
            isOver &&
              "outline-2 outline-dashed outline-offset-2 outline-primary",
          )}
        >
          {cards.map(({ task, index }) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              index={index}
              count={taskIds.length}
              onOpen={() => onOpenTask(task.id)}
              onMove={(status, to) => onMoveTask(task.id, status, to)}
            />
          ))}
        </ul>
      </SortableContext>
      <AddTaskForm clientId={clientId} status={status} />
    </section>
  );
}
