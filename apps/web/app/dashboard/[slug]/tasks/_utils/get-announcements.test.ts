import { describe, expect, it } from "vitest";
import type { BoardColumns } from "~/app/dashboard/[slug]/tasks/_types/board";
import { getAnnouncements } from "./get-announcements";

const columns: BoardColumns = {
  backlog: [],
  todo: ["a", "b", "c"],
  in_progress: [],
  review: ["x"],
  done: [],
};
const titles = { a: "Write docs", b: "Fix bug", c: "Ship it", x: "Review PR" };
const announcements = getAnnouncements({ columns, titles });

// dnd-kit passes much more than ids; the announcements only read these.
const ref = (id: string) => ({ id }) as never;

describe("getAnnouncements", () => {
  it("names the task, its column and its place when it's picked up", () => {
    expect(announcements.onDragStart?.({ active: ref("b") })).toBe(
      'Picked up task "Fix bug" from Todo, position 2 of 3.',
    );
  });

  it("says what it's over: a task in its column, or a column", () => {
    expect(
      announcements.onDragOver?.({ active: ref("a"), over: ref("x") }),
    ).toBe(
      'task "Write docs" is over task "Review PR", in Review, position 1 of 1.',
    );
    expect(
      announcements.onDragOver?.({ active: ref("a"), over: ref("done") }),
    ).toBe('task "Write docs" is over the Done column.');
    expect(
      announcements.onDragOver?.({ active: ref("a"), over: ref("a") }),
    ).toBeUndefined();
    expect(announcements.onDragOver?.({ active: ref("a"), over: null })).toBe(
      'task "Write docs" is not over a column.',
    );
  });

  it("says where a task landed, counting a reorder within the column", () => {
    expect(
      announcements.onDragEnd?.({ active: ref("a"), over: ref("c") }),
    ).toBe('task "Write docs" was dropped in Todo, position 3 of 3.');
    expect(
      announcements.onDragEnd?.({ active: ref("x"), over: ref("review") }),
    ).toBe('task "Review PR" was dropped in Review, position 1 of 1.');
    expect(announcements.onDragEnd?.({ active: ref("a"), over: null })).toBe(
      'task "Write docs" was dropped outside the columns and stays in Todo, position 1 of 3.',
    );
  });

  it("says the move was cancelled", () => {
    expect(announcements.onDragCancel?.({ active: ref("a"), over: null })).toBe(
      'Moving task "Write docs" was cancelled. It goes back to where it was.',
    );
  });
});
