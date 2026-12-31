import type { Database } from "./db/client.ts";

// Types Hono context variables app-wide, so any `new Hono()` gets a typed `ctx.get("db")`.
declare module "hono" {
  interface ContextVariableMap {
    db: Database;
  }
}
