"use client";

import {
  MAX_TASK_POSITION,
  TASK_STATUSES,
  type TaskStatus,
} from "@thera/contracts/tasks";
import { Select } from "~/components/ui";
import { TASK_STATUS_LABELS } from "~/app/dashboard/_constants/tasks";
import TaskStatusDot from "~/app/dashboard/_components/task-status-dot";
import { useToast } from "~/hooks/use-toast";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import type { TaskStatusSelectProps } from "./types";

export default function TaskStatusSelect({
  task,
  className,
}: TaskStatusSelectProps) {
  const toast = useToast();
  const invalidate = useInvalidate();
  const moveTask = trpc.task.move.useMutation({
    onSuccess: () => invalidate(trpc.task.list),
    onError: (error) => toast.error(getErrorMessage(error.message)),
  });

  // A new status puts the task at the bottom of that column; the server clamps the position.
  function handleStatusChange(status: string) {
    moveTask.mutate({
      id: task.id,
      status: status as TaskStatus,
      position: MAX_TASK_POSITION,
    });
  }

  const options = TASK_STATUSES.map((status) => ({
    value: status,
    label: (
      <span className="flex items-center gap-2">
        <TaskStatusDot status={status} />
        {TASK_STATUS_LABELS[status]}
      </span>
    ),
  }));

  return (
    <Select
      aria-label={`Status of ${task.title}`}
      value={task.status}
      options={options}
      onValueChange={handleStatusChange}
      disabled={moveTask.isPending}
      className={className}
    />
  );
}
