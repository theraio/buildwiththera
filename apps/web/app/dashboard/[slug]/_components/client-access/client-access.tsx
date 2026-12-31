"use client";

import {
  ACCESS_ERRORS,
  addAccessInputSchema,
  type Access,
} from "@thera/contracts/access";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "~/components/ui";
import { useToast } from "~/hooks/use-toast";
import { formatDate } from "~/utils/date";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { getPortalPath } from "~/app/_utils/get-portal-path";
import { useFocusFirstInvalid } from "~/hooks/use-focus-first-invalid";
import { getErrorMessage, getFieldMessages } from "~/utils/error-message";
import FormField from "~/components/form-field";
import RemoveAccessDialog from "../remove-access-dialog";
import { ACCESS_EMAIL_FIELD_ID } from "./constants";
import { useOrigin } from "./use-origin";
import type { ClientAccessProps } from "./types";

export default function ClientAccess({ client }: ClientAccessProps) {
  const invalidate = useInvalidate();
  const toast = useToast();
  const origin = useOrigin();
  const emailRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [removing, setRemoving] = useState<Pick<Access, "id" | "email"> | null>(
    null,
  );
  const { formRef, focusFirstInvalid } = useFocusFirstInvalid();
  const { data: entries, error } = trpc.access.list.useQuery({
    clientId: client.id,
  });

  const addAccess = trpc.access.add.useMutation({
    onSuccess: async () => {
      toast.success("Access added");
      setEmail("");
      await invalidate(trpc.access.list, { clientId: client.id });
      emailRef.current?.focus();
    },
    onError: (mutationError) => {
      if (
        mutationError.message === ACCESS_ERRORS.emailTaken ||
        mutationError.message === ACCESS_ERRORS.emailReserved ||
        mutationError.message === ACCESS_ERRORS.emailInvalid
      ) {
        setFieldErrors({ email: getErrorMessage(mutationError.message) });
        focusFirstInvalid();
      } else {
        setFormError(getErrorMessage(mutationError.message));
      }
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);

    const parsed = addAccessInputSchema.safeParse({
      clientId: client.id,
      email,
    });
    if (!parsed.success) {
      setFieldErrors(getFieldMessages(parsed.error));
      focusFirstInvalid();
      return;
    }

    setFieldErrors({});
    addAccess.mutate(parsed.data);
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(
        `${origin}${getPortalPath(client.slug)}`,
      );
      toast.success("Portal link copied");
    } catch {
      toast.error(
        "Couldn't copy the link. Select the address above and copy it.",
      );
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        These emails can sign in at the portal with a code we send them. They
        only see the pages you share from Onboarding, Contract and Analysis.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <code className="rounded-md bg-muted px-2 py-1 text-xs text-foreground">
          {origin}
          {getPortalPath(client.slug)}
        </code>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleCopyLink()}
        >
          Copy portal link
        </Button>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-foreground">
          {getErrorMessage(error.message)}
        </p>
      ) : !entries ? (
        <div
          role="status"
          className="h-16 rounded-2xl bg-muted motion-safe:animate-pulse"
        >
          <span className="sr-only">Loading client access</span>
        </div>
      ) : entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">No one has access yet.</p>
      ) : (
        <ul
          aria-label="Emails with access"
          className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card"
        >
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center justify-between gap-3 px-4 py-2"
            >
              <div className="flex min-w-0 flex-col">
                <span
                  title={entry.email}
                  className="truncate text-sm text-card-foreground"
                >
                  {entry.email}
                </span>
                <span className="text-xs text-muted-foreground">
                  Added {formatDate(new Date(entry.createdAt))}
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`Remove access for ${entry.email}`}
                onClick={() =>
                  setRemoving({ id: entry.id, email: entry.email })
                }
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-3"
      >
        <FormField
          ref={emailRef}
          id={ACCESS_EMAIL_FIELD_ID}
          label="Add an email"
          type="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors.email}
        />
        {formError && (
          <p role="alert" className="text-sm text-foreground">
            {formError}
          </p>
        )}
        <div>
          <Button type="submit" disabled={addAccess.isPending}>
            Add email
          </Button>
        </div>
      </form>

      <RemoveAccessDialog
        access={removing}
        clientId={client.id}
        onClose={() => setRemoving(null)}
        onRemoved={() => emailRef.current?.focus()}
      />
    </div>
  );
}
