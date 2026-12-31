import { describe, expect, it } from "vitest";
import type { TaskItem } from "~/app/dashboard/_types/task";
import { getDueGroupKey, groupTasksByDue } from "./group-tasks-by-due";

// Wednesday, June 10, 2026: its week ends on Sunday the 14th.
const NOW = new Date(2026, 5, 10, 15, 30);

describe("getDueGroupKey", () => {
  it.each([
    [null, "none"],
    ["2026-06-09", "overdue"],
    ["2025-12-31", "overdue"],
    ["2026-06-10", "today"],
    ["2026-06-11", "week"],
    ["2026-06-14", "week"],
    ["2026-06-15", "later"],
    ["2027-01-01", "later"],
  ] as const)("puts %s in %s", (dueDate, key) => {
    expect(getDueGroupKey(dueDate, NOW)).toBe(key);
  });

  it("doesn't depend on the time of day", () => {
    expect(getDueGroupKey("2026-06-10", new Date(2026, 5, 10, 0, 0))).toBe(
      "today",
    );
    expect(getDueGroupKey("2026-06-10", new Date(2026, 5, 10, 23, 59))).toBe(
      "today",
    );
  });

  it("has no 'this week' left on a Sunday", () => {
    const sunday = new Date(2026, 5, 14, 9);

    expect(getDueGroupKey("2026-06-14", sunday)).toBe("today");
    expect(getDueGroupKey("2026-06-15", sunday)).toBe("later");
  });
});

describe("groupTasksByDue", () => {
  it("returns every group in display order, keeping each one's task order", () => {
    const task = (id: string, dueDate: string | null) =>
      ({ id, dueDate }) as TaskItem;
    const groups = groupTasksByDue(
      [
        task("a", "2026-06-01"),
        task("b", "2026-06-10"),
        task("c", "2026-06-12"),
        task("d", "2026-06-30"),
        task("e", null),
        task("f", "2026-06-02"),
      ],
      NOW,
    );

    expect(groups.map((group) => group.key)).toEqual([
      "overdue",
      "today",
      "week",
      "later",
      "none",
    ]);
    expect(groups.map((group) => group.tasks.map((t) => t.id))).toEqual([
      ["a", "f"],
      ["b"],
      ["c"],
      ["d"],
      ["e"],
    ]);
  });
});
