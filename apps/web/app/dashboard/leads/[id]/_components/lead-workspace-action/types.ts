import type { LeadRecord } from "../../../_types/lead";

export interface LeadWorkspaceActionProps {
  lead: Pick<LeadRecord, "id" | "name" | "client">;
}
