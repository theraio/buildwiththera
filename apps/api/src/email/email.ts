import { createTransport } from "nodemailer";
import type { EmailMessage, EmailService } from "./types.ts";

const SILENT_SERVICE: EmailService = { send: async () => undefined };

const CONSOLE_SERVICE: EmailService = {
  send: async ({ to, subject, text }) => {
    console.info(`Email to ${to}: ${subject}\n${text}`);
  },
};

/**
 * Builds the email service from `SMTP_URL` and `EMAIL_FROM`, once at startup.
 *
 * Without `SMTP_URL`, nothing is sent unless `EMAIL_LOG_TO_CONSOLE=1` prints each email (the code
 * included) to stdout for local dev, so a forgotten `SMTP_URL` can't put codes in the logs.
 *
 * @returns The service.
 * @throws In production without `SMTP_URL` (or with `EMAIL_LOG_TO_CONSOLE`), or with `SMTP_URL` but
 *   no `EMAIL_FROM`, so a server that can't send sign-in codes fails at startup.
 */
export function getEmailService(): EmailService {
  const { SMTP_URL, EMAIL_FROM, EMAIL_LOG_TO_CONSOLE } = process.env;
  const isProduction = process.env.NODE_ENV === "production";

  if (isProduction && EMAIL_LOG_TO_CONSOLE) {
    throw new Error(
      "EMAIL_LOG_TO_CONSOLE must not be set in production: it would print sign-in codes to the logs",
    );
  }
  if (!SMTP_URL) {
    if (isProduction) {
      throw new Error("SMTP_URL is not set — see .env.example");
    }
    if (EMAIL_LOG_TO_CONSOLE !== "1") {
      console.warn(
        "SMTP_URL is not set: emails are not sent (set EMAIL_LOG_TO_CONSOLE=1 to print them)",
      );
      return SILENT_SERVICE;
    }
    console.warn("SMTP_URL is not set: emails are printed to the console");
    return CONSOLE_SERVICE;
  }
  if (!EMAIL_FROM) {
    throw new Error("EMAIL_FROM is not set — see .env.example");
  }

  const transport = createTransport(SMTP_URL);
  return {
    send: async (message: EmailMessage) => {
      await transport.sendMail({ from: EMAIL_FROM, ...message });
    },
  };
}
