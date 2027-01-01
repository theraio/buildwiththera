import { bigint, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { appSchema, client } from "./client.ts";

export const githubRepo = appSchema.table(
  "github_repo",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => client.id, { onDelete: "cascade" }),
    owner: text("owner").notNull(),
    name: text("name").notNull(),
    installationId: bigint("installation_id", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("github_repo_client_id_owner_name_unique").on(
      table.clientId,
      table.owner,
      table.name,
    ),
  ],
);
