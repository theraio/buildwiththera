"use client";

import { useRef } from "react";
import { Button, Dialog } from "~/components/ui";
import { PENDING_BUTTON } from "~/app/dashboard/_constants/pending-button";
import type { UnlinkRepoDialogProps } from "./types";

export default function UnlinkRepoDialog({
  repo,
  onOpenChange,
  onCloseAutoFocus,
  pending,
  error,
  onConfirm,
}: UnlinkRepoDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog
      open={Boolean(repo)}
      onOpenChange={onOpenChange}
      title="Unlink repository"
      onCloseAutoFocus={onCloseAutoFocus}
      // The safe choice has focus when the dialog opens, not the close button.
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        cancelRef.current?.focus();
      }}
      description={
        repo
          ? `This stops showing ${repo.owner}/${repo.name} for this client. The repository on GitHub isn't touched.`
          : undefined
      }
    >
      <div className="flex flex-col gap-4">
        {error && (
          <p role="alert" className="text-sm text-foreground">
            {error}
          </p>
        )}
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
            // aria-disabled, not disabled, so focus stays on the button while it saves.
            aria-disabled={pending || undefined}
            className={PENDING_BUTTON}
            onClick={() => {
              if (!pending) onConfirm();
            }}
          >
            Unlink repository
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
