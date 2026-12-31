"use client";

import { useRef } from "react";
import { Button, Dialog, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { useToast } from "~/hooks/use-toast";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { REMOVE_ACCESS_SCHEMA } from "./constants";
import type { RemoveAccessDialogProps } from "./types";

export default function RemoveAccessDialog({
  access,
  clientId,
  onClose,
  onRemoved,
}: RemoveAccessDialogProps) {
  const invalidate = useInvalidate();
  const toast = useToast();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const removedRef = useRef(false);
  const form = useForm({ schema: REMOVE_ACCESS_SCHEMA, defaultValues: {} });

  const removeAccess = trpc.access.remove.useMutation({
    onSuccess: async () => {
      toast.success("Access removed");
      await invalidate(trpc.access.list, { clientId });
      removedRef.current = true;
      onClose();
    },
    onError: (error) => {
      form.setError("root", { message: error.message });
      cancelRef.current?.focus();
    },
  });

  function handleOpenChange(next: boolean) {
    if (next) return;
    form.reset();
    onClose();
  }

  function handleCancel() {
    handleOpenChange(false);
  }

  function handleOpenAutoFocus(event: Event) {
    event.preventDefault();
    cancelRef.current?.focus();
  }

  function handleCloseAutoFocus(event: Event) {
    if (!removedRef.current) return;
    removedRef.current = false;
    event.preventDefault();
    onRemoved();
  }

  function handleSubmit() {
    if (access && !removeAccess.isPending) {
      removeAccess.mutate({ id: access.id });
    }
  }

  return (
    <Dialog
      open={access !== null}
      onOpenChange={handleOpenChange}
      onOpenAutoFocus={handleOpenAutoFocus}
      onCloseAutoFocus={handleCloseAutoFocus}
      title="Remove access"
      description={
        access
          ? `${access.email} will be signed out and won't be able to open this client's portal. This can't be undone, but you can add the email again.`
          : undefined
      }
    >
      <Form
        form={form}
        onSubmit={handleSubmit}
        getErrorMessage={getErrorMessage}
        className="flex flex-col gap-4"
      >
        <Form.Error />
        <div className="flex justify-end gap-2">
          <Button
            ref={cancelRef}
            type="button"
            variant="outline"
            onClick={handleCancel}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="destructive"
            aria-disabled={removeAccess.isPending}
            className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
          >
            Remove access
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}
