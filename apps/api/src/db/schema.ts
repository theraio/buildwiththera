// Drizzle table definitions live in `schemas/` (one file per Postgres schema) and are
// re-exported here. drizzle-kit reads this file to generate migrations.
export * from "./schemas/auth.ts";
export * from "./schemas/client.ts";
export * from "./schemas/client-access.ts";
export * from "./schemas/file.ts";
export * from "./schemas/otp-send.ts";
export * from "./schemas/github-repo.ts";
export * from "./schemas/lead.ts";
export * from "./schemas/page.ts";
export * from "./schemas/task.ts";
