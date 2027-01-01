import { MessageSquareIcon } from "~/components/icons";
import { ConditionalContainer } from "~/components/ui";
import { DATE_FORMATS, formatDate, parseDateOnly } from "~/utils/date";
import { cn } from "~/utils/cn";
import { FOCUS_RING } from "~/utils/focus-ring";
import TaskPriorityBadge from "~/app/dashboard/_components/task-priority-badge";
import type { TaskCardProps } from "./types";

export default function TaskCard({
  task,
  handle,
  menu,
  onOpen,
  state = "idle",
}: TaskCardProps) {
  const isPlaceholder = state === "placeholder";
  const dueLabel = task.dueDate
    ? formatDate(parseDateOnly(task.dueDate), DATE_FORMATS.MEDIUM)
    : undefined;

  return (
    // Borders use `input` (3.5:1 on the column), not `border` (1.3:1): the card's edge and the
    // drop slot must be visible shapes. The slot is a dashed `primary` outline.
    <div
      className={cn(
        "flex items-stretch rounded-xl border bg-card text-card-foreground",
        isPlaceholder
          ? // The grip is hidden in the slot but keeps focus during a keyboard drag: the slot shows it.
            "border-2 border-dashed border-primary bg-transparent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-solid has-focus-visible:outline-primary"
          : "border-input",
        state === "overlay" && "cursor-grabbing shadow-xl",
      )}
    >
      <div className={cn("flex shrink-0", isPlaceholder && "opacity-0")}>
        {handle}
      </div>
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col items-start gap-2 py-3 pr-3",
          isPlaceholder && "invisible",
        )}
      >
        <button
          type="button"
          onClick={onOpen}
          data-task-open={task.id}
          tabIndex={onOpen ? 0 : -1}
          className={cn(
            "w-full rounded-sm text-left text-sm font-medium break-words text-foreground hover:underline",
            FOCUS_RING,
          )}
        >
          {task.title}
        </button>
        <div className="flex flex-wrap items-center gap-1.5">
          <TaskPriorityBadge priority={task.priority} />
          <ConditionalContainer conditional={Boolean(dueLabel)}>
            <span className="text-xs text-muted-foreground">
              Due {dueLabel}
            </span>
          </ConditionalContainer>
          <ConditionalContainer conditional={task.commentCount > 0}>
            <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
              <MessageSquareIcon className="size-3.5" />
              {task.commentCount}
              <span className="sr-only">
                {task.commentCount === 1 ? " comment" : " comments"}
              </span>
            </span>
          </ConditionalContainer>
        </div>
        <ConditionalContainer conditional={task.labels.length > 0}>
          <ul aria-label="Labels" className="flex flex-wrap gap-1">
            {task.labels.map((label) => (
              <li
                key={label}
                className="max-w-full truncate rounded-full border border-input px-2 py-0.5 text-xs text-muted-foreground"
              >
                {label}
              </li>
            ))}
          </ul>
        </ConditionalContainer>
      </div>
      <ConditionalContainer conditional={Boolean(menu)}>
        <div className={cn("shrink-0 p-1", isPlaceholder && "invisible")}>
          {menu}
        </div>
      </ConditionalContainer>
    </div>
  );
}
