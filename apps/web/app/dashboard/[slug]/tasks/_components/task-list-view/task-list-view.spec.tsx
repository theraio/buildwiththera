import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_TASK_POSITION } from "@thera/contracts/tasks";
import { makeTask } from "~/app/dashboard/_mocks/tasks";
import { resetTrpcMocks, trpcMocks } from "~/app/dashboard/_mocks/trpc";
import TaskListView from "./task-list-view";

vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("~/app/dashboard/_mocks/trpc")).trpcModuleMock,
);
vi.mock("~/components/widgets/rich-text-editor", () => ({
  LazyRichTextEditor: () => (
    <div role="textbox" aria-label="Task description" />
  ),
}));
vi.mock("~/hooks/use-toast", () => ({ useToast: () => ({ error: vi.fn() }) }));

const TASKS = [
  makeTask({ id: "a", title: "Write docs", status: "todo" }),
  makeTask({ id: "b", title: "Fix bug", status: "todo", commentCount: 2 }),
  makeTask({ id: "c", title: "Ship it", status: "review", priority: "high" }),
];

function renderList() {
  return render(<TaskListView clientId="client-1" tasks={TASKS} />);
}

function group(name: string) {
  return screen.getByRole("region", { name: new RegExp(`^${name}`) });
}

describe("TaskListView", () => {
  beforeEach(() => {
    resetTrpcMocks();
    trpcMocks.taskUpdate.mockResolvedValue(TASKS[0]);
    trpcMocks.taskMove.mockResolvedValue(TASKS[0]);
  });

  it("groups the tasks by status, in board order", () => {
    renderList();

    const titles = within(group("Todo")).getAllByRole("button", {
      name: /Write docs|Fix bug/,
    });
    expect(titles[0]).toHaveAccessibleName("Write docs");
    expect(titles[1]).toHaveAccessibleName("Fix bug");
    expect(
      within(group("Review")).getByRole("button", { name: "Ship it" }),
    ).toBeInTheDocument();
    expect(within(group("Todo")).getByText("comments")).toBeInTheDocument();
  });

  it("changes a task's priority from its row", async () => {
    const user = userEvent.setup();
    renderList();

    await user.click(
      screen.getByRole("combobox", { name: "Priority of Write docs" }),
    );
    await user.click(screen.getByRole("option", { name: "High" }));

    await waitFor(() =>
      expect(trpcMocks.taskUpdate).toHaveBeenCalledWith({
        id: "a",
        priority: "high",
      }),
    );
  });

  it("moves a task to the bottom of another status from its row", async () => {
    const user = userEvent.setup();
    renderList();

    await user.click(
      screen.getByRole("combobox", { name: "Status of Ship it" }),
    );
    await user.click(screen.getByRole("option", { name: "Done" }));

    await waitFor(() =>
      expect(trpcMocks.taskMove).toHaveBeenCalledWith({
        id: "c",
        status: "done",
        position: MAX_TASK_POSITION,
      }),
    );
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
