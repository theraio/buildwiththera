import { index, integer, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { appSchema, client } from "./client.ts";
import { page } from "./page.ts";

// An uploaded file. The bytes live in S3 under `storage_key`; the row says whose they are.
export const file = appSchema.table(
  "file",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => client.id, { onDelete: "cascade" }),
    // Where it was uploaded from; the file outlives its page.
    pageId: uuid("page_id").references(() => page.id, { onDelete: "set null" }),
    // `uploads/<client_id>/<uuid><ext>`.
    storageKey: text("storage_key").notNull().unique(),
    name: text("name").notNull(),
    mime: text("mime").notNull(),
    size: integer("size").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("file_client_id_index").on(table.clientId),
    index("file_page_id_index").on(table.pageId),
  ],
);
