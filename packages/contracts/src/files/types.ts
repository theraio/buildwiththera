import type { z } from "zod";
import type { ALLOWED_FILE_MIME_TYPES } from "./constants.ts";
import type {
  fileIdInputSchema,
  fileUrlSchema,
  uploadFieldsSchema,
  uploadedFileSchema,
} from "./schemas.ts";

export type AllowedFileMimeType = (typeof ALLOWED_FILE_MIME_TYPES)[number];
export type FileIdInput = z.infer<typeof fileIdInputSchema>;
export type FileUrl = z.infer<typeof fileUrlSchema>;
export type UploadFields = z.infer<typeof uploadFieldsSchema>;
export type UploadedFile = z.infer<typeof uploadedFileSchema>;
