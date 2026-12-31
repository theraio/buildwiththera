export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  /** Anything interpolated into it must be escaped. */
  html?: string;
};

export type EmailService = {
  send: (message: EmailMessage) => Promise<void>;
};
