"use client";

import type { TaskPriority } from "@thera/contracts/tasks";
import { Select } from "~/components/ui";
import { TASK_PRIORITIES_HIGH_FIRST } from "~/app/dashboard/_constants/tasks";
import TaskPriorityLabel from "~/app/dashboard/_components/task-priority-label";
import { useToast } from "~/hooks/use-toast";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import type { TaskPrioritySelectProps } from "./types";

export default function TaskPrioritySelect({
  task,
  className,
}: TaskPrioritySelectProps) {
  const toast = useToast();
  const invalidate = useInvalidate();
  const updateTask = trpc.task.update.useMutation({
    onSuccess: () => invalidate(trpc.task.list),
    onError: (error) => toast.error(getErrorMessage(error.message)),
  });
  const options = TASK_PRIORITIES_HIGH_FIRST.map((priority) => ({
    value: priority,
    label: <TaskPriorityLabel priority={priority} />,
  }));

  function handlePriorityChange(priority: string) {
    updateTask.mutate({ id: task.id, priority: priority as TaskPriority });
  }

  return (
    <Select
      aria-label={`Priority of ${task.title}`}
      value={task.priority}
      options={options}
      onValueChange={handlePriorityChange}
      disabled={updateTask.isPending}
      className={className}
    />
  );
}
