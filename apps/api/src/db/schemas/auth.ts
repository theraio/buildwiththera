import { boolean, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { auditColumns } from "../columns.ts";

export const authSchema = pgSchema("auth");

// Better Auth's tables (src/auth/utils/better-auth.ts). Its ids are uuids (`generateId: "uuid"`),
// so every other table's `user_id` foreign key keeps working.
export const user = authSchema.table("user", {
  ...auditColumns,
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  name: text("name").notNull(),
  image: text("image"),
});

// One row per signed-in device. Deleting it (sign-out) ends that session at once.
export const session = authSchema.table("session", {
  ...auditColumns,
  userId: uuid("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  // What the session cookie carries (signed). Never returned or logged.
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
});

// How a user signs in: `google` only. Google's tokens are stored encrypted (`encryptOAuthTokens`).
export const account = authSchema.table("account", {
  ...auditColumns,
  userId: uuid("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", {
    withTimezone: true,
  }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
    withTimezone: true,
  }),
  scope: text("scope"),
  password: text("password"),
});

// Better Auth's single-use tokens (the OAuth state during a Google sign-in).
export const verification = authSchema.table("verification", {
  ...auditColumns,
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
