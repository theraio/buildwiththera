import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  jsonb,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { appSchema, client } from "./client.ts";

// Same values as `PAGE_KINDS` in @thera/contracts (not imported, see `clientStatus`).
export const pageKind = appSchema.enum("page_kind", [
  "onboarding",
  "contract",
  "analysis",
  "branding",
  "custom",
]);

// A wiki page of a client. Pages nest through `parent_id`; siblings are ordered by `position`.
export const page = appSchema.table(
  "page",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => client.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references((): AnyPgColumn => page.id, {
      onDelete: "cascade",
    }),
    kind: pageKind("kind").notNull().default("custom"),
    title: text("title").notNull(),
    icon: text("icon"),
    // BlockNote's blocks.
    content: jsonb("content").$type<unknown[]>().notNull().default([]),
    position: integer("position").notNull(),
    // Whether the client can see it in their portal (only onboarding, contract and analysis pages).
    shared: boolean("shared").notNull().default(false),
    // Bumped by Drizzle on every `update()`.
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("page_client_id_index").on(table.clientId)],
);
