import { index, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { appSchema } from "./client.ts";

// Rows older than a day are deleted as the OTP guard goes.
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
