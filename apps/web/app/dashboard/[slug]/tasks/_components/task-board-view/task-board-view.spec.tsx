import type {
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from "@dnd-kit/core";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeTask } from "~/app/dashboard/_mocks/tasks";
import {
  resetTrpcMocks,
  trpcError,
  trpcMocks,
} from "~/app/dashboard/_mocks/trpc";
import TaskBoardView from "./task-board-view";

const dnd = vi.hoisted(() => ({
  props: {} as {
    onDragStart: (event: DragStartEvent) => void;
    onDragOver: (event: DragOverEvent) => void;
    onDragEnd: (event: DragEndEvent) => void;
    onDragCancel: () => void;
  },
}));

vi.mock("@dnd-kit/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@dnd-kit/core")>();
  return {
    ...actual,
    // The overlay is measured by its own (unlaid-out) wrapper in jsdom; the cards are what's tested.
    DragOverlay: () => null,
    // The real context, with its handlers exposed so a spec can play a drag without a pointer.
    DndContext: (props: typeof dnd.props & Record<string, unknown>) => {
      dnd.props = props;
      return <actual.DndContext {...(props as object)} />;
    },
  };
});
vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("~/app/dashboard/_mocks/trpc")).trpcModuleMock,
);
vi.mock("~/components/widgets/rich-text-editor", () => ({
  LazyRichTextEditor: () => (
    <div role="textbox" aria-label="Task description" />
  ),
}));

const TASKS = [
  makeTask({ id: "a", title: "Write docs", status: "todo", position: 1000 }),
  makeTask({ id: "b", title: "Fix bug", status: "todo", position: 2000 }),
  makeTask({ id: "c", title: "Ship it", status: "review", position: 1000 }),
];

const COLUMNS = ["Backlog", "Todo", "In progress", "Review", "Done"];

function renderBoard(tasks = TASKS) {
  return render(
    <TaskBoardView clientId="client-1" tasks={tasks} view="board" />,
  );
}

/** The titles of the cards in a column, top to bottom. */
function getCards(column: string) {
  const list = screen.getByRole("list", { name: new RegExp(`^${column}`) });
  return within(list)
    .queryAllByRole("button", { name: /^Move task:/ })
    .map((handle) =>
      handle.getAttribute("aria-label")?.replace("Move task: ", ""),
    );
}

/** What dnd-kit hands the handlers is much more than the board reads: only that is built. */
function event<T>(fields: object): T {
  return fields as unknown as T;
}

/** A card or column as dnd-kit hands it over. */
const target = (id: string) =>
  ({ id, rect: { current: { translated: null } } }) as never;

/**
 * Plays a pointer drag the way dnd-kit reports it. A card dragged into another column ends up
 * over its own slot there, so `dropOn` is the card itself for those.
 */
async function drag(activeId: string, overId: string, dropOn = overId) {
  await act(async () =>
    dnd.props.onDragStart(event({ active: target(activeId) })),
  );
  await act(async () =>
    dnd.props.onDragOver(
      event({
        active: target(activeId),
        over: target(overId),
      }),
    ),
  );
  await act(async () =>
    dnd.props.onDragEnd(
      event({
        active: target(activeId),
        over: target(dropOn),
      }),
    ),
  );
}

/**
 * jsdom has no layout, so every rect is zero and dnd-kit can't tell what a card is over. This
 * lays the board out: columns 300px apart, cards stacked 80px apart inside them.
 */
function stubLayout() {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const section = this.closest("section");
      const column = section
        ? [...section.parentElement!.children].indexOf(section)
        : 0;
      const card = this.closest("li");
      const row = card ? [...card.parentElement!.children].indexOf(card) : 0;
      const [left, top, width, height] = card
        ? [column * 300 + 12, 50 + row * 80, 256, 70]
        : this.tagName === "UL"
          ? [column * 300 + 12, 50, 256, 400]
          : [column * 300, 0, 280, 500];

      return {
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
        x: left,
        y: top,
        toJSON: () => ({}),
      };
    },
  );
}

describe("TaskBoardView", () => {
  beforeEach(() => {
    resetTrpcMocks();
    // Pending, like a server that hasn't answered yet: the board shows its optimistic copy.
    trpcMocks.taskMove.mockReturnValue(new Promise(() => {}));
  });
  afterEach(() => vi.restoreAllMocks());

  it("shows the five columns with their cards in order and their counts", () => {
    renderBoard();

    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(COLUMNS.map((name) => expect.stringContaining(name)));
    expect(getCards("Todo")).toEqual(["Write docs", "Fix bug"]);
    expect(getCards("Review")).toEqual(["Ship it"]);
    expect(getCards("Backlog")).toEqual([]);
    expect(
      within(screen.getByRole("region", { name: /^Todo/ })).getByText("2"),
    ).toBeVisible();
  });

  it("shows each card's priority as text, and its due date and labels", () => {
    renderBoard([
      makeTask({
        id: "a",
        title: "Write docs",
        priority: "high",
        dueDate: "2026-06-10",
        labels: ["docs"],
      }),
    ]);

    expect(screen.getByText("High priority")).toBeVisible();
    expect(screen.getByText("Due Jun 10, 2026")).toBeVisible();
    expect(screen.getByText("docs")).toBeVisible();
  });

  it("moves a card across columns at once, before the server has answered", async () => {
    renderBoard();

    await drag("a", "c", "a");

    expect(getCards("Todo")).toEqual(["Fix bug"]);
    expect(getCards("Review")).toEqual(["Write docs", "Ship it"]);
    expect(trpcMocks.taskMove).toHaveBeenCalledWith({
      id: "a",
      status: "review",
      position: 0,
    });
  });

  it("settles on what the server has once the move is saved", async () => {
    let finish: (value: unknown) => void = () => {};
    trpcMocks.taskMove.mockReturnValue(
      new Promise((resolve) => (finish = resolve)),
    );
    const { rerender } = renderBoard();

    await drag("a", "c", "a");
    await act(async () => finish({}));
    // The refetch brings the new order.
    rerender(
      <TaskBoardView
        clientId="client-1"
        view="board"
        tasks={[
          TASKS[1],
          makeTask({
            id: "a",
            title: "Write docs",
            status: "review",
            position: 500,
          }),
          TASKS[2],
        ]}
      />,
    );

    await waitFor(() => expect(trpcMocks.invalidate).toHaveBeenCalled());
    expect(getCards("Todo")).toEqual(["Fix bug"]);
    expect(getCards("Review")).toEqual(["Write docs", "Ship it"]);
  });

  it("reorders within a column", async () => {
    renderBoard();

    await drag("a", "b");

    expect(getCards("Todo")).toEqual(["Fix bug", "Write docs"]);
    expect(trpcMocks.taskMove).toHaveBeenCalledWith({
      id: "a",
      status: "todo",
      position: 1,
    });
  });

  it("drops into an empty column", async () => {
    renderBoard();

    await drag("a", "done", "a");

    expect(getCards("Done")).toEqual(["Write docs"]);
    expect(trpcMocks.taskMove).toHaveBeenCalledWith({
      id: "a",
      status: "done",
      position: 0,
    });
  });

  it("puts the card back and says so when the server refuses the move", async () => {
    trpcMocks.taskMove.mockRejectedValue(trpcError("tasks.notFound"));
    renderBoard();

    await drag("a", "c", "a");

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        `Couldn't move "Write docs" to Review. That task doesn't exist. It may have been deleted. It was put back.`,
      ),
    );
    expect(getCards("Todo")).toEqual(["Write docs", "Fix bug"]);
    expect(getCards("Review")).toEqual(["Ship it"]);
  });

  it("asks nothing of the server for a drop where the card already was", async () => {
    renderBoard();

    await drag("a", "a");

    expect(trpcMocks.taskMove).not.toHaveBeenCalled();
    expect(getCards("Todo")).toEqual(["Write docs", "Fix bug"]);
  });

  it("puts a cancelled drag back where it was", async () => {
    renderBoard();

    await act(async () =>
      dnd.props.onDragStart(event({ active: target("a") })),
    );
    await act(async () =>
      dnd.props.onDragOver(
        event({
          active: target("a"),
          over: target("c"),
        }),
      ),
    );
    expect(getCards("Review")).toEqual(["Write docs", "Ship it"]);
    await act(async () => dnd.props.onDragCancel());

    expect(getCards("Todo")).toEqual(["Write docs", "Fix bug"]);
    expect(trpcMocks.taskMove).not.toHaveBeenCalled();
  });

  it("keeps keyboard focus on the card's grip after it lands in another column", async () => {
    renderBoard();

    await drag("a", "c", "a");

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Move task: Write docs" }),
      ).toHaveFocus(),
    );
  });

  it("moves a card with the keyboard, announcing each step with titles and column names", async () => {
    stubLayout();
    const user = userEvent.setup();
    renderBoard();
    const handle = screen.getByRole("button", {
      name: "Move task: Write docs",
    });
    const announcement = () =>
      document.querySelector('[aria-live="assertive"]')?.textContent;

    expect(handle).toHaveAttribute("aria-roledescription", "sortable");
    expect(handle).toHaveAccessibleDescription(/press space to pick it up/);

    handle.focus();
    await user.keyboard(" ");
    await waitFor(() =>
      expect(announcement()).toContain(
        'Picked up task "Write docs" from Todo, position 1 of 2.',
      ),
    );

    // The slot left behind keeps the focus, and shows it.
    const slot = handle.closest(".border-dashed");
    expect(slot).toHaveClass("has-focus-visible:outline-2");
    expect(handle).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    await waitFor(() =>
      expect(announcement()).toMatch(/task "Write docs" is over .*In progress/),
    );

    await user.keyboard(" ");
    await waitFor(() =>
      expect(announcement()).toBe(
        'task "Write docs" was dropped in In progress, position 1 of 1.',
      ),
    );
    expect(trpcMocks.taskMove).toHaveBeenCalledWith({
      id: "a",
      status: "in_progress",
      position: 0,
    });
    expect(getCards("In progress")).toEqual(["Write docs"]);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Move task: Write docs" }),
      ).toHaveFocus(),
    );
  });

  it("cancels a keyboard drag with Escape, saying so", async () => {
    stubLayout();
    const user = userEvent.setup();
    renderBoard();

    screen.getByRole("button", { name: "Move task: Write docs" }).focus();
    await user.keyboard(" ");
    await user.keyboard("{ArrowRight}");
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(
        document.querySelector('[aria-live="assertive"]')?.textContent,
      ).toContain('Moving task "Write docs" was cancelled'),
    );
    expect(getCards("Todo")).toEqual(["Write docs", "Fix bug"]);
    expect(trpcMocks.taskMove).not.toHaveBeenCalled();
  });

  it("opens the task's sheet from its title", async () => {
    const user = userEvent.setup();
    renderBoard();

    await user.click(screen.getByRole("button", { name: "Fix bug" }));

    const sheet = screen.getByRole("dialog", { name: "Task details" });
    expect(within(sheet).getByRole("textbox", { name: "Title" })).toHaveValue(
      "Fix bug",
    );
  });

  describe("each card's Move menu (an alternative to dragging)", () => {
    const openMenu = async (
      user: ReturnType<typeof userEvent.setup>,
      title: string,
    ) => {
      await user.click(screen.getByRole("button", { name: `Move ${title}` }));
      return screen.getByRole("dialog", { name: `Move ${title}` });
    };

    it("moves a card to another column at once, announces it and keeps focus on the Move button", async () => {
      const user = userEvent.setup();
      renderBoard();

      const menu = await openMenu(user, "Write docs");
      await user.click(within(menu).getByRole("button", { name: "Review" }));

      expect(getCards("Todo")).toEqual(["Fix bug"]);
      expect(getCards("Review")).toEqual(["Ship it", "Write docs"]);
      expect(trpcMocks.taskMove).toHaveBeenCalledWith({
        id: "a",
        status: "review",
        position: 1,
      });
      expect(
        screen.getByText('Moved "Write docs" to Review, position 2 of 2.'),
      ).toHaveAttribute("role", "status");
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Move Write docs" }),
        ).toHaveFocus(),
      );
    });

    it("moves a card up, down, to the top and to the bottom of its column", async () => {
      const user = userEvent.setup();
      renderBoard();

      await user.click(
        within(await openMenu(user, "Write docs")).getByRole("button", {
          name: "Move down",
        }),
      );
      expect(getCards("Todo")).toEqual(["Fix bug", "Write docs"]);
      expect(trpcMocks.taskMove).toHaveBeenLastCalledWith({
        id: "a",
        status: "todo",
        position: 1,
      });
      expect(
        screen.getByText('Moved "Write docs" to Todo, position 2 of 2.'),
      ).toBeVisible();
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Move Write docs" }),
        ).toHaveFocus(),
      );

      await user.click(
        within(await openMenu(user, "Write docs")).getByRole("button", {
          name: "Move to top",
        }),
      );
      expect(getCards("Todo")).toEqual(["Write docs", "Fix bug"]);

      await user.click(
        within(await openMenu(user, "Write docs")).getByRole("button", {
          name: "Move to bottom",
        }),
      );
      expect(getCards("Todo")).toEqual(["Fix bug", "Write docs"]);

      await user.click(
        within(await openMenu(user, "Write docs")).getByRole("button", {
          name: "Move up",
        }),
      );
      expect(getCards("Todo")).toEqual(["Write docs", "Fix bug"]);
    });

    it("disables the moves that don't apply", async () => {
      const user = userEvent.setup();
      renderBoard();

      const first = await openMenu(user, "Write docs");
      expect(
        within(first).getByRole("button", { name: "Move up" }),
      ).toBeDisabled();
      expect(
        within(first).getByRole("button", { name: "Move to top" }),
      ).toBeDisabled();
      expect(
        within(first).getByRole("button", { name: "Move down" }),
      ).toBeEnabled();
      // Its own column isn't offered as a destination.
      expect(
        within(first).queryByRole("button", { name: "Todo" }),
      ).not.toBeInTheDocument();
      await user.keyboard("{Escape}");

      const last = await openMenu(user, "Fix bug");
      expect(
        within(last).getByRole("button", { name: "Move down" }),
      ).toBeDisabled();
      expect(
        within(last).getByRole("button", { name: "Move to bottom" }),
      ).toBeDisabled();
      expect(
        within(last).getByRole("button", { name: "Move up" }),
      ).toBeEnabled();
    });

    it("is reachable and operable with the keyboard, and Escape gives focus back", async () => {
      const user = userEvent.setup();
      renderBoard();
      const button = screen.getByRole("button", { name: "Move Write docs" });

      button.focus();
      await user.keyboard("{Enter}");
      const menu = screen.getByRole("dialog", { name: "Move Write docs" });
      expect(menu).toContainElement(document.activeElement as HTMLElement);
      await user.keyboard("{Escape}");

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(button).toHaveFocus();
    });

    it("puts the card back, says why, and keeps focus on its Move button when the server refuses", async () => {
      trpcMocks.taskMove.mockRejectedValue(trpcError("tasks.notFound"));
      const user = userEvent.setup();
      renderBoard();

      await user.click(
        within(await openMenu(user, "Write docs")).getByRole("button", {
          name: "Review",
        }),
      );

      await waitFor(() =>
        expect(screen.getByRole("alert")).toHaveTextContent(
          `Couldn't move "Write docs" to Review.`,
        ),
      );
      expect(getCards("Todo")).toEqual(["Write docs", "Fix bug"]);
      expect(getCards("Review")).toEqual(["Ship it"]);
      expect(
        screen.getByRole("button", { name: "Move Write docs" }),
      ).toHaveFocus();
    });
  });

  it("counts overlapping moves, so an error doesn't drop the others' optimistic board", async () => {
    let finishFirst: (value: unknown) => void = () => {};
    trpcMocks.taskMove
      .mockReturnValueOnce(new Promise((resolve) => (finishFirst = resolve)))
      .mockRejectedValueOnce(trpcError("tasks.notFound"));
    renderBoard();

    await drag("a", "c", "a");
    await drag("b", "done", "b");
    await waitFor(() => expect(screen.getByRole("alert")).toBeVisible());
    // The first move is still waiting; the board is the server's again once it's answered too.
    await act(async () => finishFirst({}));

    await waitFor(() =>
      expect(getCards("Todo")).toEqual(["Write docs", "Fix bug"]),
    );
  });

  describe("list view", () => {
    function renderList(tasks = TASKS) {
      return render(
        <TaskBoardView clientId="client-1" tasks={tasks} view="list" />,
      );
    }

    function getRows(status: string) {
      return (
        within(screen.getByRole("list", { name: new RegExp(`^${status}`) }))
          .queryAllByRole("button", { name: /^(?!Move task)/ })
          .filter((button) => button.hasAttribute("data-task-open"))
          // The short ID before the title is hidden from the accessible name.
          .map((button) =>
            button.textContent?.slice(
              button.querySelector("[aria-hidden]")?.textContent?.length ?? 0,
            ),
          )
      );
    }

    it("groups rows by status in board order, under one header of column names", () => {
      renderList();

      expect(getRows("Todo")).toEqual(["Write docs", "Fix bug"]);
      expect(getRows("Review")).toEqual(["Ship it"]);
      expect(screen.getAllByText("Due date")).toHaveLength(1);
      expect(
        screen.queryByRole("combobox", { name: /^Status of/ }),
      ).not.toBeInTheDocument();
    });

    it("drags a row into another status group", async () => {
      renderList();

      await drag("a", "c", "a");

      expect(getRows("Todo")).toEqual(["Fix bug"]);
      expect(getRows("Review")).toEqual(["Write docs", "Ship it"]);
      expect(trpcMocks.taskMove).toHaveBeenCalledWith({
        id: "a",
        status: "review",
        position: 0,
      });
    });

    it("opens a task's details from its title", async () => {
      const user = userEvent.setup();
      renderList();

      await user.click(screen.getByRole("button", { name: "Write docs" }));

      expect(
        await screen.findByRole("dialog", { name: "Task details" }),
      ).toBeInTheDocument();
    });
  });
});
