import { accessRouter } from "../access/access.ts";
import { clientRouter } from "../clients/clients.ts";
import { fileRouter } from "../files/files.ts";
import { githubRouter } from "../github/github.ts";
import { healthRouter } from "../health/health.ts";
import { leadRouter } from "../leads/leads.ts";
import { meRouter } from "../me/me.ts";
import { pageRouter } from "../pages/pages.ts";
import { portalRouter } from "../portal/portal.ts";
import { taskCommentRouter } from "../task-comments/task-comments.ts";
import { taskRouter } from "../tasks/tasks.ts";
import { router } from "./trpc.ts";

export const appRouter = router({
  access: accessRouter,
  client: clientRouter,
  file: fileRouter,
  github: githubRouter,
  health: healthRouter,
  lead: leadRouter,
  me: meRouter,
  page: pageRouter,
  portal: portalRouter,
  task: taskRouter,
  taskComment: taskCommentRouter,
});

export type AppRouter = typeof appRouter;
