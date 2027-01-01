import type { LeadRecord } from "../../../_types/lead";

export interface LeadNotesProps {
  lead: Pick<LeadRecord, "id" | "notes">;
}

export interface LeadNotesPatch {
  notes: string;
}
