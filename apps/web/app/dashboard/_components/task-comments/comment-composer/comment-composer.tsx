"use client";

import { taskCommentBodySchema } from "@thera/contracts/tasks";
import { useState, type KeyboardEvent } from "react";
import { ArrowUpIcon } from "~/components/icons";
import { Button, ConditionalContainer } from "~/components/ui";
import {
  LazyRichTextEditor,
  blocksToMarkdown,
} from "~/components/widgets/rich-text-editor";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import type { CommentComposerProps } from "./types";

export default function CommentComposer({ taskId }: CommentComposerProps) {
  const invalidate = useInvalidate();
  const [blocks, setBlocks] = useState<unknown[]>([]);
  // Bumped after a send: the editor reads its content once, so a fresh one starts empty.
  const [editorKey, setEditorKey] = useState(0);
  const [error, setError] = useState<string>();
  const createComment = trpc.taskComment.create.useMutation({
    onSuccess: async () => {
      setBlocks([]);
      setEditorKey((key) => key + 1);
      await Promise.all([
        invalidate(trpc.taskComment.list),
        // Cards and rows show the comment count.
        invalidate(trpc.task.list),
      ]);
    },
    onError: (mutationError) =>
      setError(getErrorMessage(mutationError.message)),
  });

  // The editor's blocks are stored as Markdown, the comment's format.
  async function send() {
    if (createComment.isPending) return;
    const markdown = (await blocksToMarkdown(blocks)).trim();
    if (!markdown) return;
    const parsed = taskCommentBodySchema.safeParse(markdown);
    if (!parsed.success) {
      setError(getErrorMessage(parsed.error.issues[0]?.message));
      return;
    }
    setError(undefined);
    createComment.mutate({ taskId, body: parsed.data });
  }

  function handleSend() {
    void send();
  }

  // ⌘/Ctrl + Enter sends, as in most comment boxes; plain Enter makes a new line.
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void send();
    }
  }

  return (
    <div
      onKeyDown={handleKeyDown}
      className="flex flex-col rounded-xl border border-input bg-card transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-4 focus-within:ring-action/35"
    >
      <div className="max-h-56 min-h-14 overflow-y-auto px-3 pt-2 text-sm [&_[role=status]]:h-10">
        <LazyRichTextEditor
          key={editorKey}
          initialContent={[]}
          onContentChange={setBlocks}
          compact
          focusOutline={false}
          aria-label="New comment"
        />
      </div>
      <ConditionalContainer conditional={Boolean(error)}>
        <p
          role="alert"
          className="flex items-center gap-1.5 px-3 text-xs text-foreground"
        >
          <span
            aria-hidden
            className="size-1.5 shrink-0 rounded-full bg-destructive"
          />
          {error}
        </p>
      </ConditionalContainer>
      <div className="flex items-center justify-between gap-3 px-3 pt-1 pb-2">
        <span className="text-xs text-muted-foreground">
          Type / for formatting · ⌘/Ctrl+Enter to send
        </span>
        <Button
          type="button"
          size="icon"
          aria-label="Send comment"
          disabled={createComment.isPending}
          onClick={handleSend}
          className="size-8 [&_svg]:size-4"
        >
          <ArrowUpIcon />
        </Button>
      </div>
    </div>
  );
}
