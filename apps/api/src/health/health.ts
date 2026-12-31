import { publicProcedure, router } from "../trpc/trpc.ts";
import { healthPingOutputSchema } from "./schemas.ts";

export const healthRouter = router({
  // Container probes use the API's plain `GET /health` instead.
  ping: publicProcedure.output(healthPingOutputSchema).query(() => ({
    status: "ok" as const,
    timestamp: new Date().toISOString(),
  })),
});
