import { Button } from "~/components/ui";
import { TrashIcon } from "~/components/icons";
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
    <li className="group flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-[10px] font-semibold text-secondary-foreground"
        >
          Y
        </span>
        <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">You</span>
          <span aria-hidden> · </span>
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
          className="size-7 text-muted-foreground opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [&_svg]:size-3.5"
        >
          <TrashIcon />
        </Button>
      </div>
      <div className="pl-8">
        <CommentBody markdown={comment.body} />
      </div>
    </li>
  );
}
