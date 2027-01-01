import type { TaskCommentItem } from "~/app/dashboard/_types/task";

export interface CommentItemProps {
  comment: Pick<TaskCommentItem, "id" | "body" | "createdAt">;
  /** Removes the comment. */
  onDelete: (commentId: string) => void;
  /** This comment is being deleted. */
  deleting: boolean;
}
