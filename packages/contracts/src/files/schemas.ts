import { z } from "zod";
import { FILE_ERRORS } from "./constants.ts";

export const fileIdInputSchema = z.object({
  id: z.uuid(FILE_ERRORS.idInvalid),
});

export const fileUrlSchema = z.object({ url: z.string() });

/** The text fields of `POST /upload`, next to the `file` part. */
export const uploadFieldsSchema = z.object({
  clientId: z.uuid(FILE_ERRORS.idInvalid),
  pageId: z.uuid(FILE_ERRORS.idInvalid).optional(),
});

/** What `POST /upload` answers. */
export const uploadedFileSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  mime: z.string(),
  size: z.number().int(),
});
