import { Button } from "~/components/ui";
import { XIcon } from "~/components/icons";
import { formatRelativeTime } from "~/utils/date";
import CommentBody from "../comment-body";
import type { CommentItemProps } from "./types";

export default function CommentItem({
  comment,
  onDelete,
  deleting,
}: CommentItemProps) {
  function handleDelete() {
    onDelete(comment.id);
  }

  return (
    <li className="group flex flex-col gap-1 rounded-xl border border-border bg-card px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">You</span> ·{" "}
          <time dateTime={new Date(comment.createdAt).toISOString()}>
            {formatRelativeTime(comment.createdAt)}
          </time>
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Delete comment"
          disabled={deleting}
          onClick={handleDelete}
          className="size-7 text-muted-foreground opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
        >
          <XIcon />
        </Button>
      </div>
      <CommentBody markdown={comment.body} />
    </li>
  );
}
