"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ROUTES } from "~/app/_constants/routes";
import { Button, Dialog } from "~/components/ui";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import FormField from "../../../_components/form-field";
import { getErrorMessage } from "../../../_utils/get-error-message";
import { requestHeadingFocus } from "../../../_utils/focus-request";
import { CONFIRM_FIELD_ID } from "./constants";
import type { DeleteClientDialogProps } from "./types";

export default function DeleteClientDialog({
  client,
}: DeleteClientDialogProps) {
  const router = useRouter();
  const invalidate = useInvalidate();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [formError, setFormError] = useState<string>();

  const deleteClient = trpc.client.delete.useMutation({
    onSuccess: async () => {
      await invalidate(trpc.client.list);
      requestHeadingFocus();
      router.push(ROUTES.DASHBOARD);
    },
    onError: (error) => setFormError(getErrorMessage(error.message)),
  });

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setConfirmation("");
      setFormError(undefined);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    deleteClient.mutate({ id: client.id });
  }

  return (
    <>
      <Button type="button" variant="destructive" onClick={() => setOpen(true)}>
        Delete client
      </Button>
      <Dialog
        open={open}
        onOpenChange={handleOpenChange}
        title="Delete client"
        description={`This permanently deletes ${client.name} and all of its pages. This can't be undone.`}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FormField
            id={CONFIRM_FIELD_ID}
            label={`Type "${client.name}" to confirm`}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
          />
          {formError && (
            <p role="alert" className="text-sm text-foreground">
              {formError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={confirmation !== client.name || deleteClient.isPending}
            >
              Delete client
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
