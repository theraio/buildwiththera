import type { PageKind } from "@thera/contracts/pages";
import analysis from "./templates/analysis.json" with { type: "json" };
import branding from "./templates/branding.json" with { type: "json" };
import contract from "./templates/contract.json" with { type: "json" };
import onboarding from "./templates/onboarding.json" with { type: "json" };

/** The pages every new client starts with, in order (their `position` is their index). */
export const TEMPLATE_PAGES: {
  kind: PageKind;
  title: string;
  content: unknown[];
}[] = [
  { kind: "onboarding", ...onboarding },
  { kind: "contract", ...contract },
  { kind: "analysis", ...analysis },
  { kind: "branding", ...branding },
];

/** Room left for the `-2`, `-3`, ... suffix within the slug's length cap. */
export const MAX_SLUG_BASE_LENGTH = 90;

/** The slug of a name with nothing usable in it (e.g. only symbols). */
export const FALLBACK_SLUG = "client";
