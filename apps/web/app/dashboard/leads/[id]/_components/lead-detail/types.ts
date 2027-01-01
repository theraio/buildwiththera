import type { LeadRecord } from "../../../_types/lead";

export interface LeadDetailProps {
  id: string;
}

/** The lead's text fields that show as a titled section. */
export type LeadSectionField = Extract<
  keyof LeadRecord,
  | "sells"
  | "audience"
  | "audienceSource"
  | "location"
  | "howWeHelp"
  | "businessProblem"
  | "contactApproach"
  | "contactTiming"
  | "whatToBuild"
>;
