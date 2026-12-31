import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import posthog from "posthog-js";
import {
  captureEvent,
  identifyUser,
  initAnalytics,
  isPrivatePath,
  resetAnalytics,
} from "./analytics";

vi.mock("posthog-js", () => ({
  default: {
    init: vi.fn(),
    capture: vi.fn(),
    identify: vi.fn(),
    reset: vi.fn(),
  },
}));

describe("initAnalytics", () => {
  const originalKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const originalHost = process.env.NEXT_PUBLIC_POSTHOG_HOST;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = originalKey;
    process.env.NEXT_PUBLIC_POSTHOG_HOST = originalHost;
  });

  it("initializes PostHog with the configured key", () => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test_key";
    delete process.env.NEXT_PUBLIC_POSTHOG_HOST;

    initAnalytics();

    expect(posthog.init).toHaveBeenCalledWith(
      "phc_test_key",
      expect.objectContaining({ api_host: "https://us.i.posthog.com" }),
    );
  });

  it("uses a custom host when configured", () => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test_key";
    process.env.NEXT_PUBLIC_POSTHOG_HOST = "https://analytics.example.com";

    initAnalytics();

    expect(posthog.init).toHaveBeenCalledWith(
      "phc_test_key",
      expect.objectContaining({ api_host: "https://analytics.example.com" }),
    );
  });

  it("never initializes PostHog on the dashboard or the client portal", () => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test_key";

    for (const path of ["/dashboard", "/dashboard/acme/p/1", "/c/acme"]) {
      window.history.pushState({}, "", path);
      initAnalytics();
    }

    expect(posthog.init).not.toHaveBeenCalled();
    window.history.pushState({}, "", "/");
  });

  it("drops events fired while the browser is on a private path", () => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test_key";
    initAnalytics();
    const { before_send } = vi.mocked(posthog.init).mock.calls[0][1]!;
    const beforeSend = before_send as (event: unknown) => unknown;
    const event = { event: "$pageview" };

    window.history.pushState({}, "", "/es");
    expect(beforeSend(event)).toBe(event);
    window.history.pushState({}, "", "/dashboard/acme/p/1");
    expect(beforeSend(event)).toBeNull();
    window.history.pushState({}, "", "/c/acme");
    expect(beforeSend(event)).toBeNull();
    window.history.pushState({}, "", "/");
  });

  it("does not initialize PostHog when no key is configured", () => {
    delete process.env.NEXT_PUBLIC_POSTHOG_KEY;

    initAnalytics();

    expect(posthog.init).not.toHaveBeenCalled();
  });
});

describe("captureEvent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to posthog.capture with the event and properties", () => {
    captureEvent("signup_completed", { plan: "pro" });

    expect(posthog.capture).toHaveBeenCalledWith("signup_completed", {
      plan: "pro",
    });
  });
});

describe("identifyUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to posthog.identify with the id and properties", () => {
    identifyUser("user-123", { plan: "pro" });

    expect(posthog.identify).toHaveBeenCalledWith("user-123", {
      plan: "pro",
    });
  });
});

describe("resetAnalytics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to posthog.reset", () => {
    resetAnalytics();

    expect(posthog.reset).toHaveBeenCalled();
  });
});

describe("isPrivatePath", () => {
  it("covers the dashboard and portal by path segment", () => {
    expect(isPrivatePath("/dashboard")).toBe(true);
    expect(isPrivatePath("/dashboard/acme")).toBe(true);
    expect(isPrivatePath("/c/acme")).toBe(true);
    expect(isPrivatePath("/")).toBe(false);
    expect(isPrivatePath("/es")).toBe(false);
    expect(isPrivatePath("/dashboards")).toBe(false);
    expect(isPrivatePath("/contact")).toBe(false);
  });
});
