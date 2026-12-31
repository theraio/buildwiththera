import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeTask } from "~/app/dashboard/_mocks/tasks";
import {
  resetTrpcMocks,
  trpcError,
  trpcMocks,
} from "~/app/dashboard/_mocks/trpc";
import MyTasks from "./my-tasks";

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
  makeTask({
    id: "late",
    title: "Pay invoice",
    dueDate: "2026-06-08",
    priority: "high",
  }),
  makeTask({
    id: "now",
    title: "Send proposal",
    dueDate: "2026-06-10",
    client: { name: "Globex", slug: "globex" },
  }),
  makeTask({
    id: "soon",
    title: "Review mockups",
    dueDate: "2026-06-12",
    priority: "low",
  }),
  makeTask({ id: "far", title: "Plan Q3", dueDate: "2026-07-01" }),
  makeTask({ id: "open", title: "Tidy backlog", dueDate: null }),
];

describe("MyTasks", () => {
  beforeEach(() => {
    resetTrpcMocks();
    // Wednesday, June 10, 2026.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 5, 10, 12) });
  });
  afterEach(() => vi.useRealTimers());

  it("groups open tasks into Overdue, Today, This week, Later and No date, each with a count", () => {
    trpcMocks.taskList.mockReturnValue({ data: TASKS });
    render(<MyTasks />);

    const sections = screen.getAllByRole("region");
    expect(
      sections.map((section) => section.querySelector("h2")?.textContent),
    ).toEqual([
      "Overdue1 task",
      "Today1 task",
      "This week1 task",
      "Later1 task",
      "No date1 task",
    ]);
    expect(within(sections[0]).getByText("Pay invoice")).toBeVisible();
    expect(within(sections[1]).getByText("Send proposal")).toBeVisible();
    expect(within(sections[4]).getByText("Tidy backlog")).toBeVisible();
    expect(trpcMocks.taskList).toHaveBeenCalledWith({});
  });

  it("leaves out groups with no tasks", () => {
    trpcMocks.taskList.mockReturnValue({ data: [TASKS[1]] });
    render(<MyTasks />);

    expect(screen.getAllByRole("region")).toHaveLength(1);
    expect(screen.getByRole("region", { name: /Today/ })).toBeVisible();
  });

  it("shows each task's client as a link to its board, its priority as text and its due date", () => {
    trpcMocks.taskList.mockReturnValue({ data: TASKS });
    render(<MyTasks />);

    expect(screen.getByRole("link", { name: "Globex" })).toHaveAttribute(
      "href",
      "/dashboard/globex/tasks",
    );
    expect(
      screen.getAllByRole("link", { name: "Acme Corp" })[0],
    ).toHaveAttribute("href", "/dashboard/acme/tasks");
    const row = screen.getByText("Pay invoice").closest("li")!;
    expect(within(row).getByText("High priority")).toBeVisible();
    expect(within(row).getByText("Jun 8, 2026")).toBeVisible();
    expect(
      within(screen.getByText("Tidy backlog").closest("li")!).getByText(
        "No date",
      ),
    ).toBeVisible();
  });

  it("opens the same task sheet from a row", async () => {
    trpcMocks.taskList.mockReturnValue({ data: TASKS });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<MyTasks />);

    await user.click(screen.getByRole("button", { name: "Review mockups" }));

    const sheet = screen.getByRole("dialog", { name: "Task details" });
    expect(within(sheet).getByRole("textbox", { name: "Title" })).toHaveValue(
      "Review mockups",
    );
    expect(sheet).toHaveAccessibleDescription("Acme Corp · Todo");
  });

  it("says when there's nothing left", () => {
    trpcMocks.taskList.mockReturnValue({ data: [] });
    render(<MyTasks />);

    expect(screen.getByText("Nothing left to do")).toBeVisible();
  });

  it("shows a status while loading and a readable error when it fails", () => {
    const { unmount } = render(<MyTasks />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading tasks");
    unmount();

    trpcMocks.taskList.mockReturnValue({
      data: undefined,
      isPending: false,
      error: trpcError("common.internal"),
    });
    render(<MyTasks />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Something went wrong. Try again.",
    );
  });
});
