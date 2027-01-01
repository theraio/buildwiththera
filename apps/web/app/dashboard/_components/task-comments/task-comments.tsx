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
  const isEmpty = comments?.length === 0;

  function handleDelete(commentId: string) {
    deleteComment.mutate({ id: commentId });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-5">
        <h3 className="text-sm font-semibold text-foreground">Comments</h3>
        <ConditionalContainer conditional={Boolean(comments?.length)}>
          <span className="text-xs text-muted-foreground tabular-nums">
            {comments?.length}
          </span>
        </ConditionalContainer>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-5">
        <ConditionalContainer conditional={Boolean(error)}>
          <p role="alert" className="text-sm text-foreground">
            {getErrorMessage(error?.message)}
          </p>
        </ConditionalContainer>
        <ConditionalContainer conditional={!comments && !error}>
          <div role="status" className="flex flex-col gap-3">
            <span className="sr-only">Loading comments</span>
            <div className="h-4 w-32 animate-pulse rounded bg-muted" />
            <div className="h-12 animate-pulse rounded-lg bg-muted" />
          </div>
        </ConditionalContainer>
        <ConditionalContainer conditional={isEmpty}>
          <div className="my-auto flex flex-col gap-1.5 py-10 text-center">
            <p className="text-base font-semibold text-foreground">
              No comments yet
            </p>
            <p className="text-sm text-balance text-muted-foreground">
              Keep decisions, links and next steps here. Only you can see them;
              the client never does.
            </p>
          </div>
        </ConditionalContainer>
        <ConditionalContainer conditional={Boolean(comments?.length)}>
          <ol className="flex flex-col gap-5">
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
      </div>

      <div className="shrink-0 p-3">
        <CommentComposer taskId={taskId} />
      </div>
    </div>
  );
}
