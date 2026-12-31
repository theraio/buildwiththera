"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROUTES } from "~/app/_constants/routes";
import { Button, Dialog, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { requestHeadingFocus } from "../../../_utils/focus-request";
import { getErrorMessage } from "../../../_utils/get-error-message";
import { DELETE_CLIENT_SCHEMA } from "./constants";
import type { DeleteClientDialogProps } from "./types";

export default function DeleteClientDialog({
  client,
}: DeleteClientDialogProps) {
  const router = useRouter();
  const invalidate = useInvalidate();
  const [open, setOpen] = useState(false);
  const form = useForm({
    schema: DELETE_CLIENT_SCHEMA,
    defaultValues: { confirmation: "" },
  });
  const isConfirmed = form.watch("confirmation") === client.name;

  const deleteClient = trpc.client.delete.useMutation({
    onSuccess: async () => {
      await invalidate(trpc.client.list);
      requestHeadingFocus();
      router.push(ROUTES.DASHBOARD);
    },
    onError: (error) => form.setError("root", { message: error.message }),
  });

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) form.reset();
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
        <Form
          form={form}
          onSubmit={() => deleteClient.mutate({ id: client.id })}
          getErrorMessage={getErrorMessage}
          className="flex flex-col gap-4"
        >
          <Form.Input
            name="confirmation"
            label={`Type "${client.name}" to confirm`}
            autoComplete="off"
          />
          <Form.Error />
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
              disabled={!isConfirmed || deleteClient.isPending}
            >
              Delete client
            </Button>
          </div>
        </Form>
      </Dialog>
    </>
  );
}
