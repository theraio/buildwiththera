"use client";

import { useState } from "react";
import RemoveAccessDialog from "~/app/dashboard/[slug]/_components/remove-access-dialog";
import type { RemovableAccess } from "~/app/dashboard/[slug]/_components/remove-access-dialog/types";
import { ConditionalContainer } from "~/components/ui";
import { getErrorMessage } from "~/utils/error-message";
import { trpc } from "~/widgets/trpc/client";
import AccessItem from "./access-item";
import type { AccessListProps } from "./types";

export default function AccessList({ clientId, onRemoved }: AccessListProps) {
  const [removing, setRemoving] = useState<RemovableAccess | null>(null);
  const { data: entries, error } = trpc.access.list.useQuery({ clientId });
  const items = entries ?? [];

  function handleClose() {
    setRemoving(null);
  }

  return (
    <>
      <ConditionalContainer conditional={Boolean(error)}>
        <p role="alert" className="text-sm text-foreground">
          {getErrorMessage(error?.message)}
        </p>
      </ConditionalContainer>
      <ConditionalContainer conditional={!error && !entries}>
        <div
          role="status"
          className="h-16 rounded-2xl bg-muted motion-safe:animate-pulse"
        >
          <span className="sr-only">Loading client access</span>
        </div>
      </ConditionalContainer>
      <ConditionalContainer conditional={!error && entries?.length === 0}>
        <p className="text-sm text-muted-foreground">No one has access yet.</p>
      </ConditionalContainer>
      <ConditionalContainer conditional={!error && items.length > 0}>
        <ul
          aria-label="Emails with access"
          className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card"
        >
          {items.map((entry) => (
            <AccessItem key={entry.id} entry={entry} onRemove={setRemoving} />
          ))}
        </ul>
      </ConditionalContainer>
      <RemoveAccessDialog
        access={removing}
        clientId={clientId}
        onClose={handleClose}
        onRemoved={onRemoved}
      />
    </>
  );
}
