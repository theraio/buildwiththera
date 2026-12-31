"use client";

import {
  CLIENT_ERRORS,
  CLIENT_STATUSES,
  updateClientInputSchema,
  type ClientStatus,
} from "@thera/contracts/clients";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, RadioGroup } from "~/components/ui";
import { useToast } from "~/hooks/use-toast";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import FormField from "../../../_components/form-field";
import { useFocusFirstInvalid } from "../../../_hooks/use-focus-first-invalid";
import {
  getErrorMessage,
  getFieldMessages,
} from "../../../_utils/get-error-message";
import { getWorkspacePath } from "../../../_utils/paths";
import { STATUS_ITEMS, STATUS_LEGEND_ID } from "./constants";
import type { ClientSettingsFormProps } from "./types";

function isClientStatus(value: string): value is ClientStatus {
  return (CLIENT_STATUSES as readonly string[]).includes(value);
}

export default function ClientSettingsForm({
  client,
}: ClientSettingsFormProps) {
  const router = useRouter();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [name, setName] = useState(client.name);
  const [contactEmail, setContactEmail] = useState(client.contactEmail);
  const [status, setStatus] = useState<ClientStatus>(client.status);
  const [slug, setSlug] = useState(client.slug);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const { formRef, focusFirstInvalid } = useFocusFirstInvalid();

  const updateClient = trpc.client.update.useMutation({
    onSuccess: async (updated) => {
      toast.success("Client updated");
      // Leave the old URL before refetching it: the client is no longer there.
      if (updated.slug !== client.slug) {
        router.replace(`${getWorkspacePath(updated.slug)}/settings`);
      }
      await Promise.all([
        invalidate(trpc.client.list),
        invalidate(trpc.client.get, { slug: client.slug }),
      ]);
    },
    onError: (error) => {
      if (
        error.message === CLIENT_ERRORS.slugTaken ||
        error.message === CLIENT_ERRORS.slugReserved
      ) {
        setFieldErrors({ slug: getErrorMessage(error.message) });
        focusFirstInvalid();
      } else {
        setFormError(getErrorMessage(error.message));
      }
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);

    const parsed = updateClientInputSchema.safeParse({
      id: client.id,
      name,
      contactEmail,
      status,
      slug,
    });
    if (!parsed.success) {
      setFieldErrors(getFieldMessages(parsed.error));
      focusFirstInvalid();
      return;
    }

    setFieldErrors({});
    updateClient.mutate(parsed.data);
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      className="flex flex-col gap-4"
    >
      <FormField
        id="client-name"
        label="Name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={fieldErrors.name}
      />
      <FormField
        id="client-contact-email"
        label="Contact email"
        type="email"
        value={contactEmail}
        onChange={(event) => setContactEmail(event.target.value)}
        error={fieldErrors.contactEmail}
      />
      <fieldset className="flex flex-col gap-2">
        <legend
          id={STATUS_LEGEND_ID}
          className="mb-1.5 text-sm font-medium text-foreground"
        >
          Status
        </legend>
        <RadioGroup
          name="client-status"
          aria-labelledby={STATUS_LEGEND_ID}
          orientation="horizontal"
          items={STATUS_ITEMS}
          value={status}
          onValueChange={(value) => isClientStatus(value) && setStatus(value)}
        />
      </fieldset>
      <FormField
        id="client-slug"
        label="URL slug"
        value={slug}
        onChange={(event) => setSlug(event.target.value)}
        error={fieldErrors.slug}
        autoCapitalize="none"
        spellCheck={false}
      />
      {formError && (
        <p role="alert" className="text-sm text-foreground">
          {formError}
        </p>
      )}
      <div>
        <Button type="submit" disabled={updateClient.isPending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
