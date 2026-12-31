// Error keys the access procedures return as the error's `message`. The web translates them.
export const ACCESS_ERRORS = {
  idInvalid: "access.idInvalid",
  emailInvalid: "access.emailInvalid",
  emailTaken: "access.emailTaken",
  emailReserved: "access.emailReserved",
  limitReached: "access.limitReached",
  notFound: "access.notFound",
} as const;

export const MAX_ACCESS_PER_CLIENT = 50;
