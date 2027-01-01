import { z } from "zod";
import { createClientInputSchema } from "../clients/schemas.ts";
import { isStorableText } from "../pages/schemas.ts";
import {
  INSTAGRAM_HANDLE_PATTERN,
  LEAD_ERRORS,
  LEAD_INCOME_PERIODS,
  LEAD_STATUSES,
  MAX_INCOME_REASONING_LENGTH,
  MAX_LEAD_NAME_LENGTH,
  MAX_LEAD_TEXT_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_SOURCE_LABEL_LENGTH,
  MAX_SOURCE_URL_LENGTH,
  MAX_SOURCES,
} from "./constants.ts";

const idSchema = z.uuid(LEAD_ERRORS.idInvalid);

const statusSchema = z.enum(LEAD_STATUSES, LEAD_ERRORS.statusInvalid);

const nameSchema = z
  .string({ error: LEAD_ERRORS.nameInvalid })
  .trim()
  .min(1, LEAD_ERRORS.nameInvalid)
  .max(MAX_LEAD_NAME_LENGTH, LEAD_ERRORS.nameInvalid)
  // Postgres refuses NUL (and lone surrogates) in text.
  .refine(isStorableText, LEAD_ERRORS.nameInvalid);

/** One research field: trimmed free text. */
const textSchema = z
  .string({ error: LEAD_ERRORS.textInvalid })
  .trim()
  .max(MAX_LEAD_TEXT_LENGTH, LEAD_ERRORS.textInvalid)
  .refine(isStorableText, LEAD_ERRORS.textInvalid);

/** "@Acme.Shop " becomes "acme.shop". */
export const instagramHandleSchema = z
  .string({ error: LEAD_ERRORS.handleInvalid })
  .trim()
  .toLowerCase()
  .transform((handle) => handle.replace(/^@/, ""))
  .pipe(z.string().regex(INSTAGRAM_HANDLE_PATTERN, LEAD_ERRORS.handleInvalid));

/** An estimate of what the business earns per `period`, in one currency. */
export const leadIncomeSchema = z
  .object(
    {
      min: z
        .number({ error: LEAD_ERRORS.incomeInvalid })
        .int(LEAD_ERRORS.incomeInvalid)
        .min(0, LEAD_ERRORS.incomeInvalid),
      max: z
        .number({ error: LEAD_ERRORS.incomeInvalid })
        .int(LEAD_ERRORS.incomeInvalid)
        .min(0, LEAD_ERRORS.incomeInvalid),
      // ISO 4217.
      currency: z
        .string({ error: LEAD_ERRORS.incomeInvalid })
        .trim()
        .toUpperCase()
        .regex(/^[A-Z]{3}$/, LEAD_ERRORS.incomeInvalid),
      period: z.enum(LEAD_INCOME_PERIODS, LEAD_ERRORS.incomeInvalid),
      reasoning: z
        .string({ error: LEAD_ERRORS.incomeInvalid })
        .trim()
        .max(MAX_INCOME_REASONING_LENGTH, LEAD_ERRORS.incomeInvalid)
        .refine(isStorableText, LEAD_ERRORS.incomeInvalid),
    },
    { error: LEAD_ERRORS.incomeInvalid },
  )
  .refine(({ min, max }) => min <= max, LEAD_ERRORS.incomeInvalid);

/** Links render in the dashboard and in the Analysis page, so only http(s). */
export const leadSourceSchema = z.object(
  {
    label: z
      .string({ error: LEAD_ERRORS.sourcesInvalid })
      .trim()
      .min(1, LEAD_ERRORS.sourcesInvalid)
      .max(MAX_SOURCE_LABEL_LENGTH, LEAD_ERRORS.sourcesInvalid)
      .refine(isStorableText, LEAD_ERRORS.sourcesInvalid),
    url: z
      .url({ protocol: /^https?$/, error: LEAD_ERRORS.sourcesInvalid })
      .max(MAX_SOURCE_URL_LENGTH, LEAD_ERRORS.sourcesInvalid)
      .refine(isStorableText, LEAD_ERRORS.sourcesInvalid),
  },
  { error: LEAD_ERRORS.sourcesInvalid },
);

const sourcesSchema = z
  .array(leadSourceSchema, { error: LEAD_ERRORS.sourcesInvalid })
  .max(MAX_SOURCES, LEAD_ERRORS.sourcesInvalid);

const notesSchema = z
  .string({ error: LEAD_ERRORS.notesInvalid })
  .max(MAX_NOTES_LENGTH, LEAD_ERRORS.notesInvalid)
  .refine(isStorableText, LEAD_ERRORS.notesInvalid);

const optionalText = textSchema.nullable().optional();

// Omitted fields keep their value; `null` clears them. Status, notes and the client link are
// never written from here.
export const upsertLeadInputSchema = z.object({
  instagramHandle: instagramHandleSchema,
  name: nameSchema,
  sells: optionalText,
  audience: optionalText,
  audienceSource: optionalText,
  location: optionalText,
  howWeHelp: optionalText,
  businessProblem: optionalText,
  contactApproach: optionalText,
  contactTiming: optionalText,
  whatToBuild: optionalText,
  income: leadIncomeSchema.nullable().optional(),
  sources: sourcesSchema.optional(),
});

export const leadIdInputSchema = z.object({ id: idSchema });

// Only the fields sent change.
export const updateLeadInputSchema = z.object({
  id: idSchema,
  status: statusSchema.optional(),
  notes: notesSchema.optional(),
});

// The client's name and contact email rules, plus the lead to convert.
export const convertLeadInputSchema = createClientInputSchema.extend({
  id: idSchema,
});

/** Where to land after converting: the workspace's slug and its Analysis page. */
export const convertLeadOutputSchema = z.object({
  slug: z.string(),
  pageId: z.uuid(),
});

/** A lead in the list. */
export const leadListItemSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  instagramHandle: z.string(),
  sells: z.string().nullable(),
  audience: z.string().nullable(),
  income: leadIncomeSchema.nullable(),
  status: statusSchema,
  clientId: z.uuid().nullable(),
  createdAt: z.date(),
});

export const leadSchema = leadListItemSchema.extend({
  audienceSource: z.string().nullable(),
  location: z.string().nullable(),
  howWeHelp: z.string().nullable(),
  businessProblem: z.string().nullable(),
  contactApproach: z.string().nullable(),
  contactTiming: z.string().nullable(),
  whatToBuild: z.string().nullable(),
  sources: z.array(leadSourceSchema),
  notes: z.string(),
  /** The workspace the lead became, if it was converted. */
  client: z.object({ slug: z.string() }).nullable(),
  updatedAt: z.date(),
});
