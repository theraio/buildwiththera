"use client";

import { ConditionalContainer } from "~/components/ui";
import { useToast } from "~/hooks/use-toast";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import CommentComposer from "./comment-composer";
import CommentItem from "./comment-item";
import type { TaskCommentsProps } from "./types";

export default function TaskComments({ taskId }: TaskCommentsProps) {
  const toast = useToast();
  const invalidate = useInvalidate();
  const { data: comments, error } = trpc.taskComment.list.useQuery({ taskId });
  const deleteComment = trpc.taskComment.delete.useMutation({
    onSuccess: () =>
      Promise.all([
        invalidate(trpc.taskComment.list),
        invalidate(trpc.task.list),
      ]),
    onError: (mutationError) =>
      toast.error(getErrorMessage(mutationError.message)),
  });

  function handleDelete(commentId: string) {
    deleteComment.mutate({ id: commentId });
  }

  return (
    <section
      aria-labelledby="task-comments-heading"
      className="flex flex-col gap-3"
    >
      <h3
        id="task-comments-heading"
        className="flex items-baseline gap-2 text-sm font-semibold text-foreground"
      >
        Comments
        <span className="text-xs font-normal text-muted-foreground tabular-nums">
          {comments?.length ?? ""}
        </span>
      </h3>
      <p className="-mt-2 text-xs text-muted-foreground">
        Internal notes: the client never sees them.
      </p>
      <ConditionalContainer conditional={Boolean(error)}>
        <p role="alert" className="text-sm text-foreground">
          {getErrorMessage(error?.message)}
        </p>
      </ConditionalContainer>
      <ConditionalContainer conditional={!comments && !error}>
        <div role="status" className="h-16 animate-pulse rounded-xl bg-muted">
          <span className="sr-only">Loading comments</span>
        </div>
      </ConditionalContainer>
      <ConditionalContainer conditional={Boolean(comments?.length)}>
        <ol className="flex flex-col gap-2">
          {(comments ?? []).map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              onDelete={handleDelete}
              deleting={
                deleteComment.isPending &&
                deleteComment.variables?.id === comment.id
              }
            />
          ))}
        </ol>
      </ConditionalContainer>
      <CommentComposer taskId={taskId} />
    </section>
  );
}
