import type { LeadItem, LeadRecord } from "../_types/lead";

/**
 * Builds a lead as `lead.list` returns it, with the given fields changed.
 *
 * @param fields - What to change; `id` is required, the rest has defaults.
 * @returns The lead.
 */
export function makeLead(
  fields: Partial<LeadItem> & Pick<LeadItem, "id">,
): LeadItem {
  return {
    name: `Lead ${fields.id}`,
    instagramHandle: `lead_${fields.id}`,
    sells: null,
    audience: null,
    income: null,
    status: "new",
    clientId: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...fields,
  };
}

/**
 * Builds a lead as `lead.get` returns it, with the given fields changed.
 *
 * @param fields - What to change; `id` is required, the rest has defaults.
 * @returns The lead.
 */
export function makeLeadRecord(
  fields: Partial<LeadRecord> & Pick<LeadRecord, "id">,
): LeadRecord {
  return {
    ...makeLead({ id: fields.id }),
    audienceSource: null,
    location: null,
    howWeHelp: null,
    businessProblem: null,
    contactApproach: null,
    contactTiming: null,
    whatToBuild: null,
    sources: [],
    notes: "",
    client: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...fields,
  };
}
