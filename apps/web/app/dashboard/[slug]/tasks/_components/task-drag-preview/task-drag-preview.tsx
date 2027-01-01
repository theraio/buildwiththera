import TaskListRow from "~/app/dashboard/[slug]/tasks/_components/task-list-row";
import TaskCard from "~/app/dashboard/[slug]/tasks/_components/task-card";
import { GripVerticalIcon } from "~/components/icons";
import type { TaskDragPreviewProps } from "./types";

export default function TaskDragPreview({ task, view }: TaskDragPreviewProps) {
  if (!task) return null;

  if (view === "list") {
    return (
      <div aria-hidden>
        <TaskListRow
          task={task}
          state="overlay"
          handle={
            <span className="grid w-8 place-items-center text-muted-foreground">
              <GripVerticalIcon className="size-4" />
            </span>
          }
        />
      </div>
    );
  }

  // The copy that follows the pointer repeats the card: hidden from assistive tech.
  return (
    <div aria-hidden>
      <TaskCard
        task={task}
        state="overlay"
        handle={
          <span className="grid w-8 place-items-center text-muted-foreground">
            <GripVerticalIcon className="size-4" />
          </span>
        }
      />
    </div>
  );
}
