"use client";

import { LinkIcon } from "~/components/icons";
import { Button } from "~/components/ui";
import { TASK_QUERY_PARAM } from "~/app/dashboard/_constants/tasks";
import { useCopyText } from "~/app/dashboard/_hooks/use-copy-text";
import { getTasksPath } from "~/app/dashboard/_utils/paths";
import type { TaskShareProps } from "./types";

export default function TaskShare({ task }: TaskShareProps) {
  const copyText = useCopyText();

  // Always the client's board, which lists every task (My tasks leaves done ones out).
  function handleCopyLink() {
    const url = `${window.location.origin}${getTasksPath(task.client.slug)}?${TASK_QUERY_PARAM}=${task.id}`;
    void copyText(url, "Link copied");
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Copy link to task"
      onClick={handleCopyLink}
      className="size-9 text-muted-foreground hover:text-foreground"
    >
      <LinkIcon />
    </Button>
  );
}
