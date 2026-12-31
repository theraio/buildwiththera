import { z } from "zod";

export const meGetOutputSchema = z.object({
  // Always `null` until auth lands (it will carry the signed-in user).
  user: z.null(),
});
