import { z } from "zod";

export const meGetOutputSchema = z.object({
  user: z.object({ id: z.uuid(), email: z.email(), name: z.string() }),
});
