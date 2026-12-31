import { bigint, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { appSchema, client } from "./client.ts";

// A GitHub repository whose statistics a client's page shows, read through the GitHub App.
export const githubRepo = appSchema.table(
  "github_repo",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => client.id, { onDelete: "cascade" }),
    // As GitHub spells them, so they can go straight into API paths.
    owner: text("owner").notNull(),
    name: text("name").notNull(),
    // The App installation that sees the repo when it was linked.
    installationId: bigint("installation_id", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  // Also serves the lookups by client: `client_id` leads the index.
  (table) => [
    unique("github_repo_client_id_owner_name_unique").on(
      table.clientId,
      table.owner,
      table.name,
    ),
  ],
);
