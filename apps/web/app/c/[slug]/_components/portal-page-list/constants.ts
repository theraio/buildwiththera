import type { PortalPageListItem } from "@thera/contracts/portal";

export const KIND_LABELS: Record<PortalPageListItem["kind"], string> = {
  onboarding: "Onboarding",
  contract: "Contract",
  analysis: "Analysis",
  branding: "Branding",
  custom: "Page",
};
