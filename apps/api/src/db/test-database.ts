import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Database } from "./client.ts";
import * as schema from "./schema.ts";

/**
 * An in-memory Postgres (PGlite) with every migration from `drizzle/` applied, for specs that need
 * a real database. Only used by specs.
 *
 * @returns The Drizzle instance, typed like the app's, and a function that closes it.
 */
export async function createTestDatabase(): Promise<{
  db: Database;
  close: () => Promise<void>;
}> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, {
    migrationsFolder: new URL("../../drizzle", import.meta.url).pathname,
  });

  // Same query API as the postgres-js instance the app runs on.
  return { db: db as unknown as Database, close: () => client.close() };
}
