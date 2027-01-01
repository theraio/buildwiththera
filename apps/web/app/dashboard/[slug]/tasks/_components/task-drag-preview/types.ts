import type { TaskItem } from "~/app/dashboard/_types/task";
import type { TaskView } from "~/app/dashboard/[slug]/tasks/_types/task-view";

export interface TaskDragPreviewProps {
  /** The card being dragged; nothing is shown without one. */
  task?: TaskItem;
  /** A card on the board, a row in the list. */
  view: TaskView;
}
