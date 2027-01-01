import { describe, expect, it } from "vitest";
import {
  MAX_COMMENT_LENGTH,
  MAX_LABEL_LENGTH,
  MAX_LABELS,
  TASK_ERRORS,
} from "./constants.ts";
import {
  createTaskCommentInputSchema,
  createTaskInputSchema,
  moveTaskInputSchema,
  taskFieldsInputSchema,
  taskTitleInputSchema,
  updateTaskInputSchema,
} from "./schemas.ts";

const ID = crypto.randomUUID();

function update(patch: Record<string, unknown>) {
  return updateTaskInputSchema.safeParse({ id: ID, ...patch });
}

function messages(result: { error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message);
}

describe("task title", () => {
  it("is trimmed, required and at most 200 characters", () => {
    expect(update({ title: "  Ship it  " }).data?.title).toBe("Ship it");
    expect(messages(update({ title: "   " }))).toEqual([
      TASK_ERRORS.titleInvalid,
    ]);
    expect(update({ title: "a".repeat(200) }).success).toBe(true);
    expect(update({ title: "a".repeat(201) }).success).toBe(false);
  });
});

describe("text Postgres can't store", () => {
  it("rejects NUL in a title and in a label", () => {
    expect(messages(update({ title: "a\u0000b" }))).toEqual([
      TASK_ERRORS.titleInvalid,
    ]);
    expect(messages(update({ labels: ["a\u0000b"] }))).toEqual([
      TASK_ERRORS.labelsInvalid,
    ]);
    expect(
      createTaskInputSchema.safeParse({ clientId: ID, title: "\u0000" })
        .success,
    ).toBe(false);
  });
});

describe("task description", () => {
  it("shares the page content rules and can be cleared", () => {
    expect(update({ description: [{ type: "paragraph" }] }).success).toBe(true);
    expect(update({ description: null }).success).toBe(true);
    expect(update({ description: "text" }).success).toBe(false);
    expect(update({ description: [["\u0000"]] }).success).toBe(false);
  });
});

describe("task due date", () => {
  it("is an ISO calendar date or null", () => {
    expect(update({ dueDate: "2026-06-10" }).success).toBe(true);
    expect(update({ dueDate: null }).success).toBe(true);
    expect(messages(update({ dueDate: "2026-02-30" }))).toEqual([
      TASK_ERRORS.dueDateInvalid,
    ]);
    expect(update({ dueDate: "2026-06-10T10:00:00Z" }).success).toBe(false);
    expect(update({ dueDate: "10/06/2026" }).success).toBe(false);
  });
});

describe("task labels", () => {
  it("trims and dedupes them", () => {
    expect(
      update({ labels: [" bug ", "ui", "bug", "ui "] }).data?.labels,
    ).toEqual(["bug", "ui"]);
  });

  it("allows 10 labels of 32 characters and no more", () => {
    const ten = Array.from({ length: MAX_LABELS }, (_, i) => `l${i}`);
    expect(update({ labels: ten }).success).toBe(true);
    expect(update({ labels: [...ten, "extra"] }).success).toBe(false);
    expect(update({ labels: ["a".repeat(MAX_LABEL_LENGTH)] }).success).toBe(
      true,
    );
    expect(update({ labels: ["a".repeat(MAX_LABEL_LENGTH + 1)] }).success).toBe(
      false,
    );
  });

  it("rejects blank labels", () => {
    expect(messages(update({ labels: ["  "] }))).toEqual([
      TASK_ERRORS.labelsInvalid,
    ]);
  });
});

describe("task create and move", () => {
  it("defaults a new task to backlog and medium priority", () => {
    expect(
      createTaskInputSchema.parse({ clientId: ID, title: "Do it" }),
    ).toMatchObject({ status: "backlog", priority: "medium" });
  });

  it("rejects an unknown status and a negative or fractional position", () => {
    expect(
      moveTaskInputSchema.safeParse({ id: ID, status: "todo", position: 0 })
        .success,
    ).toBe(true);
    for (const bad of [
      { status: "doing", position: 0 },
      { status: "todo", position: -1 },
      { status: "todo", position: 1.5 },
      { status: "todo", position: 10_001 },
    ]) {
      expect(moveTaskInputSchema.safeParse({ id: ID, ...bad }).success).toBe(
        false,
      );
    }
  });
});

describe("task form fields", () => {
  const fields = {
    title: " Ship it ",
    priority: "high",
    dueDate: null,
    labels: ["ui", "ui"],
  };

  it("trims the title and drops repeated labels", () => {
    expect(taskFieldsInputSchema.parse(fields)).toEqual({
      ...fields,
      title: "Ship it",
      labels: ["ui"],
    });
  });

  it("needs every field, with the due date null when there's none", () => {
    expect(
      taskFieldsInputSchema.safeParse({ ...fields, dueDate: undefined })
        .success,
    ).toBe(false);
    expect(
      taskFieldsInputSchema.safeParse({ ...fields, dueDate: "2026-06-10" })
        .success,
    ).toBe(true);
  });

  it("takes the title alone for the add-task form", () => {
    expect(messages(taskTitleInputSchema.safeParse({ title: "  " }))).toEqual([
      TASK_ERRORS.titleInvalid,
    ]);
  });
});

describe("task comment", () => {
  function comment(body: unknown) {
    return createTaskCommentInputSchema.safeParse({ taskId: ID, body });
  }

  it("is trimmed markdown, required and at most 10,000 characters", () => {
    expect(comment("  **Done**  ").data?.body).toBe("**Done**");
    expect(messages(comment("   "))).toEqual([TASK_ERRORS.commentInvalid]);
    expect(comment("a".repeat(MAX_COMMENT_LENGTH)).success).toBe(true);
    expect(comment("a".repeat(MAX_COMMENT_LENGTH + 1)).success).toBe(false);
    expect(messages(comment("a\u0000b"))).toEqual([TASK_ERRORS.commentInvalid]);
  });
});
