import type { z } from "zod";
import type {
  accessIdInputSchema,
  accessSchema,
  addAccessInputSchema,
  listAccessInputSchema,
} from "./schemas.ts";

export type ListAccessInput = z.infer<typeof listAccessInputSchema>;
export type AddAccessInput = z.infer<typeof addAccessInputSchema>;
export type AccessIdInput = z.infer<typeof accessIdInputSchema>;
export type Access = z.infer<typeof accessSchema>;
