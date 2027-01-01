import type { z } from "zod";
import type { LEAD_INCOME_PERIODS, LEAD_STATUSES } from "./constants.ts";
import type {
  convertLeadInputSchema,
  convertLeadOutputSchema,
  leadIdInputSchema,
  leadIncomeSchema,
  leadListItemSchema,
  leadSchema,
  leadSourceSchema,
  updateLeadInputSchema,
  upsertLeadInputSchema,
} from "./schemas.ts";

export type LeadStatus = (typeof LEAD_STATUSES)[number];
export type LeadIncomePeriod = (typeof LEAD_INCOME_PERIODS)[number];
export type LeadIncome = z.infer<typeof leadIncomeSchema>;
export type LeadSource = z.infer<typeof leadSourceSchema>;
export type UpsertLeadInput = z.input<typeof upsertLeadInputSchema>;
export type LeadIdInput = z.infer<typeof leadIdInputSchema>;
export type UpdateLeadInput = z.input<typeof updateLeadInputSchema>;
export type ConvertLeadInput = z.infer<typeof convertLeadInputSchema>;
export type ConvertLeadOutput = z.infer<typeof convertLeadOutputSchema>;
export type LeadListItem = z.infer<typeof leadListItemSchema>;
export type Lead = z.infer<typeof leadSchema>;
