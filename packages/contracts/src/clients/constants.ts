// Error keys the client procedures return as the error's `message`. The web translates them.
export const CLIENT_ERRORS = {
  idInvalid: "clients.idInvalid",
  nameInvalid: "clients.nameInvalid",
  slugInvalid: "clients.slugInvalid",
  contactEmailInvalid: "clients.contactEmailInvalid",
  statusInvalid: "clients.statusInvalid",
  slugTaken: "clients.slugTaken",
  slugReserved: "clients.slugReserved",
  notFound: "clients.notFound",
} as const;

export const CLIENT_STATUSES = ["lead", "active", "paused", "done"] as const;

export const MAX_NAME_LENGTH = 100;

export const MAX_SLUG_LENGTH = 100;

export const MAX_EMAIL_LENGTH = 254;

/** Slugs no client can have: the dashboard's own routes (`/dashboard/tasks`, `/dashboard/new`) live at the same level. */
export const RESERVED_SLUGS: readonly string[] = ["tasks", "new"];
