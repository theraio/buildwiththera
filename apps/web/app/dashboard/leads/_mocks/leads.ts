import type { LeadItem } from "../_types/lead";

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
