import {
  MAX_SOURCES,
  type LeadIncome,
  type LeadSource,
  type LeadStatus,
  type UpsertLeadInput,
  upsertLeadInputSchema,
} from "@thera/contracts/leads";
import { eq, isNull } from "drizzle-orm";
import type { Database } from "../db/client.ts";
import { lead } from "../db/schemas/lead.ts";

/** The five income columns, all set or all null. */
function toIncomeColumns(income: LeadIncome | null) {
  return {
    incomeMin: income?.min ?? null,
    incomeMax: income?.max ?? null,
    incomeCurrency: income?.currency ?? null,
    incomePeriod: income?.period ?? null,
    incomeReasoning: income?.reasoning ?? null,
  };
}

type IncomeColumns = ReturnType<typeof toIncomeColumns>;

/** The inverse of `toIncomeColumns`: the five columns are set together, so one null means none. */
function toIncome(row: IncomeColumns): LeadIncome | null {
  const {
    incomeMin,
    incomeMax,
    incomeCurrency,
    incomePeriod,
    incomeReasoning,
  } = row;
  if (
    incomeMin === null ||
    incomeMax === null ||
    incomeCurrency === null ||
    incomePeriod === null ||
    incomeReasoning === null
  ) {
    return null;
  }
  return {
    min: incomeMin,
    max: incomeMax,
    currency: incomeCurrency,
    period: incomePeriod,
    reasoning: incomeReasoning,
  };
}

/** Replaces a selected row's five income columns with the `income` object (or null). */
export function foldIncome<Row extends IncomeColumns>(
  row: Row,
): Omit<Row, keyof IncomeColumns> & { income: LeadIncome | null } {
  const {
    incomeMin,
    incomeMax,
    incomeCurrency,
    incomePeriod,
    incomeReasoning,
    ...rest
  } = row;
  return {
    ...rest,
    income: toIncome({
      incomeMin,
      incomeMax,
      incomeCurrency,
      incomePeriod,
      incomeReasoning,
    }),
  };
}

/**
 * Adds the incoming sources to the existing ones.
 *
 * @returns Existing sources first, then the incoming ones whose url isn't there yet (exact
 * match), cut at `MAX_SOURCES` so repeated runs can't grow the row without bound.
 */
export function mergeSources(
  existing: LeadSource[],
  incoming: LeadSource[],
): LeadSource[] {
  const seen = new Set<string>();

  return [...existing, ...incoming]
    .filter(({ url }) => {
      if (seen.has(url)) return false;
      seen.add(url);
      return true;
    })
    .slice(0, MAX_SOURCES);
}

/**
 * Creates a lead, or refreshes the research of the one with the same Instagram handle.
 *
 * Fields the input omits keep their value and `null` clears them; sources are merged by url.
 * Status, notes and the client link are never written here. A deleted lead is left as it is and
 * comes back with `deleted: true`.
 *
 * @param input - Validated here, so a handle like "@Acme.Shop" is normalized.
 */
export async function upsertLead(
  db: Database,
  input: UpsertLeadInput,
): Promise<{
  id: string;
  instagramHandle: string;
  status: LeadStatus;
  created: boolean;
  deleted?: true;
}> {
  const { income, sources, ...data } = upsertLeadInputSchema.parse(input);
  // Drizzle leaves undefined values out of an insert and of a SET, so omitted fields keep their value.
  const research = {
    ...data,
    ...(income !== undefined && toIncomeColumns(income)),
  };
  const returning = {
    id: lead.id,
    instagramHandle: lead.instagramHandle,
    status: lead.status,
  };

  const [inserted] = await db
    .insert(lead)
    .values({
      ...research,
      sources: mergeSources([], sources ?? []),
    })
    .onConflictDoNothing({ target: lead.instagramHandle })
    .returning(returning);
  if (inserted) return { ...inserted, created: true };

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        ...returning,
        sources: lead.sources,
        deletedAt: lead.deletedAt,
      })
      .from(lead)
      .where(eq(lead.instagramHandle, data.instagramHandle))
      .for("update");
    if (!existing) throw new Error("Lead vanished during upsert");
    if (existing.deletedAt) {
      const { id, instagramHandle, status } = existing;
      return { id, instagramHandle, status, created: false, deleted: true };
    }

    const [updated] = await tx
      .update(lead)
      .set({
        ...research,
        ...(sources && { sources: mergeSources(existing.sources, sources) }),
      })
      .where(eq(lead.instagramHandle, data.instagramHandle))
      .returning(returning);

    return { ...updated, created: false };
  });
}

/** The handle and status of every lead, so the researcher can skip the ones it already has. */
export function getLeadHandles(
  db: Database,
): Promise<{ instagramHandle: string; status: LeadStatus }[]> {
  return db
    .select({ instagramHandle: lead.instagramHandle, status: lead.status })
    .from(lead)
    .where(isNull(lead.deletedAt));
}
