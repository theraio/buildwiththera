import type { z } from "zod";
import type { CLIENT_STATUSES } from "./constants.ts";
import type {
  clientIdInputSchema,
  clientListItemSchema,
  clientSchema,
  createClientInputSchema,
  getClientInputSchema,
  updateClientInputSchema,
} from "./schemas.ts";

export type ClientStatus = (typeof CLIENT_STATUSES)[number];
export type CreateClientInput = z.infer<typeof createClientInputSchema>;
export type UpdateClientInput = z.infer<typeof updateClientInputSchema>;
export type GetClientInput = z.infer<typeof getClientInputSchema>;
export type ClientIdInput = z.infer<typeof clientIdInputSchema>;
export type Client = z.infer<typeof clientSchema>;
export type ClientListItem = z.infer<typeof clientListItemSchema>;
