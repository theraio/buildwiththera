import { clientRouter } from "../clients/clients.ts";
import { healthRouter } from "../health/health.ts";
import { meRouter } from "../me/me.ts";
import { pageRouter } from "../pages/pages.ts";
import { router } from "./trpc.ts";

export const appRouter = router({
  client: clientRouter,
  health: healthRouter,
  me: meRouter,
  page: pageRouter,
});

export type AppRouter = typeof appRouter;
