"use client";

import { addAccessInputSchema } from "@thera/contracts/access";
import { useForm } from "~/hooks/use-form";
import AccessAddForm from "./access-add-form";
import AccessList from "./access-list";
import { ACCESS_SUMMARY } from "./constants";
import CopyPortalLink from "./copy-portal-link";
import type { ClientAccessProps } from "./types";

export default function ClientAccess({ client }: ClientAccessProps) {
  const form = useForm({
    schema: addAccessInputSchema,
    defaultValues: { clientId: client.id, email: "" },
  });

  function handleRemoved() {
    form.setFocus("email");
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{ACCESS_SUMMARY}</p>
      <CopyPortalLink slug={client.slug} />
      <AccessList clientId={client.id} onRemoved={handleRemoved} />
      <AccessAddForm form={form} clientId={client.id} />
    </div>
  );
}
