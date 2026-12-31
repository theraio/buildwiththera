import { index, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { appSchema } from "./client.ts";

// One row per sign-in code sent to a listed email. The OTP guard counts them to enforce the
// per-email send budget; rows older than a day are deleted as it goes.
export const otpSend = appSchema.table(
  "otp_send",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("otp_send_email_created_at_index").on(table.email, table.createdAt),
  ],
);
