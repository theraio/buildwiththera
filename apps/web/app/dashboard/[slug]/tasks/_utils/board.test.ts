import { describe, expect, it } from "vitest";
import type { TaskItem } from "~/app/dashboard/_types/task";
import type { BoardColumns } from "~/app/dashboard/[slug]/tasks/_types/board";
import {
  findCard,
  findColumn,
  groupTasks,
  moveToColumn,
  placeCard,
  reorderColumn,
} from "./board";

function board(partial: Partial<BoardColumns>): BoardColumns {
  return {
    backlog: [],
    todo: [],
    in_progress: [],
    review: [],
    done: [],
    ...partial,
  };
}

describe("groupTasks", () => {
  it("fills every column, keeping the order it was given", () => {
    const tasks = [
      { id: "a", status: "todo" },
      { id: "b", status: "review" },
      { id: "c", status: "todo" },
    ] as TaskItem[];

    expect(groupTasks(tasks)).toEqual(
      board({ todo: ["a", "c"], review: ["b"] }),
    );
  });
});

describe("findColumn and findCard", () => {
  const columns = board({ todo: ["a", "b"], done: ["c"] });

  it("finds a card's column, and a column by its own name", () => {
    expect(findColumn(columns, "c")).toBe("done");
    expect(findColumn(columns, "review")).toBe("review");
    expect(findColumn(columns, "nope")).toBeUndefined();
  });

  it("finds a card's place", () => {
    expect(findCard(columns, "b")).toEqual({ status: "todo", index: 1 });
    expect(findCard(columns, "nope")).toBeUndefined();
  });
});

describe("moveToColumn", () => {
  const columns = board({ todo: ["a", "b"], review: ["x", "y"] });

  it("puts the card before the one it's over, or after it when it's below the middle", () => {
    expect(moveToColumn(columns, "a", "y", false)).toEqual(
      board({ todo: ["b"], review: ["x", "a", "y"] }),
    );
    expect(moveToColumn(columns, "a", "y", true)).toEqual(
      board({ todo: ["b"], review: ["x", "y", "a"] }),
    );
  });

  it("puts the card at the bottom when it's over a column, empty or not", () => {
    expect(moveToColumn(columns, "a", "done", false)).toEqual(
      board({ todo: ["b"], review: ["x", "y"], done: ["a"] }),
    );
    expect(moveToColumn(columns, "a", "review", false).review).toEqual([
      "x",
      "y",
      "a",
    ]);
  });

  it("leaves the board alone within a column or for unknown ids", () => {
    expect(moveToColumn(columns, "a", "b", true)).toBe(columns);
    expect(moveToColumn(columns, "a", "todo", false)).toBe(columns);
    expect(moveToColumn(columns, "nope", "x", false)).toBe(columns);
  });
});

describe("reorderColumn", () => {
  const columns = board({ todo: ["a", "b", "c"], review: ["x"] });

  it("moves the card to the place of the one it was dropped on", () => {
    expect(reorderColumn(columns, "a", "c").todo).toEqual(["b", "c", "a"]);
    expect(reorderColumn(columns, "c", "a").todo).toEqual(["c", "a", "b"]);
  });

  it("leaves the board alone for the same card, another column or unknown ids", () => {
    expect(reorderColumn(columns, "a", "a")).toBe(columns);
    expect(reorderColumn(columns, "a", "x")).toBe(columns);
    expect(reorderColumn(columns, "a", "review")).toBe(columns);
    expect(reorderColumn(columns, "a", "nope")).toBe(columns);
  });
});

describe("placeCard", () => {
  const columns = board({ todo: ["a", "b", "c"], review: ["x"] });

  it("moves within a column to an index, clamped to the column", () => {
    expect(placeCard(columns, "a", "todo", 1).todo).toEqual(["b", "a", "c"]);
    expect(placeCard(columns, "c", "todo", 0).todo).toEqual(["c", "a", "b"]);
    expect(placeCard(columns, "a", "todo", Infinity).todo).toEqual([
      "b",
      "c",
      "a",
    ]);
    expect(placeCard(columns, "c", "todo", -5).todo).toEqual(["c", "a", "b"]);
  });

  it("moves to another column, leaving the old one without it", () => {
    expect(placeCard(columns, "b", "review", Infinity)).toEqual(
      board({ todo: ["a", "c"], review: ["x", "b"] }),
    );
    expect(placeCard(columns, "b", "done", 0)).toEqual(
      board({ todo: ["a", "c"], review: ["x"], done: ["b"] }),
    );
  });

  it("leaves the board alone for an unknown card", () => {
    expect(placeCard(columns, "nope", "todo", 0)).toBe(columns);
  });
});
