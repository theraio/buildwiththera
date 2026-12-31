"use client";

import { createClientInputSchema } from "@thera/contracts/clients";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Dialog, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { requestHeadingFocus } from "../../_utils/focus-request";
import { getErrorMessage } from "../../_utils/get-error-message";
import { getWorkspacePath } from "../../_utils/paths";

export default function NewClientDialog() {
  const router = useRouter();
  const invalidate = useInvalidate();
  const [open, setOpen] = useState(false);
  const form = useForm({
    schema: createClientInputSchema,
    defaultValues: { name: "", contactEmail: "" },
  });

  const createClient = trpc.client.create.useMutation({
    onSuccess: async (created) => {
      await invalidate(trpc.client.list);
      handleOpenChange(false);
      requestHeadingFocus();
      router.push(getWorkspacePath(created.slug));
    },
    onError: (error) => form.setError("root", { message: error.message }),
  });

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) form.reset();
  }

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        New client
      </Button>
      <Dialog
        open={open}
        onOpenChange={handleOpenChange}
        title="New client"
        description="Creates the client's workspace with its four starter pages."
      >
        <Form
          form={form}
          onSubmit={(values) => createClient.mutate(values)}
          getErrorMessage={getErrorMessage}
          className="flex flex-col gap-4"
        >
          <Form.Input name="name" label="Name" autoComplete="off" />
          <Form.Input
            name="contactEmail"
            label="Contact email"
            type="email"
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
            <Button type="submit" disabled={createClient.isPending}>
              Create client
            </Button>
          </div>
        </Form>
      </Dialog>
    </>
  );
}
