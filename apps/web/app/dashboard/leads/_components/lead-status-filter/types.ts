import type { LeadStatusFilter } from "../../_types/lead-list-view";

export interface LeadStatusFilterProps {
  value: LeadStatusFilter;
  onChange: (value: LeadStatusFilter) => void;
}
