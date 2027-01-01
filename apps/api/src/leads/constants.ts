import { lead } from "../db/schemas/lead.ts";

/** What the list needs; `toLeadListItem` folds the five income columns into `income`. */
export const LEAD_LIST_COLUMNS = {
  id: lead.id,
  name: lead.name,
  instagramHandle: lead.instagramHandle,
  sells: lead.sells,
  audience: lead.audience,
  incomeMin: lead.incomeMin,
  incomeMax: lead.incomeMax,
  incomeCurrency: lead.incomeCurrency,
  incomePeriod: lead.incomePeriod,
  incomeReasoning: lead.incomeReasoning,
  status: lead.status,
  clientId: lead.clientId,
  createdAt: lead.createdAt,
};

/** Every lead column the dashboard shows; `toLead` folds the income columns. */
export const LEAD_COLUMNS = {
  ...LEAD_LIST_COLUMNS,
  audienceSource: lead.audienceSource,
  location: lead.location,
  howWeHelp: lead.howWeHelp,
  businessProblem: lead.businessProblem,
  contactApproach: lead.contactApproach,
  contactTiming: lead.contactTiming,
  whatToBuild: lead.whatToBuild,
  sources: lead.sources,
  notes: lead.notes,
  updatedAt: lead.updatedAt,
};
