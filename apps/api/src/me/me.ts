import { publicProcedure, router } from "../trpc/trpc.ts";
import { meGetOutputSchema } from "./schemas.ts";

export const meRouter = router({
  get: publicProcedure.output(meGetOutputSchema).query(() => ({ user: null })),
});
