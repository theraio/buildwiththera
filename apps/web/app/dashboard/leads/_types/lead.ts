import type { RouterOutputs } from "~/widgets/trpc/client";

/** A lead as `lead.list` returns it. */
export type LeadItem = RouterOutputs["lead"]["list"][number];

/** A lead as `lead.get` returns it. */
export type LeadRecord = RouterOutputs["lead"]["get"];
