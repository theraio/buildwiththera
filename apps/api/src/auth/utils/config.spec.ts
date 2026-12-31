import { afterEach, describe, expect, it, vi } from "vitest";
import { DEV_SECRET } from "../constants.ts";
import { getAuthConfig } from "./config.ts";

const PRODUCTION_ENV = {
  NODE_ENV: "production",
  BETTER_AUTH_SECRET: "a-long-random-secret-of-at-least-32-chars",
  BETTER_AUTH_URL: "https://buildwiththera.com",
  OWNER_EMAIL: "Owner@Example.com",
  GOOGLE_CLIENT_ID: "client-id",
  GOOGLE_CLIENT_SECRET: "client-secret",
};

function stubEnv(env: Record<string, string>) {
  for (const key of Object.keys(PRODUCTION_ENV)) vi.stubEnv(key, "");
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getAuthConfig in production", () => {
  it("reads a complete configuration, lowercasing the owner's email", () => {
    stubEnv(PRODUCTION_ENV);

    expect(getAuthConfig()).toEqual({
      secret: PRODUCTION_ENV.BETTER_AUTH_SECRET,
      baseUrl: PRODUCTION_ENV.BETTER_AUTH_URL,
      secureCookies: true,
      ownerEmail: "owner@example.com",
      google: { clientId: "client-id", clientSecret: "client-secret" },
    });
  });

  it.each([
    [
      "a missing secret",
      { BETTER_AUTH_SECRET: "" },
      "BETTER_AUTH_SECRET is not set",
    ],
    [
      "the dev default secret",
      { BETTER_AUTH_SECRET: DEV_SECRET },
      "development default",
    ],
    [
      "a short secret",
      { BETTER_AUTH_SECRET: "too-short" },
      "at least 32 characters",
    ],
    ["a missing URL", { BETTER_AUTH_URL: "" }, "BETTER_AUTH_URL is not set"],
    [
      "an http URL",
      { BETTER_AUTH_URL: "http://buildwiththera.com" },
      "must use https",
    ],
    ["a missing owner email", { OWNER_EMAIL: "" }, "OWNER_EMAIL is not set"],
    [
      "a missing Google client id",
      { GOOGLE_CLIENT_ID: "" },
      "GOOGLE_CLIENT_ID is not set",
    ],
    [
      "a missing Google secret",
      { GOOGLE_CLIENT_SECRET: "" },
      "GOOGLE_CLIENT_SECRET is not set",
    ],
  ])("refuses to start with %s", (_, override, message) => {
    stubEnv({ ...PRODUCTION_ENV, ...override });

    expect(() => getAuthConfig()).toThrow(message);
  });

  it("lists every problem at once", () => {
    stubEnv({ NODE_ENV: "production" });

    expect(() => getAuthConfig()).toThrow(
      /BETTER_AUTH_SECRET is not set.*OWNER_EMAIL is not set.*GOOGLE_CLIENT_ID is not set/,
    );
  });
});

describe("getAuthConfig outside production with Google configured", () => {
  const GOOGLE = { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" };

  it.each([
    ["a missing secret", {}, "BETTER_AUTH_SECRET is not set"],
    [
      "the dev default secret",
      { BETTER_AUTH_SECRET: DEV_SECRET },
      "development default",
    ],
    [
      "a short secret",
      { BETTER_AUTH_SECRET: "too-short" },
      "at least 32 characters",
    ],
  ])("refuses %s, whatever NODE_ENV is", (_, override, message) => {
    for (const nodeEnv of ["development", "test"]) {
      stubEnv({ NODE_ENV: nodeEnv, ...GOOGLE, ...override });

      expect(() => getAuthConfig()).toThrow(message);
    }
  });

  it("also refuses when only one Google credential is set", () => {
    stubEnv({ NODE_ENV: "development", GOOGLE_CLIENT_ID: "id" });

    expect(() => getAuthConfig()).toThrow("BETTER_AUTH_SECRET is not set");
  });

  it("accepts a real secret", () => {
    stubEnv({
      NODE_ENV: "development",
      ...GOOGLE,
      BETTER_AUTH_SECRET: PRODUCTION_ENV.BETTER_AUTH_SECRET,
    });

    expect(getAuthConfig()).toMatchObject({
      secret: PRODUCTION_ENV.BETTER_AUTH_SECRET,
      google: { clientId: "id", clientSecret: "secret" },
    });
  });
});

describe("getAuthConfig outside production", () => {
  it("falls back to dev defaults, with no owner and no Google", () => {
    stubEnv({ NODE_ENV: "development" });

    expect(getAuthConfig()).toMatchObject({
      secret: DEV_SECRET,
      baseUrl: "http://localhost:3000",
      secureCookies: false,
      ownerEmail: null,
      google: null,
    });
  });
});
