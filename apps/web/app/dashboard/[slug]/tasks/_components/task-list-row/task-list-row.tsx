"use client";

import {
  MAX_TASK_POSITION,
  type TaskPriority,
  type TaskStatus,
} from "@thera/contracts/tasks";
import { MessageSquareIcon } from "~/components/icons";
import { ConditionalContainer, Select } from "~/components/ui";
import {
  TASK_PRIORITY_OPTIONS,
  TASK_STATUS_OPTIONS,
} from "~/app/dashboard/_constants/tasks";
import { useToast } from "~/hooks/use-toast";
import { cn } from "~/utils/cn";
import { DATE_FORMATS, formatDate, parseDateOnly } from "~/utils/date";
import { getErrorMessage } from "~/utils/error-message";
import { FOCUS_RING } from "~/utils/focus-ring";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import type { TaskListRowProps } from "./types";

const COMPACT_SELECT =
  "h-8 w-auto gap-1 rounded-full border-transparent px-2.5 text-xs font-medium hover:border-input";

export default function TaskListRow({ task, onOpen }: TaskListRowProps) {
  const toast = useToast();
  const invalidate = useInvalidate();
  const onSettled = {
    onSuccess: () => invalidate(trpc.task.list),
    onError: (error: { message: string }) =>
      toast.error(getErrorMessage(error.message)),
  };
  const updateTask = trpc.task.update.useMutation(onSettled);
  const moveTask = trpc.task.move.useMutation(onSettled);

  function handleOpen() {
    onOpen(task.id);
  }

  function handlePriorityChange(priority: string) {
    updateTask.mutate({ id: task.id, priority: priority as TaskPriority });
  }

  // A new status puts the task at the bottom of that column; the server clamps the position.
  function handleStatusChange(status: string) {
    moveTask.mutate({
      id: task.id,
      status: status as TaskStatus,
      position: MAX_TASK_POSITION,
    });
  }

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-2 md:grid-cols-[7.5rem_minmax(0,1fr)_auto_auto_6.5rem_3rem]">
      <Select
        aria-label={`Status of ${task.title}`}
        value={task.status}
        options={TASK_STATUS_OPTIONS}
        onValueChange={handleStatusChange}
        disabled={moveTask.isPending}
        className={COMPACT_SELECT}
      />
      <button
        type="button"
        onClick={handleOpen}
        data-task-open={task.id}
        className={cn(
          "truncate rounded-sm text-left text-sm font-medium text-foreground hover:underline",
          FOCUS_RING,
        )}
      >
        {task.title}
      </button>
      <Select
        aria-label={`Priority of ${task.title}`}
        value={task.priority}
        options={TASK_PRIORITY_OPTIONS}
        onValueChange={handlePriorityChange}
        disabled={updateTask.isPending}
        className={COMPACT_SELECT}
      />
      <ul
        aria-label="Labels"
        className="col-span-3 flex min-w-0 flex-wrap gap-1 md:col-span-1 md:flex-nowrap"
      >
        {task.labels.map((label) => (
          <li
            key={label}
            className="max-w-32 truncate rounded-full border border-input px-2 py-0.5 text-xs text-muted-foreground"
          >
            {label}
          </li>
        ))}
      </ul>
      <span className="text-xs text-muted-foreground max-md:col-span-2 md:text-right">
        {task.dueDate
          ? formatDate(parseDateOnly(task.dueDate), DATE_FORMATS.MEDIUM)
          : "No date"}
      </span>
      <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground tabular-nums">
        <ConditionalContainer conditional={task.commentCount > 0}>
          <MessageSquareIcon className="size-3.5" />
          {task.commentCount}
          <span className="sr-only">
            {task.commentCount === 1 ? " comment" : " comments"}
          </span>
        </ConditionalContainer>
      </span>
    </li>
  );
}
