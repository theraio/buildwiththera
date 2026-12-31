import type { Database } from "../db/client.ts";

export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
