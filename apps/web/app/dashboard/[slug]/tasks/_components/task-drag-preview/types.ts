import type { TaskItem } from "~/app/dashboard/_types/task";

export interface TaskDragPreviewProps {
  /** The card being dragged; nothing is shown without one. */
  task?: TaskItem;
}
