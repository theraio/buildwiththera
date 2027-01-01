import type { LeadStatus } from "@thera/contracts/leads";

/** Which leads the list shows: everything but lost, everything, or one status. */
export type LeadStatusFilter = "open" | "all" | LeadStatus;

export type IncomeSortDirection = "asc" | "desc";

/** How the list is ordered; null keeps the order `lead.list` returns (newest first). */
export type IncomeSort = IncomeSortDirection | null;
