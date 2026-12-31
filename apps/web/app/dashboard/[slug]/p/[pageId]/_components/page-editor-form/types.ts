import type { RouterOutputs } from "~/widgets/trpc/client";

export interface PageEditorFormProps {
  /** The page as just fetched. Only its starting values are read: edits live in the form. */
  page: RouterOutputs["page"]["get"];
}

/** What autosave sends: only the fields that changed. */
export interface PagePatch {
  title?: string;
  content?: unknown[];
}
