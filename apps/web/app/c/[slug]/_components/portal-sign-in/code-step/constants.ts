import { OTP_LENGTH } from "@thera/contracts/auth";
import { z } from "zod";
import { SIGN_IN_ERRORS } from "~/app/c/[slug]/_components/portal-sign-in/constants";

const OTP_PATTERN = new RegExp(`^\\d{${OTP_LENGTH}}$`);

export const CODE_SCHEMA = z.object({
  code: z
    .string()
    .transform((value) => value.replace(/\s/g, ""))
    .pipe(z.string().regex(OTP_PATTERN, SIGN_IN_ERRORS.codeInvalid)),
});

export const CODE_LABEL = `${OTP_LENGTH}-digit code`;
