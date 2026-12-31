import type { Database } from "../db/client.ts";

/** What `db.transaction()` hands its callback. */
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
