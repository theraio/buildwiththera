"use client";

import { getErrorMessage } from "~/utils/error-message";
import { trpc } from "~/widgets/trpc/client";
import LeadRow from "../lead-row";

const COLUMN_HEADER =
  "px-4 py-3 text-left text-xs font-medium text-muted-foreground";

export default function LeadList() {
  const { data: leads, isPending, error } = trpc.lead.list.useQuery();

  if (isPending) {
    return (
      <div
        role="status"
        className="flex flex-col gap-px overflow-hidden rounded-2xl border border-border"
      >
        <span className="sr-only">Loading leads</span>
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

  // Lost leads stay hidden until the status filter can bring them back.
  const openLeads = leads.filter((lead) => lead.status !== "lost");

  if (openLeads.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
        <p className="text-sm font-semibold text-foreground">No leads yet</p>
        <p className="text-sm text-muted-foreground">
          Businesses Claude researches for you show up here.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card text-card-foreground">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th scope="col" className={COLUMN_HEADER}>
              Name
            </th>
            <th scope="col" className={COLUMN_HEADER}>
              Sells
            </th>
            <th scope="col" className={COLUMN_HEADER}>
              Audience
            </th>
            <th scope="col" className={COLUMN_HEADER}>
              Income
            </th>
            <th scope="col" className={COLUMN_HEADER}>
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {openLeads.map((lead) => (
            <LeadRow key={lead.id} lead={lead} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
