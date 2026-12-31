import { sql } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";

export type Database = PostgresJsDatabase<typeof schema>;

export async function createDatabase(): Promise<Database> {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set — see .env.example");
  }

  const client = postgres(databaseUrl, {
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
  });

  const db = drizzle(client, { schema });

  // Fail fast on a bad connection instead of on the first query.
  await db.execute(sql`select 1`);

  return db;
}
