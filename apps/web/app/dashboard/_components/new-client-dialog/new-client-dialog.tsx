"use client";

import { createClientInputSchema } from "@thera/contracts/clients";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Dialog } from "~/components/ui";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { useFocusFirstInvalid } from "../../_hooks/use-focus-first-invalid";
import { requestHeadingFocus } from "../../_utils/focus-request";
import {
  getErrorMessage,
  getFieldMessages,
} from "../../_utils/get-error-message";
import { getWorkspacePath } from "../../_utils/paths";
import FormField from "../form-field";
import { NEW_CLIENT_FIELD_IDS } from "./constants";

export default function NewClientDialog() {
  const router = useRouter();
  const invalidate = useInvalidate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const { formRef, focusFirstInvalid } = useFocusFirstInvalid();

  const createClient = trpc.client.create.useMutation({
    onSuccess: async (created) => {
      await invalidate(trpc.client.list);
      handleOpenChange(false);
      requestHeadingFocus();
      router.push(getWorkspacePath(created.slug));
    },
    onError: (error) => setFormError(getErrorMessage(error.message)),
  });

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setName("");
      setContactEmail("");
      setFieldErrors({});
      setFormError(undefined);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);

    const parsed = createClientInputSchema.safeParse({ name, contactEmail });
    if (!parsed.success) {
      setFieldErrors(getFieldMessages(parsed.error));
      focusFirstInvalid();
      return;
    }

    setFieldErrors({});
    createClient.mutate(parsed.data);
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
        <form
          ref={formRef}
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          <FormField
            id={NEW_CLIENT_FIELD_IDS.name}
            label="Name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={fieldErrors.name}
            autoComplete="off"
          />
          <FormField
            id={NEW_CLIENT_FIELD_IDS.contactEmail}
            label="Contact email"
            type="email"
            value={contactEmail}
            onChange={(event) => setContactEmail(event.target.value)}
            error={fieldErrors.contactEmail}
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
            <Button type="submit" disabled={createClient.isPending}>
              Create client
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
