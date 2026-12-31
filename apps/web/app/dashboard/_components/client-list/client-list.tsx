"use client";

import Link from "next/link";
import { Avatar } from "~/components/ui";
import { formatRelativeTime } from "~/utils/date";
import { trpc } from "~/widgets/trpc/client";
import { getErrorMessage } from "../../_utils/get-error-message";
import { getInitials } from "../../_utils/get-initials";
import { getWorkspacePath } from "../../_utils/paths";
import { FOCUS_RING_INSET } from "../../_constants/focus-ring";
import ClientStatusBadge from "../client-status-badge";

export default function ClientList() {
  const { data: clients, isPending, error } = trpc.client.list.useQuery();

  if (isPending) {
    return (
      <div
        role="status"
        className="flex flex-col gap-px overflow-hidden rounded-2xl border border-border"
      >
        <span className="sr-only">Loading clients</span>
        {[0, 1, 2].map((row) => (
          <div key={row} className="h-16 animate-pulse bg-muted" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <p role="alert" className="text-sm text-foreground">
        {getErrorMessage(error.message)}
      </p>
    );
  }

  if (clients.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
        <p className="text-sm font-semibold text-foreground">No clients yet</p>
        <p className="text-sm text-muted-foreground">
          Create your first client to open its workspace.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
      {clients.map((client) => (
        <li key={client.id}>
          <Link
            href={getWorkspacePath(client.slug)}
            className={`grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-card-foreground transition-colors hover:bg-secondary md:grid-cols-[auto_minmax(0,2fr)_auto_8rem_10rem] ${FOCUS_RING_INSET}`}
          >
            <Avatar
              size="sm"
              aria-hidden
              fallback={getInitials(client.name)}
              fallbackClassName="bg-secondary text-xs font-semibold text-secondary-foreground"
              className="row-span-2 md:row-span-1"
            />
            <span className="min-w-0">
              <span
                title={client.name}
                className="block truncate text-sm font-semibold"
              >
                {client.name}
              </span>
              <span
                title={client.contactEmail}
                className="block truncate text-xs text-muted-foreground"
              >
                {client.contactEmail}
              </span>
            </span>
            <ClientStatusBadge status={client.status} />
            <span className="col-start-2 text-xs text-muted-foreground md:col-start-auto md:text-sm">
              {client.openTaskCount} open{" "}
              {client.openTaskCount === 1 ? "task" : "tasks"}
            </span>
            <span className="col-start-3 text-right text-xs text-muted-foreground md:col-start-auto md:text-sm">
              {formatRelativeTime(client.lastActivity)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
