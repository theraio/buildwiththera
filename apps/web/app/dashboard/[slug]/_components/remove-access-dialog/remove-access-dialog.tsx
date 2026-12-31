"use client";

import { useRef, useState } from "react";
import { Button, Dialog } from "~/components/ui";
import { useToast } from "~/hooks/use-toast";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { getErrorMessage } from "~/utils/error-message";
import type { RemoveAccessDialogProps } from "./types";

export default function RemoveAccessDialog({
  access,
  clientId,
  onClose,
  onRemoved,
}: RemoveAccessDialogProps) {
  const invalidate = useInvalidate();
  const toast = useToast();
  const [formError, setFormError] = useState<string>();
  const cancelRef = useRef<HTMLButtonElement>(null);

  const removeAccess = trpc.access.remove.useMutation({
    onSuccess: async () => {
      toast.success("Access removed");
      await invalidate(trpc.access.list, { clientId });
      onClose();
      onRemoved();
    },
    onError: (error) => setFormError(getErrorMessage(error.message)),
  });

  function handleOpenChange(next: boolean) {
    if (next) return;
    setFormError(undefined);
    onClose();
  }

  return (
    <Dialog
      open={access !== null}
      onOpenChange={handleOpenChange}
      // Cancel first: the safe choice, not the destructive one, takes focus.
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        cancelRef.current?.focus();
      }}
      title="Remove access"
      description={
        access
          ? `${access.email} will be signed out and won't be able to open this client's portal. This can't be undone, but you can add the email again.`
          : undefined
      }
    >
      {formError && (
        <p role="alert" className="text-sm text-foreground">
          {formError}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button
          ref={cancelRef}
          type="button"
          variant="outline"
          onClick={() => handleOpenChange(false)}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={removeAccess.isPending}
          onClick={() => access && removeAccess.mutate({ id: access.id })}
        >
          Remove access
        </Button>
      </div>
    </Dialog>
  );
}
