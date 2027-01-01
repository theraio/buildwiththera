"use client";

import { LEAD_STATUSES, type LeadStatus } from "@thera/contracts/leads";
import { Select } from "~/components/ui";
import { useToast } from "~/hooks/use-toast";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { LEAD_STATUS_LABELS } from "../../../_constants/lead-statuses";
import type { LeadStatusSelectProps } from "./types";

const STATUS_OPTIONS = LEAD_STATUSES.map((status) => ({
  value: status,
  label: LEAD_STATUS_LABELS[status],
}));

export default function LeadStatusSelect({ lead }: LeadStatusSelectProps) {
  const toast = useToast();
  const invalidate = useInvalidate();
  const updateLead = trpc.lead.update.useMutation({
    // The list shows each lead's status too.
    onSuccess: () =>
      Promise.all([invalidate(trpc.lead.get), invalidate(trpc.lead.list)]),
    onError: (error) => toast.error(getErrorMessage(error.message)),
  });

  function handleStatusChange(status: string) {
    updateLead.mutate({ id: lead.id, status: status as LeadStatus });
  }

  return (
    <Select
      aria-label={`Status of ${lead.name}`}
      value={lead.status}
      options={STATUS_OPTIONS}
      onValueChange={handleStatusChange}
      disabled={updateLead.isPending}
      className="w-40"
    />
  );
}
