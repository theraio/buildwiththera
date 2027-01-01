"use client";

import {
  taskCommentBodyInputSchema,
  type TaskCommentBodyInput,
} from "@thera/contracts/tasks";
import type { KeyboardEvent } from "react";
import { ArrowUpIcon } from "~/components/icons";
import { Button, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import CommentTextarea from "./comment-textarea";
import type { CommentComposerProps } from "./types";

export default function CommentComposer({ taskId }: CommentComposerProps) {
  const invalidate = useInvalidate();
  const form = useForm({
    schema: taskCommentBodyInputSchema,
    defaultValues: { body: "" },
  });
  const createComment = trpc.taskComment.create.useMutation({
    onSuccess: async () => {
      form.reset({ body: "" });
      await Promise.all([
        invalidate(trpc.taskComment.list),
        // Cards and rows show the comment count.
        invalidate(trpc.task.list),
      ]);
    },
    onError: (error) =>
      form.setError("root", { message: getErrorMessage(error.message) }),
  });

  function handleSubmit(values: TaskCommentBodyInput) {
    createComment.mutate({ taskId, body: values.body });
  }

  // ⌘/Ctrl + Enter sends, as in most comment boxes.
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void form.handleSubmit(handleSubmit)();
    }
  }

  return (
    <div
      onKeyDown={handleKeyDown}
      className="rounded-xl border border-input bg-card transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-4 focus-within:ring-action/35"
    >
      <Form
        form={form}
        onSubmit={handleSubmit}
        getErrorMessage={getErrorMessage}
        className="flex flex-col"
      >
        <Form.Field
          name="body"
          label="New comment"
          hideLabel
          className="[&>p]:px-3"
        >
          {CommentTextarea}
        </Form.Field>
        <div className="flex items-center justify-between gap-3 px-3 pt-1 pb-2">
          <span className="text-xs text-muted-foreground">
            Markdown · ⌘/Ctrl+Enter to send
          </span>
          <Button
            type="submit"
            size="icon"
            aria-label="Send comment"
            disabled={createComment.isPending}
            className="size-8 [&_svg]:size-4"
          >
            <ArrowUpIcon />
          </Button>
        </div>
        <div className="px-3 pb-2 empty:hidden">
          <Form.Error />
        </div>
      </Form>
    </div>
  );
}
