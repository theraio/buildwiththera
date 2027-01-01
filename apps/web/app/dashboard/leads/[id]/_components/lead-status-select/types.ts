import type { LeadRecord } from "../../../_types/lead";

export interface LeadStatusSelectProps {
  lead: Pick<LeadRecord, "id" | "name" | "status">;
}
