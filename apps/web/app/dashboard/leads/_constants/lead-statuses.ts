import type { LeadStatus } from "@thera/contracts/leads";
import type { BadgeProps } from "~/components/ui";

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
