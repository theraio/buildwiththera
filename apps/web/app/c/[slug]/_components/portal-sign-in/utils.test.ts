import { describe, expect, it } from "vitest";
import { getSendErrorMessage, getSignInErrorMessage } from "./utils";

describe("sign-in error messages", () => {
  it("gives a wrong, expired or used-up code one text, since the API can't say which", () => {
    expect(getSignInErrorMessage({ status: 400, code: "INVALID_OTP" })).toBe(
      "That code is wrong or expired. Request a new one.",
    );
  });

  it("tells the rate limit from a failure", () => {
    expect(getSignInErrorMessage({ status: 429 })).toMatch(/Too many tries/);
    expect(getSignInErrorMessage(null)).toMatch(/couldn't sign you in/);
  });

  it("only knows the rate limit and a generic failure when sending", () => {
    expect(getSendErrorMessage({ status: 429 })).toMatch(/Too many tries/);
    expect(getSendErrorMessage({ status: 500 })).toMatch(/couldn't send/);
  });
});
