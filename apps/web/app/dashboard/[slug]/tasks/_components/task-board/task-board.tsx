"use client";

import { TASK_STATUSES } from "@thera/contracts/tasks";
import { trpc } from "~/widgets/trpc/client";
import { getErrorMessage } from "~/utils/error-message";
import TaskBoardView from "~/app/dashboard/[slug]/tasks/_components/task-board-view";
import TaskListView from "~/app/dashboard/[slug]/tasks/_components/task-list-view";
import type { TaskBoardProps } from "./types";

export default function TaskBoard({ clientId, view }: TaskBoardProps) {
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

  if (view === "list")
    return <TaskListView clientId={clientId} tasks={tasks} />;

  return <TaskBoardView clientId={clientId} tasks={tasks} />;
}
