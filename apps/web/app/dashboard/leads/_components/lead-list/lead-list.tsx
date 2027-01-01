"use client";

import { useState } from "react";
import { ConditionalContainer } from "~/components/ui";
import { getErrorMessage } from "~/utils/error-message";
import { trpc } from "~/widgets/trpc/client";
import type { IncomeSort, LeadStatusFilter } from "../../_types/lead-list-view";
import { getVisibleLeads } from "../../_utils/get-visible-leads";
import IncomeSortHeader from "../income-sort-header";
import LeadRow from "../lead-row";
import LeadStatusFilterSelect from "../lead-status-filter";

const COLUMN_HEADER =
  "px-4 py-3 text-left text-xs font-medium text-muted-foreground";

export default function LeadList() {
  const { data: leads, isPending, error } = trpc.lead.list.useQuery();
  const [filter, setFilter] = useState<LeadStatusFilter>("open");
  const [sort, setSort] = useState<IncomeSort>(null);

  function handleToggleSort() {
    setSort((current) => (current === "asc" ? "desc" : "asc"));
  }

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

  if (leads.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
        <p className="text-sm font-semibold text-foreground">No leads yet</p>
        <p className="text-sm text-muted-foreground">
          Businesses Claude researches for you show up here.
        </p>
      </div>
    );
  }

  const visibleLeads = getVisibleLeads(leads, filter, sort);

  return (
    <div className="flex flex-col gap-4">
      <LeadStatusFilterSelect value={filter} onChange={setFilter} />
      <ConditionalContainer conditional={visibleLeads.length === 0}>
        <div className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <p className="text-sm font-semibold text-foreground">
            No leads match
          </p>
          <p className="text-sm text-muted-foreground">
            Try another status to see the rest.
          </p>
        </div>
      </ConditionalContainer>
      <ConditionalContainer conditional={visibleLeads.length > 0}>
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
                <IncomeSortHeader sort={sort} onToggle={handleToggleSort} />
                <th scope="col" className={COLUMN_HEADER}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleLeads.map((lead) => (
                <LeadRow key={lead.id} lead={lead} />
              ))}
            </tbody>
          </table>
        </div>
      </ConditionalContainer>
    </div>
  );
}
