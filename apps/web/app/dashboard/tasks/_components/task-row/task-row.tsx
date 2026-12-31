import Link from "next/link";
import TaskPriorityBadge from "~/app/dashboard/_components/task-priority-badge";
import { FOCUS_RING } from "~/app/dashboard/_constants/focus-ring";
import { getTasksPath } from "~/app/dashboard/_utils/paths";
import { cn } from "~/utils/cn";
import { DATE_FORMATS, formatDate, parseDateOnly } from "~/utils/date";
import type { TaskRowProps } from "./types";

export default function TaskRow({ task, onOpen }: TaskRowProps) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto_7rem]">
      <button
        type="button"
        onClick={() => onOpen(task.id)}
        data-task-open={task.id}
        className={cn(
          "col-span-2 rounded-sm text-left text-sm font-medium break-words text-foreground hover:underline md:col-span-1",
          FOCUS_RING,
        )}
      >
        {task.title}
      </button>
      <Link
        href={getTasksPath(task.client.slug)}
        title={task.client.name}
        className={cn(
          "truncate rounded-sm text-sm text-muted-foreground hover:text-foreground hover:underline",
          FOCUS_RING,
        )}
      >
        {task.client.name}
      </Link>
      <TaskPriorityBadge priority={task.priority} />
      <span className="col-start-2 text-right text-xs text-muted-foreground md:col-start-auto md:text-sm">
        {task.dueDate
          ? formatDate(parseDateOnly(task.dueDate), DATE_FORMATS.MEDIUM)
          : "No date"}
      </span>
    </li>
  );
}
