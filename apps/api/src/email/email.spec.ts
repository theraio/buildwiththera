import { afterEach, describe, expect, it, vi } from "vitest";
import { getEmailService } from "./email.ts";
import { getOtpEmail } from "./utils.ts";

describe("getEmailService", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("prints emails to the console without SMTP only when asked to, outside production", async () => {
    vi.stubEnv("SMTP_URL", "");
    vi.stubEnv("EMAIL_LOG_TO_CONSOLE", "1");
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    await getEmailService().send({
      to: "ana@example.com",
      subject: "Hi",
      text: "code 123456",
    });

    expect(info).toHaveBeenCalledWith(expect.stringContaining("123456"));
  });

  it("drops emails, printing nothing, without SMTP and without EMAIL_LOG_TO_CONSOLE", async () => {
    vi.stubEnv("SMTP_URL", "");
    vi.stubEnv("EMAIL_LOG_TO_CONSOLE", "");
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    await getEmailService().send({
      to: "ana@example.com",
      subject: "Hi",
      text: "code 123456",
    });

    expect(info).not.toHaveBeenCalled();
  });

  it("refuses to start in production with EMAIL_LOG_TO_CONSOLE, even with SMTP", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SMTP_URL", "smtp://mail.test:587");
    vi.stubEnv("EMAIL_FROM", "a@b.com");
    vi.stubEnv("EMAIL_LOG_TO_CONSOLE", "1");

    expect(() => getEmailService()).toThrow(/EMAIL_LOG_TO_CONSOLE/);
  });

  it("refuses to start in production without SMTP", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SMTP_URL", "");

    expect(() => getEmailService()).toThrow(/SMTP_URL is not set/);
  });

  it("requires a sender with SMTP", () => {
    vi.stubEnv("SMTP_URL", "smtp://mail.test:587");
    vi.stubEnv("EMAIL_FROM", "");

    expect(() => getEmailService()).toThrow(/EMAIL_FROM is not set/);
  });
});

describe("getOtpEmail", () => {
  it("puts the code in both versions, with no links or images", () => {
    const message = getOtpEmail("ana@example.com", "042517", 10);

    expect(message.to).toBe("ana@example.com");
    expect(message.text).toContain("042517");
    expect(message.html).toContain("042517");
    expect(message.html).not.toMatch(/<img|<a |http/i);
  });
});
