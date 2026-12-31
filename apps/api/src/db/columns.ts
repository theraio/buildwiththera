import { timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Audit columns every table starts with: a random `uuid` primary key plus
 * `created_at`, `updated_at` and `deleted_at` (all `timestamptz`).
 *
 * `deletedAt` is the soft-delete marker: `null` means the row is active, a date means it
 * was deleted at that moment. Repositories filter `deleted_at IS NULL` (`isNull(table.deletedAt)`).
 *
 * Spread it first in a table definition:
 *
 * ```ts
 * export const user = usersSchema.table("user", {
 *   ...auditColumns,
 *   email: text("email").notNull().unique(),
 * });
 * ```
 */
export const auditColumns = {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  // Bumped by Drizzle on every `update()`.
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
};
