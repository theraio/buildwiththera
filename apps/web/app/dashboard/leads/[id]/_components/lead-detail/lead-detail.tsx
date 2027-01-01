"use client";

import { isNotFoundError } from "~/app/dashboard/_utils/is-not-found-error";
import { getErrorMessage } from "~/utils/error-message";
import { FOCUS_RING } from "~/utils/focus-ring";
import { trpc } from "~/widgets/trpc/client";
import LeadStatusBadge from "../../../_components/lead-status-badge";
import { formatIncome } from "../../../_utils/format-income";
import BackToLeads from "../back-to-leads";
import LeadNotes from "../lead-notes";
import LeadSection from "../lead-section";
import LeadSources from "../lead-sources";
import LeadStatusSelect from "../lead-status-select";
import LeadWorkspaceAction from "../lead-workspace-action";
import { INSTAGRAM_URL, LEAD_SECTIONS } from "./constants";
import type { LeadDetailProps } from "./types";

export default function LeadDetail({ id }: LeadDetailProps) {
  const { data: lead, isPending, error } = trpc.lead.get.useQuery({ id });

  if (isPending) {
    return (
      <div role="status" className="flex flex-col gap-4">
        <span className="sr-only">Loading lead</span>
        <div className="h-8 w-64 animate-pulse rounded-md bg-muted" />
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (error) {
    const notFound = isNotFoundError(error);

    return (
      <div className="flex flex-col items-start gap-4">
        <BackToLeads />
        <div role="alert" className="flex flex-col gap-1">
          <h1
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight text-foreground outline-none"
          >
            {notFound ? "Lead not found" : "Couldn't load this lead"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {notFound
              ? "It may have been removed, or the link is wrong."
              : getErrorMessage(error.message)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <article className="flex flex-col gap-8">
      <BackToLeads />
      <header className="flex flex-col gap-2">
        <h1
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight text-balance text-foreground outline-none md:text-3xl"
        >
          {lead.name}
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={`${INSTAGRAM_URL}/${lead.instagramHandle}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`rounded-sm text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground ${FOCUS_RING}`}
          >
            @{lead.instagramHandle}
          </a>
          <LeadStatusBadge status={lead.status} />
          <LeadStatusSelect lead={lead} />
          <LeadWorkspaceAction lead={lead} />
        </div>
      </header>
      {LEAD_SECTIONS.map(({ title, field }) => (
        <LeadSection key={field} title={title} text={lead[field]} />
      ))}
      <LeadSection
        title="Income estimate"
        text={lead.income ? formatIncome(lead.income) : null}
        note={lead.income?.reasoning}
      />
      <LeadSources sources={lead.sources} />
      <LeadNotes lead={lead} />
    </article>
  );
}
