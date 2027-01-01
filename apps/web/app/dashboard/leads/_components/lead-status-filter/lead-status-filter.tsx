"use client";

import { Select } from "~/components/ui";
import { LEAD_STATUS_FILTER_OPTIONS } from "../../_constants/lead-statuses";
import type { LeadStatusFilter as Filter } from "../../_types/lead-list-view";
import type { LeadStatusFilterProps } from "./types";

export default function LeadStatusFilter({
  value,
  onChange,
}: LeadStatusFilterProps) {
  function handleValueChange(next: string) {
    onChange(next as Filter);
  }

  return (
    <Select
      aria-label="Filter by status"
      value={value}
      options={LEAD_STATUS_FILTER_OPTIONS}
      onValueChange={handleValueChange}
      className="w-40"
    />
  );
}
