// Error keys any procedure can return, as the error's `message`, and that the API and the web proxy
// send as the `error` of their own JSON responses. The web translates them.
export const COMMON_ERRORS = {
  invalidInput: "common.invalidInput",
  tooManyRequests: "common.tooManyRequests",
  internal: "common.internal",
  payloadTooLarge: "common.payloadTooLarge",
  badGateway: "common.badGateway",
  notFound: "common.notFound",
} as const;
