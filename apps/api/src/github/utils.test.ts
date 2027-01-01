import { describe, expect, it } from "vitest";
import {
  getCommitWeeks,
  getErrorKey,
  getMedian,
  getPullRequestStats,
  getWeekStart,
} from "./utils.ts";

describe("getWeekStart", () => {
  it("is the Sunday 00:00 UTC of the week", () => {
    expect(getWeekStart(new Date("2026-06-17T12:30:00Z")).toISOString()).toBe(
      "2026-06-14T00:00:00.000Z",
    );
    expect(getWeekStart(new Date("2026-06-14T23:59:59Z")).toISOString()).toBe(
      "2026-06-14T00:00:00.000Z",
    );
    expect(getWeekStart(new Date("2026-06-20T23:59:59Z")).toISOString()).toBe(
      "2026-06-14T00:00:00.000Z",
    );
  });
});

describe("getCommitWeeks", () => {
  const now = new Date("2026-06-17T12:00:00Z");
  const seconds = (iso: string) => Date.parse(iso) / 1000;

  it("returns the last 12 weeks, oldest first, the current one included", () => {
    const weeks = getCommitWeeks([], now);

    expect(weeks).toHaveLength(12);
    expect(weeks[0].weekStart).toBe("2026-03-29");
    expect(weeks[11].weekStart).toBe("2026-06-14");
  });

  it("fills the weeks GitHub lists and leaves a 0 where it doesn't", () => {
    const weeks = getCommitWeeks(
      [
        { week: seconds("2025-01-05T00:00:00Z"), total: 99 },
        { week: seconds("2026-04-05T00:00:00Z"), total: 4 },
        { week: seconds("2026-06-14T00:00:00Z"), total: 7 },
      ],
      now,
    );

    expect(weeks.map((week) => week.commits)).toEqual([
      0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7,
    ]);
  });

  it("counts no commits for an empty repository's empty body", () => {
    expect(getCommitWeeks("", now).every((week) => week.commits === 0)).toBe(
      true,
    );
  });
});

describe("getMedian", () => {
  it("is the middle value of an odd count", () => {
    expect(getMedian([9, 1, 5])).toBe(5);
  });

  it("is the mean of the two middle values of an even count", () => {
    expect(getMedian([8, 2, 4, 10])).toBe(6);
  });

  it("is null for none and the value itself for one", () => {
    expect(getMedian([])).toBeNull();
    expect(getMedian([3])).toBe(3);
  });
});

describe("getPullRequestStats", () => {
  const since = new Date("2026-03-19T00:00:00Z");

  it("counts PRs opened and merged inside the window, and each merge's hours", () => {
    const result = getPullRequestStats(
      [
        {
          created_at: "2026-06-10T00:00:00Z",
          merged_at: "2026-06-10T10:00:00Z",
        },
        // Opened before the window, merged inside it: only merged counts.
        {
          created_at: "2026-01-01T00:00:00Z",
          merged_at: "2026-03-20T00:00:00Z",
        },
        { created_at: "2026-05-01T00:00:00Z", merged_at: null },
        // Merged before the window.
        {
          created_at: "2026-02-01T00:00:00Z",
          merged_at: "2026-02-02T00:00:00Z",
        },
      ],
      since,
    );

    expect(result.opened).toBe(2);
    expect(result.merged).toBe(2);
    expect(result.mergeHours[0]).toBe(10);
  });
});

describe("getErrorKey", () => {
  it("tells a missing repo, a rate limit and anything else apart", () => {
    expect(getErrorKey({ status: 404 })).toBe("github.repoUnavailable");
    expect(getErrorKey({ status: 403 })).toBe("github.repoUnavailable");
    expect(
      getErrorKey({
        status: 403,
        response: { headers: { "x-ratelimit-remaining": "0" } },
      }),
    ).toBe("github.rateLimited");
    expect(getErrorKey({ status: 429 })).toBe("github.rateLimited");
    expect(getErrorKey({ status: 500 })).toBe("github.requestFailed");
    expect(getErrorKey(new Error("socket hang up"))).toBe(
      "github.requestFailed",
    );
  });
});
