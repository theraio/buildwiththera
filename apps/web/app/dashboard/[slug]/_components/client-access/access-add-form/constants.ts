import { ACCESS_ERRORS } from "@thera/contracts/access";

export const EMAIL_FIELD_ERRORS: readonly string[] = [
  ACCESS_ERRORS.emailTaken,
  ACCESS_ERRORS.emailReserved,
  ACCESS_ERRORS.emailInvalid,
];
