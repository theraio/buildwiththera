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

/** The headings of the Analysis page a converted lead fills. */
export const ANALYSIS_HEADINGS = {
  title: "Analysis",
  business: "Business",
  howWeHelp: "How we can help",
  businessProblem: "What it solves",
  firstContact: "First contact",
  whatToBuild: "What to build",
  income: "Income estimate",
  sources: "Sources",
} as const;

/** The labels of the Business and First contact fields. */
export const ANALYSIS_LABELS = {
  sells: "Sells",
  audience: "Audience",
  audienceSource: "Audience source",
  location: "Location",
  contactApproach: "Approach",
  contactTiming: "Timing",
} as const;

/** How an income estimate's period reads after the amount. */
export const INCOME_PERIOD_SUFFIX = {
  one_time: "one-time",
  weekly: "/ week",
  monthly: "/ month",
  yearly: "/ year",
} as const;
