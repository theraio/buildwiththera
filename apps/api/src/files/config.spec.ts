import { afterEach, describe, expect, it, vi } from "vitest";
import { getStorageConfig } from "./config.ts";

const ALL = {
  S3_BUCKET: "bucket",
  S3_REGION: "eu-west-1",
  UPLOADS_AWS_ACCESS_KEY_ID: "key",
  UPLOADS_AWS_SECRET_ACCESS_KEY: "secret",
};

function stub(env: Record<string, string>, nodeEnv = "development") {
  for (const name of [...Object.keys(ALL), "AWS_ENDPOINT_URL"]) {
    vi.stubEnv(name, env[name] ?? "");
  }
  vi.stubEnv("NODE_ENV", nodeEnv);
}

afterEach(() => vi.unstubAllEnvs());

describe("getStorageConfig", () => {
  it("reads the uploads' settings", () => {
    stub({ ...ALL, AWS_ENDPOINT_URL: "http://moto:5000" });

    expect(getStorageConfig()).toEqual({
      bucket: "bucket",
      region: "eu-west-1",
      accessKeyId: "key",
      secretAccessKey: "secret",
      endpoint: "http://moto:5000",
    });
  });

  it("leaves uploads disabled outside production when any setting is missing", () => {
    stub({});
    expect(getStorageConfig()).toBeNull();

    stub({ ...ALL, UPLOADS_AWS_SECRET_ACCESS_KEY: "" });
    expect(getStorageConfig()).toBeNull();
  });

  it("refuses to start in production without them, naming what's missing", () => {
    stub({ S3_BUCKET: "bucket" }, "production");

    expect(() => getStorageConfig()).toThrow(
      "S3_REGION, UPLOADS_AWS_ACCESS_KEY_ID, UPLOADS_AWS_SECRET_ACCESS_KEY not set",
    );
  });

  it("ignores AWS_ENDPOINT_URL in production, with a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    stub({ ...ALL, AWS_ENDPOINT_URL: "http://evil.example" }, "production");

    expect(getStorageConfig()).toMatchObject({ endpoint: null });
    expect(warn).toHaveBeenCalledWith(
      "AWS_ENDPOINT_URL is ignored in production",
    );
    warn.mockRestore();
  });

  it("starts in production with all of them", () => {
    stub(ALL, "production");

    expect(getStorageConfig()).toMatchObject({
      bucket: "bucket",
      endpoint: null,
    });
  });
});
