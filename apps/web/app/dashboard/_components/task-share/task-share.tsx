"use client";

import { LinkIcon } from "~/components/icons";
import { Button } from "~/components/ui";
import { TASK_QUERY_PARAM } from "~/app/dashboard/_constants/tasks";
import { getTasksPath } from "~/app/dashboard/_utils/paths";
import { getTaskShortId } from "~/app/dashboard/_utils/task-id";
import { useToast } from "~/hooks/use-toast";
import type { TaskShareProps } from "./types";

export default function TaskShare({ task }: TaskShareProps) {
  const toast = useToast();
  const shortId = getTaskShortId(task.id);

  async function copy(text: string, copied: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(copied);
    } catch {
      toast.error("Couldn't copy. Select it and copy it by hand.");
    }
  }

  function handleCopyId() {
    void copy(shortId, `Copied ${shortId}`);
  }

  // Always the client's board, which lists every task (My tasks leaves done ones out).
  function handleCopyLink() {
    const url = `${window.location.origin}${getTasksPath(task.client.slug)}?${TASK_QUERY_PARAM}=${task.id}`;
    void copy(url, "Link copied");
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Copy task ID ${shortId}`}
        onClick={handleCopyId}
        className="h-7 px-2 text-xs font-medium text-muted-foreground tabular-nums hover:text-foreground"
      >
        {shortId}
      </Button>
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
    </div>
  );
}
