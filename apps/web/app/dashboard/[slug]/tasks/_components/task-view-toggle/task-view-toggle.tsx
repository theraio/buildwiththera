import Link from "next/link";
import { ListIcon, SquareKanbanIcon } from "~/components/icons";
import { cn } from "~/utils/cn";
import { FOCUS_RING } from "~/utils/focus-ring";
import type { TaskViewToggleProps } from "./types";

const OPTION_CLASS = `flex h-8 items-center gap-1.5 rounded-full px-3 text-sm transition-colors [&_svg]:size-4 ${FOCUS_RING}`;

export default function TaskViewToggle({
  tasksPath,
  view,
}: TaskViewToggleProps) {
  return (
    <nav
      aria-label="Task view"
      className="flex items-center gap-1 rounded-full border border-border bg-card p-1"
    >
      <Link
        href={tasksPath}
        aria-current={view === "board" ? "page" : undefined}
        className={cn(
          OPTION_CLASS,
          view === "board"
            ? "bg-primary font-medium text-primary-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <SquareKanbanIcon />
        Board
      </Link>
      <Link
        href={`${tasksPath}?view=list`}
        aria-current={view === "list" ? "page" : undefined}
        className={cn(
          OPTION_CLASS,
          view === "list"
            ? "bg-primary font-medium text-primary-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <ListIcon />
        List
      </Link>
    </nav>
  );
}
