"use client";

import { useRef } from "react";
import { getRepoFullName } from "~/app/dashboard/[slug]/github/_utils/get-repo-full-name";
import { Button, Dialog, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { UNLINK_REPO_SCHEMA } from "./constants";
import type { UnlinkRepoDialogProps } from "./types";
import { getUnlinkDescription } from "./utils";

export default function UnlinkRepoDialog({
  repo,
  onClose,
  onUnlinked,
}: UnlinkRepoDialogProps) {
  const invalidate = useInvalidate();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const fullNameRef = useRef("");
  const closedRef = useRef(false);
  const unlinkedRef = useRef<string>(null);
  const form = useForm({ schema: UNLINK_REPO_SCHEMA, defaultValues: {} });

  const unlink = trpc.github.unlink.useMutation({
    onSuccess: async () => {
      const fullName = fullNameRef.current;
      const wasClosed = closedRef.current;
      await invalidate(trpc.github.stats);
      if (wasClosed) {
        onUnlinked(fullName);
        return;
      }
      unlinkedRef.current = fullName;
      onClose();
    },
    onError: (error) => form.setError("root", { message: error.message }),
  });

  function handleOpenChange(next: boolean) {
    if (next) return;
    closedRef.current = true;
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
    const fullName = unlinkedRef.current;
    if (!fullName) return;
    unlinkedRef.current = null;
    event.preventDefault();
    onUnlinked(fullName);
  }

  function handleSubmit() {
    if (!repo || unlink.isPending) return;
    fullNameRef.current = getRepoFullName(repo);
    closedRef.current = false;
    unlink.mutate({ id: repo.id });
  }

  return (
    <Dialog
      open={repo !== null}
      onOpenChange={handleOpenChange}
      onOpenAutoFocus={handleOpenAutoFocus}
      onCloseAutoFocus={handleCloseAutoFocus}
      title="Unlink repository"
      description={getUnlinkDescription(repo)}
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
            aria-disabled={unlink.isPending || undefined}
            className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
          >
            Unlink repository
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}
