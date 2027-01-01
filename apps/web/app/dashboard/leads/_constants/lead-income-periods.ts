import type { LeadIncomePeriod } from "@thera/contracts/leads";

/** What follows an income range, per period. */
export const LEAD_INCOME_PERIOD_LABELS: Record<LeadIncomePeriod, string> = {
  one_time: "one-time",
  weekly: "/ week",
  monthly: "/ month",
  yearly: "/ year",
};
