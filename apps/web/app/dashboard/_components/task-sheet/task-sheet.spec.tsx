import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeTask } from "~/app/dashboard/_mocks/tasks";
import {
  resetTrpcMocks,
  trpcError,
  trpcMocks,
} from "~/app/dashboard/_mocks/trpc";
import TaskSheet from "./task-sheet";

vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("~/app/dashboard/_mocks/trpc")).trpcModuleMock,
);
// BlockNote itself is covered by the widget's spec: here a stand-in that "types" on click.
vi.mock("~/components/widgets/rich-text-editor", async () => {
  const { ConditionalContainer } = await import("~/components/ui");
  return {
    LazyRichTextEditor: ({
      initialContent,
      onContentChange,
      "aria-label": label,
    }: {
      initialContent: unknown[];
      onContentChange: (content: unknown[]) => void;
      "aria-label": string;
    }) => (
      <div role="textbox" aria-label={label}>
        {initialContent.length} blocks
        <ConditionalContainer conditional={label === "Task description"}>
          <button onClick={() => onContentChange([{ id: "new" }])}>type</button>
        </ConditionalContainer>
      </div>
    ),
  };
});

const TASK = makeTask({
  id: "task-1",
  title: "Write docs",
  status: "review",
  priority: "high",
  dueDate: "2026-06-10",
  labels: ["docs", "web"],
});

/** What the form sends for an edit: all of its fields, the edited one changed. */
function saved(changes: Record<string, unknown> = {}) {
  return {
    id: "task-1",
    title: "Write docs",
    priority: "high",
    dueDate: "2026-06-10",
    labels: ["docs", "web"],
    ...changes,
  };
}

/** Moves past the 1 s autosave delay. */
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function renderSheet(task = TASK, onOpenChange = vi.fn()) {
  trpcMocks.taskGet.mockReturnValue({
    data: { ...task, description: [{ id: "b1" }] },
  });
  trpcMocks.taskUpdate.mockResolvedValue({});
  trpcMocks.taskDelete.mockResolvedValue({ id: task.id });
  return {
    onOpenChange,
    ...render(
      <main>
        <h1 tabIndex={-1}>Tasks</h1>
        <TaskSheet task={task} onOpenChange={onOpenChange} />
      </main>,
    ),
  };
}

describe("TaskSheet", () => {
  beforeEach(() => resetTrpcMocks());
  afterEach(() => vi.useRealTimers());

  it("is a labelled dialog showing the task's fields", () => {
    renderSheet();

    const sheet = screen.getByRole("dialog", { name: "Task details" });
    expect(sheet).toHaveAccessibleDescription("Acme Corp · Review");
    expect(within(sheet).getByRole("textbox", { name: "Title" })).toHaveValue(
      "Write docs",
    );
    expect(
      within(sheet).getByRole("textbox", { name: "Task description" }),
    ).toHaveTextContent("1 blocks");
    expect(within(sheet).getByRole("radiogroup", { name: "Priority" })).toBe(
      within(sheet)
        .getByRole("radio", { name: "High" })
        .closest("[role=radiogroup]"),
    );
    expect(within(sheet).getByRole("radio", { name: "High" })).toBeChecked();
    const due = within(sheet).getByRole("combobox", { name: "Due date" });
    expect(due).toHaveTextContent("June 10th, 2026");
    expect(due).toHaveAccessibleDescription("June 10th, 2026");
    expect(
      within(
        within(sheet).getByRole("list", { name: "Current labels" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(2);
  });

  it("fetches the description fresh when it opens, with a placeholder meanwhile", () => {
    trpcMocks.taskGet.mockReturnValue({ data: undefined });
    render(<TaskSheet task={TASK} onOpenChange={vi.fn()} />);

    expect(trpcMocks.taskGet).toHaveBeenCalledWith(
      { id: "task-1" },
      expect.objectContaining({ gcTime: 0, staleTime: 0 }),
    );
    expect(screen.getByText("Loading description")).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "Task description" }),
    ).not.toBeInTheDocument();
    // The rest of the task is there already.
    expect(screen.getByRole("textbox", { name: "Title" })).toHaveValue(
      "Write docs",
    );
  });

  it("says so when the description can't be loaded", () => {
    trpcMocks.taskGet.mockReturnValue({
      data: undefined,
      error: trpcError("tasks.notFound"),
    });
    render(<TaskSheet task={TASK} onOpenChange={vi.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "That task doesn't exist. It may have been deleted.",
    );
  });

  it("is closed without a task", () => {
    render(<TaskSheet task={undefined} onOpenChange={vi.fn()} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("autosaves the title a second after the last edit, trimmed", async () => {
    vi.useFakeTimers();
    renderSheet();

    fireEvent.change(screen.getByRole("textbox", { name: "Title" }), {
      target: { value: "  Write the docs " },
    });
    await wait(999);
    expect(trpcMocks.taskUpdate).not.toHaveBeenCalled();
    await wait(1);

    expect(trpcMocks.taskUpdate).toHaveBeenCalledTimes(1);
    expect(trpcMocks.taskUpdate).toHaveBeenCalledWith(
      saved({ title: "Write the docs" }),
    );
    expect(trpcMocks.invalidate).toHaveBeenCalled();
    expect(screen.getByText("Saved")).toBeVisible();
  });

  it("doesn't save a blank title, explains why next to the field, and restores it on blur", async () => {
    vi.useFakeTimers();
    renderSheet();
    const title = screen.getByRole("textbox", { name: "Title" });

    fireEvent.change(title, { target: { value: "   " } });
    await wait(2000);

    expect(trpcMocks.taskUpdate).not.toHaveBeenCalled();
    expect(title).toHaveAttribute("aria-invalid", "true");
    const error = screen.getByRole("alert");
    expect(error).toHaveTextContent("Enter a title of up to 200 characters.");
    expect(title).toHaveAccessibleDescription(error.textContent!);

    fireEvent.blur(title);
    expect(title).toHaveValue("Write docs");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("saves the description, priority and due date, and clears the due date", async () => {
    vi.useFakeTimers();
    renderSheet();

    fireEvent.click(screen.getByRole("button", { name: "type" }));
    fireEvent.click(screen.getByRole("radio", { name: "Low" }));
    // The form validates the edit before it schedules it.
    await wait(100);
    await wait(1000);
    expect(trpcMocks.taskUpdate).toHaveBeenLastCalledWith(
      saved({ description: [{ id: "new" }], priority: "low" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Clear date" }));
    await wait(1000);
    expect(trpcMocks.taskUpdate).toHaveBeenLastCalledWith(
      saved({ priority: "low", dueDate: null }),
    );
  });

  it("saves a picked due date as a plain ISO day", async () => {
    const user = userEvent.setup();
    renderSheet({ ...TASK, dueDate: null });

    await user.click(screen.getByRole("combobox", { name: "Due date" }));
    await user.click(screen.getByRole("button", { name: /15th/ }));

    await waitFor(
      () =>
        expect(trpcMocks.taskUpdate).toHaveBeenCalledWith(
          saved({
            dueDate: expect.stringMatching(/^\d{4}-\d{2}-15$/),
          }),
        ),
      { timeout: 2500 },
    );
  });

  it("adds labels with Enter or a comma and removes them, announcing each", async () => {
    const user = userEvent.setup();
    renderSheet();
    const input = screen.getByRole("textbox", { name: "Labels" });

    await user.type(input, "api{Enter}");
    await user.type(input, "ui, ");
    expect(screen.getByText("Added ui")).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("button", { name: /^Remove label/ })
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual([
      "Remove label docs",
      "Remove label web",
      "Remove label api",
      "Remove label ui",
    ]);

    await user.click(screen.getByRole("button", { name: "Remove label web" }));

    expect(screen.getByText("Removed web")).toBeInTheDocument();
    expect(input).toHaveFocus();
    await waitFor(
      () =>
        expect(trpcMocks.taskUpdate).toHaveBeenLastCalledWith(
          saved({ labels: ["docs", "api", "ui"] }),
        ),
      { timeout: 2500 },
    );
  });

  it("refuses an 11th label, saying so, and keeps the task saved", async () => {
    const user = userEvent.setup();
    const labels = Array.from({ length: 10 }, (_, i) => `l${i}`);
    renderSheet({ ...TASK, labels });
    const input = screen.getByRole("textbox", { name: "Labels" });

    await user.type(input, "extra{Enter}");

    expect(within(screen.getByRole("dialog")).getAllByRole("status")).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ textContent: "Up to 10 labels" }),
      ]),
    );
    expect(
      screen.queryByRole("button", { name: "Remove label extra" }),
    ).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByText("Changes not saved")).not.toBeInTheDocument();
  });

  it("offers a retry when a save fails", async () => {
    vi.useFakeTimers();
    renderSheet();
    trpcMocks.taskUpdate.mockRejectedValueOnce(trpcError("common.internal"));

    fireEvent.click(screen.getByRole("radio", { name: "Low" }));
    await wait(1000);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Error — your last changes aren't saved.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await wait(0);
    expect(trpcMocks.taskUpdate).toHaveBeenCalledTimes(2);
  });

  it("asks before deleting, focusing the safe choice, and lands on the page heading afterwards", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderSheet();

    await user.click(screen.getByRole("button", { name: "Delete task" }));

    const dialog = screen.getByRole("dialog", { name: "Delete task" });
    expect(dialog).toHaveAccessibleDescription(
      /permanently deletes "Write docs"/,
    );
    expect(
      within(dialog).getByRole("button", { name: "Cancel" }),
    ).toHaveFocus();
    expect(trpcMocks.taskDelete).not.toHaveBeenCalled();

    await user.click(
      within(dialog).getByRole("button", { name: "Delete task" }),
    );

    await waitFor(() =>
      expect(trpcMocks.taskDelete).toHaveBeenCalledWith({ id: "task-1" }),
    );
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    // The client list shows open task counts.
    expect(trpcMocks.invalidate).toHaveBeenCalledTimes(2);
  });

  it("puts focus on the page heading when the sheet closes after a delete", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [task, setTask] = useState<typeof TASK | undefined>(TASK);
      return (
        <main>
          <h1 tabIndex={-1}>Tasks</h1>
          <TaskSheet
            task={task}
            onOpenChange={(open) => !open && setTask(undefined)}
          />
        </main>
      );
    }
    trpcMocks.taskDelete.mockResolvedValue({ id: "task-1" });
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Delete task" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Delete task" })).getByRole(
        "button",
        { name: "Delete task" },
      ),
    );

    await waitFor(
      () =>
        expect(screen.getByRole("heading", { name: "Tasks" })).toHaveFocus(),
      { timeout: 2000 },
    );
  });

  it("keeps the dialog open and says why when the delete fails", async () => {
    const user = userEvent.setup();
    renderSheet();
    trpcMocks.taskDelete.mockRejectedValue(trpcError("tasks.notFound"));

    await user.click(screen.getByRole("button", { name: "Delete task" }));
    const dialog = screen.getByRole("dialog", { name: "Delete task" });
    await user.click(
      within(dialog).getByRole("button", { name: "Delete task" }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "That task doesn't exist. It may have been deleted.",
    );
  });

  describe("focus when it closes", () => {
    function Harness({ remountOpener }: { remountOpener: boolean }) {
      const [task, setTask] = useState<typeof TASK | undefined>(TASK);
      return (
        <main>
          <h1 tabIndex={-1}>Tasks</h1>
          {/* A different element each render stands for a row that moved to another group. */}
          <button
            key={remountOpener ? "moved" : "same"}
            data-task-open="task-1"
          >
            Write docs
          </button>
          <TaskSheet
            task={task}
            onOpenChange={(open) => !open && setTask(undefined)}
          />
        </main>
      );
    }

    it("returns to the task's button, found again if it was replaced", async () => {
      const user = userEvent.setup();
      trpcMocks.taskGet.mockReturnValue({ data: { ...TASK, description: [] } });
      const { rerender } = render(<Harness remountOpener={false} />);

      rerender(<Harness remountOpener />);
      await user.click(screen.getByRole("button", { name: "Close" }));

      await waitFor(
        () =>
          expect(
            screen.getByRole("button", { name: "Write docs" }),
          ).toHaveFocus(),
        { timeout: 2000 },
      );
    });

    it("falls back to the page heading when the task's button is gone", async () => {
      const user = userEvent.setup();
      trpcMocks.taskGet.mockReturnValue({ data: { ...TASK, description: [] } });
      function Closing() {
        const [task, setTask] = useState<typeof TASK | undefined>(TASK);
        return (
          <TaskSheet
            task={task}
            onOpenChange={(open) => !open && setTask(undefined)}
          />
        );
      }
      render(
        <main>
          <h1 tabIndex={-1}>Tasks</h1>
          <Closing />
        </main>,
      );

      await user.click(screen.getByRole("button", { name: "Close" }));

      await waitFor(
        () =>
          expect(screen.getByRole("heading", { name: "Tasks" })).toHaveFocus(),
        { timeout: 2000 },
      );
    });
  });
});
