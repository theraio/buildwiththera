import { z } from "zod";
import { MAX_EMAIL_LENGTH } from "../clients/constants.ts";
import { ACCESS_ERRORS } from "./constants.ts";

/** An email, trimmed and lowercased: how `client_access` stores it and how every lookup compares it. */
export const accessEmailSchema = z
  .string({ error: ACCESS_ERRORS.emailInvalid })
  .trim()
  .max(MAX_EMAIL_LENGTH, ACCESS_ERRORS.emailInvalid)
  .pipe(z.email(ACCESS_ERRORS.emailInvalid))
  .transform((email) => email.toLowerCase());

export const listAccessInputSchema = z.object({
  clientId: z.uuid(ACCESS_ERRORS.idInvalid),
});

export const addAccessInputSchema = z.object({
  clientId: z.uuid(ACCESS_ERRORS.idInvalid),
  email: accessEmailSchema,
});

export const accessIdInputSchema = z.object({
  id: z.uuid(ACCESS_ERRORS.idInvalid),
});

export const accessSchema = z.object({
  id: z.uuid(),
  clientId: z.uuid(),
  email: z.string(),
  createdAt: z.date(),
});
