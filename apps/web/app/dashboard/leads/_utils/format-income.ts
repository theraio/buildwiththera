import type { LeadIncome } from "@thera/contracts/leads";
import { LEAD_INCOME_PERIOD_LABELS } from "../_constants/lead-income-periods";

const NUMBER_FORMAT = new Intl.NumberFormat("en-US");

/**
 * Formats a lead's income estimate for display.
 *
 * @param income - The estimate, or null when the lead has none.
 * @returns e.g. `1,000–5,000 USD / month` or `1,000–5,000 USD one-time`; `—` without an estimate.
 */
export function formatIncome(income: LeadIncome | null): string {
  if (!income) return "—";

  const range = `${NUMBER_FORMAT.format(income.min)}–${NUMBER_FORMAT.format(income.max)}`;
  return `${range} ${income.currency} ${LEAD_INCOME_PERIOD_LABELS[income.period]}`;
}
