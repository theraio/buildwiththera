"use client";

import { trpc } from "~/widgets/trpc/client";
import { getErrorMessage } from "~/utils/error-message";
import ClientAccess from "../client-access";
import ClientSettingsForm from "../client-settings-form";
import DeleteClientDialog from "../delete-client-dialog";
import type { ClientSettingsProps } from "./types";

export default function ClientSettings({ slug }: ClientSettingsProps) {
  const { data: client, error } = trpc.client.get.useQuery({ slug });

  if (error) {
    return (
      <p role="alert" className="text-sm text-foreground">
        {getErrorMessage(error.message)}
      </p>
    );
  }

  if (!client) {
    return (
      <div
        role="status"
        className="h-64 rounded-2xl bg-muted motion-safe:animate-pulse"
      >
        <span className="sr-only">Loading settings</span>
      </div>
    );
  }

  return (
    <div className="flex max-w-xl flex-col gap-10">
      <section
        aria-labelledby="client-details-heading"
        className="flex flex-col gap-5 border-t border-border pt-8 first:border-t-0 first:pt-0"
      >
        <h2
          id="client-details-heading"
          className="text-base font-semibold text-foreground"
        >
          Details
        </h2>
        <ClientSettingsForm client={client} />
      </section>
      <section
        aria-labelledby="client-access-heading"
        className="flex flex-col gap-5 border-t border-border pt-8 first:border-t-0 first:pt-0"
      >
        <h2
          id="client-access-heading"
          className="text-base font-semibold text-foreground"
        >
          Client access
        </h2>
        <ClientAccess client={client} />
      </section>
      <section
        aria-labelledby="client-danger-heading"
        className="flex flex-col gap-3 rounded-2xl border border-destructive p-6"
      >
        <h2
          id="client-danger-heading"
          className="text-base font-semibold text-foreground"
        >
          Danger zone
        </h2>
        <p className="text-sm text-muted-foreground">
          Deleting a client removes its workspace and every page in it.
        </p>
        <div>
          <DeleteClientDialog client={client} />
        </div>
      </section>
    </div>
  );
}
