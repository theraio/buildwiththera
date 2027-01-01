import { TASK_ERRORS } from "@thera/contracts/tasks";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../db/client.ts";
import { client } from "../db/schemas/client.ts";
import { createTestDatabase } from "../db/test-database.ts";
import { appRouter } from "../trpc/root-router.ts";
import { createCallerFactory } from "../trpc/trpc.ts";
import type { Context } from "../trpc/types.ts";

const OWNER = {
  id: crypto.randomUUID(),
  email: "owner@example.com",
  name: "Owner",
};

const createCaller = createCallerFactory(appRouter);

let db: Database;
let close: () => Promise<void>;

function callerFor(user: Context["user"]) {
  return createCaller({
    db,
    user,
    ownerEmail: OWNER.email,
    storage: null,
    github: null,
    resHeaders: new Headers(),
  });
}

const owner = () => callerFor(OWNER);

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());
beforeEach(async () => {
  await db.delete(client);
});

async function createTask() {
  const { id: clientId } = await owner().client.create({
    name: "Acme",
    contactEmail: "ana@acme.com",
  });
  return owner().task.create({ clientId, title: "Ship it" });
}

describe("taskComment", () => {
  it("adds comments to a task and lists them oldest first", async () => {
    const created = await createTask();

    await owner().taskComment.create({ taskId: created.id, body: " First " });
    await owner().taskComment.create({
      taskId: created.id,
      body: "**Second**",
    });

    const comments = await owner().taskComment.list({ taskId: created.id });
    expect(comments.map((row) => row.body)).toEqual(["First", "**Second**"]);
  });

  it("counts a task's comments in the board list", async () => {
    const created = await createTask();
    await owner().taskComment.create({ taskId: created.id, body: "One" });
    await owner().taskComment.create({ taskId: created.id, body: "Two" });

    const [listed] = await owner().task.list({ clientId: created.clientId });
    expect(listed.commentCount).toBe(2);
  });

  it("refuses a comment on a task that doesn't exist", async () => {
    await expect(
      owner().taskComment.create({
        taskId: crypto.randomUUID(),
        body: "Hello",
      }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: TASK_ERRORS.notFound,
    });
  });

  it("deletes a comment, and says so when it's already gone", async () => {
    const created = await createTask();
    const comment = await owner().taskComment.create({
      taskId: created.id,
      body: "Temporary",
    });

    await owner().taskComment.delete({ id: comment.id });
    expect(await owner().taskComment.list({ taskId: created.id })).toEqual([]);
    await expect(
      owner().taskComment.delete({ id: comment.id }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: TASK_ERRORS.commentNotFound,
    });
  });

  it("goes away with its task", async () => {
    const created = await createTask();
    await owner().taskComment.create({ taskId: created.id, body: "Note" });

    await owner().task.delete({ id: created.id });
    expect(await owner().taskComment.list({ taskId: created.id })).toEqual([]);
  });

  it("is for the owner only", async () => {
    const created = await createTask();
    const stranger = callerFor({
      id: crypto.randomUUID(),
      email: "client@example.com",
      name: "Client",
    });

    await expect(
      stranger.taskComment.list({ taskId: created.id }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      callerFor(null).taskComment.create({ taskId: created.id, body: "Hi" }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
