import { z } from "zod";
import {
  CLIENT_ERRORS,
  CLIENT_STATUSES,
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  MAX_SLUG_LENGTH,
  RESERVED_SLUGS,
} from "./constants.ts";

const idSchema = z.uuid(CLIENT_ERRORS.idInvalid);

const nameSchema = z
  .string({ error: CLIENT_ERRORS.nameInvalid })
  .trim()
  .min(1, CLIENT_ERRORS.nameInvalid)
  .max(MAX_NAME_LENGTH, CLIENT_ERRORS.nameInvalid);

// Lowercase letters and digits, joined by single hyphens: what the slug generator produces.
const slugSchema = z
  .string({ error: CLIENT_ERRORS.slugInvalid })
  .max(MAX_SLUG_LENGTH, CLIENT_ERRORS.slugInvalid)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, CLIENT_ERRORS.slugInvalid)
  .refine((slug) => !RESERVED_SLUGS.includes(slug), CLIENT_ERRORS.slugReserved);

const contactEmailSchema = z
  .email(CLIENT_ERRORS.contactEmailInvalid)
  .max(MAX_EMAIL_LENGTH, CLIENT_ERRORS.contactEmailInvalid)
  .transform((email) => email.toLowerCase());

const statusSchema = z.enum(CLIENT_STATUSES, CLIENT_ERRORS.statusInvalid);

export const createClientInputSchema = z.object({
  name: nameSchema,
  contactEmail: contactEmailSchema,
});

// Only the fields sent change. The slug stays as it is unless sent (renaming never moves a URL).
export const updateClientInputSchema = z.object({
  id: idSchema,
  name: nameSchema.optional(),
  slug: slugSchema.optional(),
  contactEmail: contactEmailSchema.optional(),
  status: statusSchema.optional(),
});

export const getClientInputSchema = z.object({ slug: slugSchema });

export const clientIdInputSchema = z.object({ id: idSchema });

export const clientSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  slug: z.string(),
  contactEmail: z.string(),
  status: z.enum(CLIENT_STATUSES),
  createdAt: z.date(),
  updatedAt: z.date(),
});

/** A client in the list: with its open task count and last activity. */
export const clientListItemSchema = clientSchema.extend({
  openTaskCount: z.number().int().nonnegative(),
  /** The latest of the client's and its pages' `updatedAt`. */
  lastActivity: z.date(),
});
