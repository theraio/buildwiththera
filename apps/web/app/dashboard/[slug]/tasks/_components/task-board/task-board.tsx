"use client";

import { TASK_STATUSES } from "@thera/contracts/tasks";
import { trpc } from "~/widgets/trpc/client";
import { getErrorMessage } from "~/app/dashboard/_utils/get-error-message";
import TaskBoardView from "~/app/dashboard/[slug]/tasks/_components/task-board-view";
import type { TaskBoardProps } from "./types";

export default function TaskBoard({ clientId }: TaskBoardProps) {
  const {
    data: tasks,
    isPending,
    error,
  } = trpc.task.list.useQuery({ clientId });

  if (isPending) {
    return (
      <div role="status" className="flex gap-4 overflow-hidden">
        <span className="sr-only">Loading tasks</span>
        {TASK_STATUSES.map((status) => (
          <div
            key={status}
            className="h-64 w-72 shrink-0 animate-pulse rounded-2xl bg-muted"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <p role="alert" className="text-sm text-foreground">
        {getErrorMessage(error.message)}
      </p>
    );
  }

  return <TaskBoardView clientId={clientId} tasks={tasks} />;
}
