import { ownerProcedure, router } from "../trpc/trpc.ts";
import { meGetOutputSchema } from "./schemas.ts";

export const meRouter = router({
  // The web's dashboard calls this to tell whether the session belongs to the owner.
  get: ownerProcedure
    .output(meGetOutputSchema)
    .query(({ ctx }) => ({ user: ctx.user })),
});
