import { pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";

// The dashboard's domain tables (clients, pages, ...); `auth` holds Better Auth's.
export const appSchema = pgSchema("app");

// Same values as `CLIENT_STATUSES` in @thera/contracts. Not imported: drizzle-kit loads this file
// without the workspace's `development` condition, so it would need the contracts built first.
export const clientStatus = appSchema.enum("client_status", [
  "lead",
  "active",
  "paused",
  "done",
]);

// A client of Thera, and the workspace its wiki pages hang from.
export const client = appSchema.table("client", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  contactEmail: text("contact_email").notNull(),
  status: clientStatus("status").notNull().default("lead"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  // Bumped by Drizzle on every `update()`.
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
