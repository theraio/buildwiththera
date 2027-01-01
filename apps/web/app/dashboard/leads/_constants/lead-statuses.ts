import { LEAD_STATUSES, type LeadStatus } from "@thera/contracts/leads";
import type { BadgeProps } from "~/components/ui";
import type { LeadStatusFilter } from "../_types/lead-list-view";

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  replied: "Replied",
  meeting: "Meeting",
  proposal: "Proposal",
  won: "Won",
  lost: "Lost",
};

export const LEAD_STATUS_BADGE_VARIANTS: Record<
  LeadStatus,
  NonNullable<BadgeProps["variant"]>
> = {
  new: "outline",
  contacted: "outline",
  replied: "secondary",
  meeting: "secondary",
  proposal: "secondary",
  won: "primary",
  lost: "secondary",
};

export const LEAD_STATUS_FILTER_OPTIONS: {
  value: LeadStatusFilter;
  label: string;
}[] = [
  { value: "open", label: "Open" },
  { value: "all", label: "All" },
  ...LEAD_STATUSES.map((status) => ({
    value: status,
    label: LEAD_STATUS_LABELS[status],
  })),
];
