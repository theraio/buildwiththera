import { index, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { appSchema, client } from "./client.ts";

// An email that may read a client's shared pages in the portal, after a one-time code.
// `email` is always lowercased (the access router and every lookup normalize it).
export const clientAccess = appSchema.table(
  "client_access",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => client.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  // The unique constraint also serves the per-client list; the email index serves the OTP guard
  // and `clientProcedure`, which look an email up across clients.
  (table) => [
    unique("client_access_client_id_email_unique").on(
      table.clientId,
      table.email,
    ),
    index("client_access_email_index").on(table.email),
  ],
);
