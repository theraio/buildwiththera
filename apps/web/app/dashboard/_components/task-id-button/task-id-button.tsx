"use client";

import { Button } from "~/components/ui";
import { useCopyText } from "~/app/dashboard/_hooks/use-copy-text";
import { getTaskShortId } from "~/app/dashboard/_utils/task-id";
import type { TaskIdButtonProps } from "./types";

export default function TaskIdButton({ taskId }: TaskIdButtonProps) {
  const copyText = useCopyText();
  const shortId = getTaskShortId(taskId);

  function handleCopyId() {
    void copyText(shortId, `Copied ${shortId}`);
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={`Copy task ID ${shortId}`}
      onClick={handleCopyId}
      className="-mx-2 h-6 self-start px-2 text-xs font-medium text-muted-foreground tabular-nums hover:text-foreground"
    >
      {shortId}
    </Button>
  );
}
