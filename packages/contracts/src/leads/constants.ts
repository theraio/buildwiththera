// Error keys the lead procedures and MCP tools return as the error's `message`. The web translates them.
export const LEAD_ERRORS = {
  idInvalid: "leads.idInvalid",
  nameInvalid: "leads.nameInvalid",
  handleInvalid: "leads.handleInvalid",
  textInvalid: "leads.textInvalid",
  incomeInvalid: "leads.incomeInvalid",
  sourcesInvalid: "leads.sourcesInvalid",
  statusInvalid: "leads.statusInvalid",
  notesInvalid: "leads.notesInvalid",
  notFound: "leads.notFound",
  alreadyConverted: "leads.alreadyConverted",
} as const;

/** The pipeline, first contact to outcome. */
export const LEAD_STATUSES = [
  "new",
  "contacted",
  "replied",
  "meeting",
  "proposal",
  "won",
  "lost",
] as const;

/** What an income estimate covers. */
export const LEAD_INCOME_PERIODS = [
  "one_time",
  "weekly",
  "monthly",
  "yearly",
] as const;

// Same cap as a client's name, so a converted lead always fits.
export const MAX_LEAD_NAME_LENGTH = 100;

export const MAX_LEAD_TEXT_LENGTH = 2000;

export const MAX_INCOME_REASONING_LENGTH = 280;

export const MAX_SOURCES = 20;

export const MAX_SOURCE_LABEL_LENGTH = 200;

export const MAX_SOURCE_URL_LENGTH = 2048;

export const MAX_NOTES_LENGTH = 10_000;

// What Instagram allows in a handle.
export const INSTAGRAM_HANDLE_PATTERN = /^[a-z0-9._]{1,30}$/;
