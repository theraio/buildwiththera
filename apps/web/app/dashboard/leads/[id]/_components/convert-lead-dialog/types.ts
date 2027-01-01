import type { LeadRecord } from "../../../_types/lead";

export interface ConvertLeadDialogProps {
  lead: Pick<LeadRecord, "id" | "name">;
}
