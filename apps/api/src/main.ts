import { serve } from "@hono/node-server";
import { createApp } from "./server.ts";

const server = serve(
  { fetch: (await createApp()).fetch, port: Number(process.env.PORT ?? 3001) },
  (info) => {
    console.log(`API listening on http://localhost:${info.port}`);
  },
);

// `docker stop` sends SIGTERM: stop accepting connections and let in-flight requests finish.
process.on("SIGTERM", () => {
  server.close(() => process.exit(0));
});
