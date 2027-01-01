import {
  TASK_LIST_COLUMNS,
  TASK_LIST_GRID,
} from "~/app/dashboard/[slug]/tasks/_constants/task-list-columns";
import { cn } from "~/utils/cn";

// Visual column names: each row's own controls carry their names for assistive tech.
export default function TaskListHeader() {
  return (
    <div
      aria-hidden
      className={cn(
        TASK_LIST_GRID,
        "h-9 border-b border-border pr-1 text-xs font-medium text-muted-foreground",
      )}
    >
      <span />
      {TASK_LIST_COLUMNS.map((column) => (
        <span key={column}>{column}</span>
      ))}
      <span />
    </div>
  );
}
