import { afterEach, describe, expect, it, vi } from "vitest";
import { getGitHubConfig } from "./config.ts";

afterEach(() => vi.unstubAllEnvs());

describe("getGitHubConfig", () => {
  it("is null outside production when a setting is unset", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("GITHUB_APP_ID", "");
    vi.stubEnv("GITHUB_APP_PRIVATE_KEY", "key");

    expect(getGitHubConfig()).toBeNull();
  });

  it("fails at startup in production when a setting is unset", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GITHUB_APP_ID", "123");
    vi.stubEnv("GITHUB_APP_PRIVATE_KEY", "");

    expect(() => getGitHubConfig()).toThrow("GITHUB_APP_PRIVATE_KEY not set");
  });

  it("accepts a PEM written on one line with escaped line breaks", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GITHUB_APP_ID", "123");
    vi.stubEnv(
      "GITHUB_APP_PRIVATE_KEY",
      "-----BEGIN RSA PRIVATE KEY-----\\nabc\\n-----END RSA PRIVATE KEY-----",
    );

    expect(getGitHubConfig()).toEqual({
      appId: "123",
      privateKey:
        "-----BEGIN RSA PRIVATE KEY-----\nabc\n-----END RSA PRIVATE KEY-----",
    });
  });

  it("keeps a PEM that already has real line breaks", () => {
    vi.stubEnv("GITHUB_APP_ID", "123");
    const pem = "-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n";
    vi.stubEnv("GITHUB_APP_PRIVATE_KEY", pem);

    expect(getGitHubConfig()?.privateKey).toBe(pem);
  });

  it("fails at startup, without printing the key, when it isn't a PEM private key", () => {
    vi.stubEnv("GITHUB_APP_ID", "123");
    vi.stubEnv("GITHUB_APP_PRIVATE_KEY", "super-secret-not-a-pem");

    expect(() => getGitHubConfig()).toThrow("not a PEM private key");
    expect(() => getGitHubConfig()).not.toThrow(/super-secret/);
  });

  it("fails when the BEGIN or END marker is missing", () => {
    vi.stubEnv("GITHUB_APP_ID", "123");
    vi.stubEnv("GITHUB_APP_PRIVATE_KEY", "-----BEGIN PRIVATE KEY-----\\nabc");

    expect(() => getGitHubConfig()).toThrow("not a PEM private key");
  });
});
