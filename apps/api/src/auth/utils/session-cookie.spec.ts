import { describe, expect, it } from "vitest";
import { hasSessionCookie } from "./session-cookie.ts";

const withCookie = (cookie?: string) =>
  new Headers(cookie === undefined ? {} : { cookie });

describe("hasSessionCookie", () => {
  it.each([
    "thera.session_token=abc",
    "__Secure-thera.session_token=abc",
    "theme=dark; thera.session_token=abc; a=b",
  ])("finds it in %s", (cookie) => {
    expect(hasSessionCookie(withCookie(cookie))).toBe(true);
  });

  it.each([
    undefined,
    "",
    "theme=dark",
    "thera.session_data=abc",
    "x-thera.session_token=abc",
    "other.session_token=abc",
  ])("doesn't find it in %s", (cookie) => {
    expect(hasSessionCookie(withCookie(cookie))).toBe(false);
  });
});
