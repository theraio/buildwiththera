"use client";

import { MessageSquareIcon } from "~/components/icons";
import { ConditionalContainer } from "~/components/ui";
import TaskPrioritySelect from "~/app/dashboard/_components/task-priority-select";
import { TASK_LIST_GRID } from "~/app/dashboard/[slug]/tasks/_constants/task-list-columns";
import { getTaskShortId } from "~/app/dashboard/_utils/task-id";
import { cn } from "~/utils/cn";
import { DATE_FORMATS, formatDate, parseDateOnly } from "~/utils/date";
import { FOCUS_RING } from "~/utils/focus-ring";
import type { TaskListRowProps } from "./types";

const COMPACT_SELECT =
  "h-8 w-auto gap-1 rounded-full border-transparent px-2.5 text-xs font-medium hover:border-input";

export default function TaskListRow({
  task,
  handle,
  menu,
  onOpen,
  state = "idle",
}: TaskListRowProps) {
  const isPlaceholder = state === "placeholder";

  return (
    <div
      className={cn(
        TASK_LIST_GRID,
        "min-h-11 bg-card pr-1",
        isPlaceholder && "bg-accent/60 [&>*:not(:first-child)]:invisible",
        state === "overlay" && "rounded-xl border border-input shadow-xl",
      )}
    >
      <div className={cn("flex self-stretch", isPlaceholder && "opacity-0")}>
        {handle}
      </div>
      <button
        type="button"
        onClick={onOpen}
        data-task-open={task.id}
        tabIndex={onOpen ? 0 : -1}
        className={cn(
          "truncate rounded-sm text-left text-sm font-medium text-foreground hover:underline",
          FOCUS_RING,
        )}
      >
        <span
          aria-hidden
          className="mr-2 text-xs font-normal text-muted-foreground tabular-nums"
        >
          {getTaskShortId(task.id)}
        </span>
        {task.title}
      </button>
      <TaskPrioritySelect task={task} className={COMPACT_SELECT} />
      <ul aria-label="Tags" className="flex min-w-0 gap-1 overflow-hidden">
        {task.labels.map((label) => (
          <li
            key={label}
            className="max-w-28 shrink-0 truncate rounded-full border border-input px-2 py-0.5 text-xs text-muted-foreground"
          >
            {label}
          </li>
        ))}
      </ul>
      <span className="text-sm text-muted-foreground">
        {task.dueDate
          ? formatDate(parseDateOnly(task.dueDate), DATE_FORMATS.MEDIUM)
          : "—"}
      </span>
      <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
        <ConditionalContainer conditional={task.commentCount > 0}>
          <MessageSquareIcon className="size-3.5" />
          {task.commentCount}
          <span className="sr-only">
            {task.commentCount === 1 ? " comment" : " comments"}
          </span>
        </ConditionalContainer>
      </span>
      <div className="flex justify-end">{menu}</div>
    </div>
  );
}
