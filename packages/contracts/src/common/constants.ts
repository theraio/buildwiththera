// Error keys any procedure can return, as the error's `message`. The web translates them.
export const COMMON_ERRORS = {
  invalidInput: "common.invalidInput",
  tooManyRequests: "common.tooManyRequests",
  internal: "common.internal",
} as const;
