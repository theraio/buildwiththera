"use client";

import { convertLeadInputSchema } from "@thera/contracts/leads";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Dialog, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { requestHeadingFocus } from "../../../../_utils/focus-request";
import { getPagePath } from "../../../../_utils/paths";
import type { ConvertLeadDialogProps } from "./types";

export default function ConvertLeadDialog({ lead }: ConvertLeadDialogProps) {
  const router = useRouter();
  const invalidate = useInvalidate();
  const [open, setOpen] = useState(false);
  const form = useForm({
    schema: convertLeadInputSchema,
    defaultValues: { id: lead.id, name: lead.name, contactEmail: "" },
  });

  const convertLead = trpc.lead.convert.useMutation({
    onSuccess: async ({ slug, pageId }) => {
      await Promise.all([
        invalidate(trpc.lead.get),
        invalidate(trpc.lead.list),
        invalidate(trpc.client.list),
      ]);
      handleOpenChange(false);
      requestHeadingFocus();
      router.push(getPagePath(slug, pageId));
    },
    onError: (error) => form.setError("root", { message: error.message }),
  });

  function handleOpen() {
    setOpen(true);
  }

  function handleCancel() {
    handleOpenChange(false);
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) form.reset();
  }

  return (
    <>
      <Button type="button" onClick={handleOpen}>
        Create client workspace
      </Button>
      <Dialog
        open={open}
        onOpenChange={handleOpenChange}
        title="Create client workspace"
        description="Creates the client with its four starter pages, fills the Analysis page from this lead and marks the lead as won."
      >
        <Form
          form={form}
          onSubmit={convertLead.mutate}
          getErrorMessage={getErrorMessage}
          className="flex flex-col gap-4"
        >
          <Form.Input name="name" label="Client name" autoComplete="off" />
          <Form.Input
            name="contactEmail"
            label="Contact email"
            type="email"
            autoComplete="off"
          />
          <Form.Error />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={convertLead.isPending}>
              {convertLead.isPending
                ? "Creating workspace…"
                : "Create workspace"}
            </Button>
          </div>
        </Form>
      </Dialog>
    </>
  );
}
