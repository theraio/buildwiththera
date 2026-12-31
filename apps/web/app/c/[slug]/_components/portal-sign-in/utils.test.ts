import { OTP_INVALID_CODE } from "@thera/contracts/auth";
import { describe, expect, it } from "vitest";
import { getSendErrorKey, getSignInErrorKey, getSignInMessage } from "./utils";

describe("sign-in error messages", () => {
  it("gives a wrong, expired or used-up code one text, since the API can't say which", () => {
    expect(
      getSignInMessage(
        getSignInErrorKey({ status: 400, code: OTP_INVALID_CODE }),
      ),
    ).toBe("That code is wrong or expired. Request a new one.");
  });

  it("tells the rate limit from a failure", () => {
    expect(getSignInMessage(getSignInErrorKey({ status: 429 }))).toMatch(
      /Too many tries/,
    );
    expect(getSignInMessage(getSignInErrorKey(null))).toMatch(
      /couldn't sign you in/,
    );
  });

  it("only knows the rate limit and a generic failure when sending", () => {
    expect(getSignInMessage(getSendErrorKey({ status: 429 }))).toMatch(
      /Too many tries/,
    );
    expect(getSignInMessage(getSendErrorKey({ status: 500 }))).toMatch(
      /couldn't send/,
    );
  });

  it("falls back to the contract's text for a key that isn't its own", () => {
    expect(getSignInMessage("access.emailInvalid")).toBe(
      "Enter a valid email address.",
    );
  });
});
