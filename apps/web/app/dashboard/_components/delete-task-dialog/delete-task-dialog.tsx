"use client";

import { useRef } from "react";
import { Button, ConditionalContainer, Dialog } from "~/components/ui";
import type { DeleteTaskDialogProps } from "./types";

export default function DeleteTaskDialog({
  open,
  onOpenChange,
  taskTitle,
  pending,
  error,
  onConfirm,
}: DeleteTaskDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete task"
      // The safe choice has focus when the dialog opens, not the close button.
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        cancelRef.current?.focus();
      }}
      description={`This permanently deletes "${taskTitle}". This can't be undone.`}
    >
      <div className="flex flex-col gap-4">
        <ConditionalContainer conditional={Boolean(error)}>
          <p role="alert" className="text-sm text-foreground">
            {error}
          </p>
        </ConditionalContainer>
        <div className="flex justify-end gap-2">
          <Button
            ref={cancelRef}
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={onConfirm}
          >
            Delete task
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
