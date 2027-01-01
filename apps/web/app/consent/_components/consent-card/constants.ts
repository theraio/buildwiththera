export const CONSENT_COPY = {
  title: "Allow access to Thera?",
  intro: "wants to connect to your Thera leads on your behalf.",
  scopesLabel: "It will be able to:",
  allow: "Allow",
  deny: "Deny",
  forbidden: "Only the Thera owner can approve this connection.",
  error: "Something went wrong. Start the connection again from the app.",
} as const;

// Scopes the connector may ask for; anything else is shown as sent.
export const SCOPE_LABELS: Readonly<Record<string, string>> = {
  openid: "Confirm who you are",
  profile: "See your name",
  email: "See your email address",
  offline_access: "Stay connected until you revoke access",
};

export const CONSENT_PATH = "/oauth2/consent";
export const FORBIDDEN_STATUS = 403;
