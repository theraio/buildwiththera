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
        // Transparent sides line the columns up with the rows inside the bordered groups.
        "sticky top-0 z-10 h-9 border-x border-b border-x-transparent border-b-border bg-background pr-1 text-xs font-medium text-muted-foreground",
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
