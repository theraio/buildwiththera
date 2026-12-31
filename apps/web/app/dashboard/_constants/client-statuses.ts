import type { ClientStatus } from "@thera/contracts/clients";
import type { BadgeProps } from "~/components/ui";

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  lead: "Lead",
  active: "Active",
  paused: "Paused",
  done: "Done",
};

export const CLIENT_STATUS_BADGE_VARIANTS: Record<
  ClientStatus,
  NonNullable<BadgeProps["variant"]>
> = {
  lead: "outline",
  active: "primary",
  paused: "secondary",
  done: "secondary",
};
