import { healthRouter } from "../health/health.ts";
import { meRouter } from "../me/me.ts";
import { router } from "./trpc.ts";

export const appRouter = router({
  health: healthRouter,
  me: meRouter,
});

export type AppRouter = typeof appRouter;
