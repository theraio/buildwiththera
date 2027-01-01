import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../db/client.ts";
import { client } from "../db/schemas/client.ts";
import { task } from "../db/schemas/task.ts";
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

async function createClient(name = "Acme") {
  return owner().client.create({ name, contactEmail: "ana@acme.com" });
}

/** The titles of a board's column, in order. */
async function getColumn(clientId: string, status: string) {
  const tasks = await owner().task.list({ clientId });
  return tasks.filter((row) => row.status === status);
}

async function getTitles(clientId: string, status: string) {
  return (await getColumn(clientId, status)).map((row) => row.title);
}

async function createCards(
  clientId: string,
  titles: string[],
  status = "todo",
) {
  const cards = [];
  for (const title of titles) {
    cards.push(
      await owner().task.create({
        clientId,
        title,
        status: status as "todo",
      }),
    );
  }
  return cards;
}

describe("task.create", () => {
  it("appends to the end of its column with the defaults", async () => {
    const { id: clientId } = await createClient();

    const first = await owner().task.create({ clientId, title: "  One " });
    const second = await owner().task.create({ clientId, title: "Two" });
    const doing = await owner().task.create({
      clientId,
      title: "Doing",
      status: "in_progress",
      priority: "high",
    });

    expect(first).toMatchObject({
      title: "One",
      status: "backlog",
      priority: "medium",
      dueDate: null,
      labels: [],
      position: 1000,
    });
    expect(first).not.toHaveProperty("description");
    expect(second.position).toBe(2000);
    expect(doing).toMatchObject({
      status: "in_progress",
      priority: "high",
      position: 1000,
    });
  });

  it("keeps each client's board apart", async () => {
    const acme = await createClient("Acme");
    const globex = await createClient("Globex");

    await createCards(acme.id, ["A1", "A2"]);
    const other = await owner().task.create({
      clientId: globex.id,
      title: "G1",
      status: "todo",
    });

    expect(other.position).toBe(1000);
  });

  it("gives concurrent creates different positions", async () => {
    const { id: clientId } = await createClient();

    const created = await Promise.all(
      ["a", "b", "c", "d"].map((title) =>
        owner().task.create({ clientId, title }),
      ),
    );

    expect(new Set(created.map((row) => row.position)).size).toBe(4);
  });

  it("answers NOT_FOUND for an unknown client and BAD_REQUEST for a bad title", async () => {
    await expect(
      owner().task.create({ clientId: crypto.randomUUID(), title: "X" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    const { id: clientId } = await createClient();
    await expect(
      owner().task.create({ clientId, title: "   " }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("task.update", () => {
  it("changes only the fields sent, and clears description and due date with null", async () => {
    const { id: clientId } = await createClient();
    const created = await owner().task.create({ clientId, title: "Write" });
    const blocks = [{ type: "paragraph", content: [] }];

    const updated = await owner().task.update({
      id: created.id,
      title: "Write docs",
      description: blocks,
      priority: "low",
      dueDate: "2026-06-10",
      labels: [" docs ", "docs", "web"],
    });
    expect(updated).not.toHaveProperty("description");
    expect(updated).toMatchObject({
      title: "Write docs",
      priority: "low",
      dueDate: "2026-06-10",
      labels: ["docs", "web"],
      status: "backlog",
      position: created.position,
    });

    expect(await owner().task.get({ id: created.id })).toMatchObject({
      description: blocks,
    });

    const cleared = await owner().task.update({
      id: created.id,
      description: null,
      dueDate: null,
    });
    expect(cleared).toMatchObject({
      title: "Write docs",
      dueDate: null,
      labels: ["docs", "web"],
    });
    expect(await owner().task.get({ id: created.id })).toMatchObject({
      description: null,
    });
  });

  it("returns the task unchanged when nothing is sent", async () => {
    const { id: clientId } = await createClient();
    const created = await owner().task.create({ clientId, title: "Same" });

    await expect(owner().task.update({ id: created.id })).resolves.toEqual(
      created,
    );
  });

  it("answers NOT_FOUND for an unknown id", async () => {
    await expect(
      owner().task.update({ id: crypto.randomUUID(), title: "X" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects NUL in the title and labels as BAD_REQUEST, not a server error", async () => {
    const { id: clientId } = await createClient();
    const { id } = await owner().task.create({ clientId, title: "T" });

    await expect(
      owner().task.update({ id, title: "a\u0000b" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      owner().task.update({ id, labels: ["a\u0000b"] }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      owner().task.create({ clientId, title: "a\u0000b" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("rejects a bad due date, too many labels and non-list descriptions", async () => {
    const { id: clientId } = await createClient();
    const { id } = await owner().task.create({ clientId, title: "T" });

    for (const patch of [
      { dueDate: "tomorrow" },
      { labels: Array.from({ length: 11 }, (_, i) => `l${i}`) },
      { description: "text" as unknown as unknown[] },
    ]) {
      await expect(owner().task.update({ id, ...patch })).rejects.toMatchObject(
        { code: "BAD_REQUEST" },
      );
    }
  });
});

describe("task.get", () => {
  it("returns the task with its description, and NOT_FOUND for an unknown id", async () => {
    const { id: clientId } = await createClient();
    const created = await owner().task.create({ clientId, title: "Write" });

    await expect(owner().task.get({ id: created.id })).resolves.toEqual({
      ...created,
      description: null,
    });
    await expect(
      owner().task.get({ id: crypto.randomUUID() }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("task.move", () => {
  it("reorders within a column, rewriting only the moved card", async () => {
    const { id: clientId } = await createClient();
    const [a, b, c, d] = await createCards(clientId, ["A", "B", "C", "D"]);

    const moved = await owner().task.move({
      id: d.id,
      status: "todo",
      position: 1,
    });

    expect(await getTitles(clientId, "todo")).toEqual(["A", "D", "B", "C"]);
    expect(moved.position).toBe(1500);
    const rows = await getColumn(clientId, "todo");
    expect(rows.find((row) => row.id === a.id)?.position).toBe(a.position);
    expect(rows.find((row) => row.id === b.id)?.position).toBe(b.position);
    expect(rows.find((row) => row.id === c.id)?.position).toBe(c.position);

    await owner().task.move({ id: d.id, status: "todo", position: 0 });
    expect(await getTitles(clientId, "todo")).toEqual(["D", "A", "B", "C"]);
    await owner().task.move({ id: d.id, status: "todo", position: 99 });
    expect(await getTitles(clientId, "todo")).toEqual(["A", "B", "C", "D"]);
  });

  it("moves across columns, changing the status and leaving the old column alone", async () => {
    const { id: clientId } = await createClient();
    const [a, b] = await createCards(clientId, ["A", "B"]);
    await createCards(clientId, ["R1", "R2"], "review");

    const moved = await owner().task.move({
      id: a.id,
      status: "review",
      position: 1,
    });

    expect(moved.status).toBe("review");
    expect(await getTitles(clientId, "review")).toEqual(["R1", "A", "R2"]);
    expect(await getColumn(clientId, "todo")).toMatchObject([
      { id: b.id, position: b.position },
    ]);

    await owner().task.move({ id: b.id, status: "done", position: 0 });
    expect(await getTitles(clientId, "done")).toEqual(["B"]);
    expect(await getTitles(clientId, "todo")).toEqual([]);
  });

  it("renumbers the column with gaps of 1000 when no gap is left", async () => {
    const { id: clientId } = await createClient();
    const [a, b, c, d] = await createCards(clientId, ["A", "B", "C", "D"]);
    // Squeeze A, B and C against each other: nothing fits between them.
    for (const [row, position] of [
      [a, 10],
      [b, 11],
      [c, 12],
    ] as const) {
      await db.update(task).set({ position }).where(eq(task.id, row.id));
    }

    await owner().task.move({ id: d.id, status: "todo", position: 1 });

    const rows = await getColumn(clientId, "todo");
    expect(rows.map((row) => row.title)).toEqual(["A", "D", "B", "C"]);
    expect(rows.map((row) => row.position)).toEqual([1000, 2000, 3000, 4000]);
  });

  it("renumbers before a card dropped at the top of a column that sits at the limit", async () => {
    const { id: clientId } = await createClient();
    const [a, b] = await createCards(clientId, ["A", "B"]);
    await db
      .update(task)
      .set({ position: -1_000_000_000 })
      .where(eq(task.id, a.id));

    await owner().task.move({ id: b.id, status: "todo", position: 0 });

    const rows = await getColumn(clientId, "todo");
    expect(rows.map((row) => row.title)).toEqual(["B", "A"]);
    expect(rows.map((row) => row.position)).toEqual([1000, 2000]);
  });

  it("only moves cards of the same board", async () => {
    const acme = await createClient("Acme");
    const globex = await createClient("Globex");
    const [a] = await createCards(acme.id, ["A"]);
    await createCards(globex.id, ["G"]);

    await owner().task.move({ id: a.id, status: "done", position: 0 });

    expect(await getTitles(globex.id, "todo")).toEqual(["G"]);
    expect(await getTitles(globex.id, "done")).toEqual([]);
  });

  it("answers NOT_FOUND for an unknown id and leaves the board as it was", async () => {
    const { id: clientId } = await createClient();
    await createCards(clientId, ["A", "B"]);

    await expect(
      owner().task.move({
        id: crypto.randomUUID(),
        status: "todo",
        position: 0,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await getTitles(clientId, "todo")).toEqual(["A", "B"]);
  });

  it("rejects an unknown status and a negative position", async () => {
    const { id: clientId } = await createClient();
    const [a] = await createCards(clientId, ["A"]);

    await expect(
      owner().task.move({
        id: a.id,
        status: "doing" as "todo",
        position: 0,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      owner().task.move({ id: a.id, status: "todo", position: -1 }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("task.delete", () => {
  it("deletes the task and answers NOT_FOUND the second time", async () => {
    const { id: clientId } = await createClient();
    const [a, b] = await createCards(clientId, ["A", "B"]);

    await expect(owner().task.delete({ id: a.id })).resolves.toEqual({
      id: a.id,
    });
    expect(await getTitles(clientId, "todo")).toEqual(["B"]);
    await expect(owner().task.delete({ id: a.id })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(b).toBeDefined();
  });

  it("goes with its client", async () => {
    const { id: clientId } = await createClient();
    await createCards(clientId, ["A"]);

    await owner().client.delete({ id: clientId });

    expect(await db.select().from(task)).toEqual([]);
  });
});

describe("task.list", () => {
  it("with a client: its tasks by column, then position, with the client", async () => {
    const acme = await createClient("Acme");
    const globex = await createClient("Globex");
    await createCards(acme.id, ["Review"], "review");
    await createCards(acme.id, ["Backlog"], "backlog");
    const [t1, t2] = await createCards(acme.id, ["T1", "T2"]);
    await createCards(globex.id, ["Other"]);
    await owner().task.move({ id: t2.id, status: "todo", position: 0 });

    const list = await owner().task.list({ clientId: acme.id });

    expect(list.map((row) => row.title)).toEqual([
      "Backlog",
      "T2",
      "T1",
      "Review",
    ]);
    expect(list[0].client).toEqual({ name: "Acme", slug: "acme" });
    // Descriptions are large: only `task.get` returns them.
    expect(list[0]).not.toHaveProperty("description");
    expect(t1.id).toBeDefined();
  });

  it("without a client: every client's open tasks by due date (none last), then priority", async () => {
    const acme = await createClient("Acme");
    const globex = await createClient("Globex");
    const make = async (
      clientId: string,
      title: string,
      patch: {
        dueDate?: string;
        priority?: "low" | "medium" | "high";
        status?: "todo" | "done";
      } = {},
    ) => {
      const created = await owner().task.create({
        clientId,
        title,
        status: patch.status ?? "todo",
      });
      await owner().task.update({
        id: created.id,
        dueDate: patch.dueDate,
        priority: patch.priority,
      });
    };
    await make(acme.id, "no date", {});
    await make(acme.id, "late low", { dueDate: "2026-06-12", priority: "low" });
    await make(globex.id, "early", { dueDate: "2026-06-01" });
    await make(globex.id, "late high", {
      dueDate: "2026-06-12",
      priority: "high",
    });
    await make(globex.id, "done", { dueDate: "2026-05-01", status: "done" });

    const list = await owner().task.list({});

    expect(list.map((row) => row.title)).toEqual([
      "early",
      "late high",
      "late low",
      "no date",
    ]);
    expect(list.map((row) => row.client.slug)).toEqual([
      "globex",
      "globex",
      "acme",
      "acme",
    ]);
  });
});

describe("client.list openTaskCount", () => {
  it("counts each client's tasks that aren't done", async () => {
    const acme = await createClient("Acme");
    const globex = await createClient("Globex");
    const [a] = await createCards(acme.id, ["A", "B", "C"]);
    await createCards(acme.id, ["D"], "done");
    await owner().task.move({ id: a.id, status: "done", position: 0 });

    const list = await owner().client.list();

    expect(list.find((row) => row.id === acme.id)?.openTaskCount).toBe(2);
    expect(list.find((row) => row.id === globex.id)?.openTaskCount).toBe(0);
  });
});

describe("ownerProcedure", () => {
  const id = crypto.randomUUID();
  const procedures = [
    (caller: ReturnType<typeof callerFor>) => caller.task.list({}),
    (caller: ReturnType<typeof callerFor>) => caller.task.get({ id }),
    (caller: ReturnType<typeof callerFor>) =>
      caller.task.create({ clientId: id, title: "X" }),
    (caller: ReturnType<typeof callerFor>) =>
      caller.task.update({ id, title: "X" }),
    (caller: ReturnType<typeof callerFor>) =>
      caller.task.move({ id, status: "todo", position: 0 }),
    (caller: ReturnType<typeof callerFor>) => caller.task.delete({ id }),
  ];

  it.each(procedures.map((call, index) => [index, call] as const))(
    "procedure %i rejects a non-owner with FORBIDDEN and a guest with UNAUTHORIZED",
    async (_index, call) => {
      await expect(
        call(callerFor({ ...OWNER, email: "someone@example.com" })),
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(call(callerFor(null))).rejects.toMatchObject({
        code: "UNAUTHORIZED",
      });
    },
  );
});

describe("urgent priority", () => {
  it("is accepted and sorts above high in the cross-client list", async () => {
    const { id: clientId } = await createClient();
    const high = await owner().task.create({
      clientId,
      title: "High",
      priority: "high",
    });
    const urgent = await owner().task.create({ clientId, title: "Urgent" });
    await owner().task.update({ id: urgent.id, priority: "urgent" });

    const listed = await owner().task.list({});
    expect(listed.map((row) => row.id)).toEqual([urgent.id, high.id]);
    expect(listed[0].priority).toBe("urgent");
  });
});
