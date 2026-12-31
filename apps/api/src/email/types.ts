export type EmailMessage = {
  to: string;
  subject: string;
  /** Plain text version: shown by clients that don't render HTML. */
  text: string;
  /** Simple HTML version. Anything interpolated into it must be escaped. */
  html?: string;
};

export type EmailService = {
  send: (message: EmailMessage) => Promise<void>;
};
