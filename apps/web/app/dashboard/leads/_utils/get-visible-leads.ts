import type { IncomeSort, LeadStatusFilter } from "../_types/lead-list-view";
import type { LeadItem } from "../_types/lead";

function matchesFilter(lead: LeadItem, filter: LeadStatusFilter): boolean {
  if (filter === "all") return true;
  if (filter === "open") return lead.status !== "lost";
  return lead.status === filter;
}

/**
 * Picks the leads to show and orders them.
 *
 * shortcut: compares the numbers only, ignoring currency and period, so mixed
 * currencies or periods sort by face value; upgrade when conversion is needed.
 *
 * @param leads - Every lead, as `lead.list` returns them.
 * @param filter - Which statuses to keep.
 * @param sort - Income direction (max, then min; leads without income always last), or null to keep the given order.
 * @returns A new array; `leads` is left untouched.
 */
export function getVisibleLeads(
  leads: LeadItem[],
  filter: LeadStatusFilter,
  sort: IncomeSort,
): LeadItem[] {
  const visible = leads.filter((lead) => matchesFilter(lead, filter));
  if (!sort) return visible;

  const sign = sort === "asc" ? 1 : -1;
  return visible.sort((a, b) => {
    if (!a.income || !b.income) {
      return Number(a.income === null) - Number(b.income === null);
    }
    return sign * (a.income.max - b.income.max || a.income.min - b.income.min);
  });
}
