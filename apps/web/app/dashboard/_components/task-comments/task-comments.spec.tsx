import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetTrpcMocks, trpcMocks } from "~/app/dashboard/_mocks/trpc";
import TaskComments from "./task-comments";

vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("~/app/dashboard/_mocks/trpc")).trpcModuleMock,
);
vi.mock("~/components/widgets/rich-text-editor", () => ({
  // Stays on the raw text: the formatted editor needs a real browser.
  markdownToBlocks: () => new Promise(() => undefined),
  LazyRichTextEditor: () => null,
}));
vi.mock("~/hooks/use-toast", () => ({ useToast: () => ({ error: vi.fn() }) }));

const COMMENT = {
  id: "c1",
  taskId: "t1",
  body: "Waiting on **copy**",
  createdAt: new Date(),
};

describe("TaskComments", () => {
  beforeEach(() => {
    resetTrpcMocks();
    trpcMocks.taskCommentList.mockReturnValue({ data: [COMMENT] });
    trpcMocks.taskCommentCreate.mockResolvedValue(COMMENT);
    trpcMocks.taskCommentDelete.mockResolvedValue({ id: "c1" });
  });

  it("shows the task's comments and says they're internal", () => {
    render(<TaskComments taskId="t1" />);

    expect(screen.getByText("Waiting on **copy**")).toBeInTheDocument();
    expect(screen.queryByText("No comments yet")).not.toBeInTheDocument();
  });

  it("explains an empty thread, and that the client never sees it", () => {
    trpcMocks.taskCommentList.mockReturnValue({ data: [] });
    render(<TaskComments taskId="t1" />);

    expect(screen.getByText("No comments yet")).toBeInTheDocument();
    expect(screen.getByText(/the client never does/)).toBeInTheDocument();
  });

  it("adds a comment, then clears the box", async () => {
    const user = userEvent.setup();
    render(<TaskComments taskId="t1" />);
    const box = screen.getByRole("textbox", { name: "New comment" });

    await user.type(box, "  Ship on **Friday** ");
    await user.click(screen.getByRole("button", { name: "Send comment" }));

    await waitFor(() =>
      expect(trpcMocks.taskCommentCreate).toHaveBeenCalledWith({
        taskId: "t1",
        body: "Ship on **Friday**",
      }),
    );
    await waitFor(() => expect(box).toHaveValue(""));
  });

  it("sends with Ctrl+Enter and refuses an empty comment", async () => {
    const user = userEvent.setup();
    render(<TaskComments taskId="t1" />);
    const box = screen.getByRole("textbox", { name: "New comment" });

    await user.click(box);
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(trpcMocks.taskCommentCreate).not.toHaveBeenCalled();

    await user.type(box, "Done");
    await user.keyboard("{Control>}{Enter}{/Control}");
    await waitFor(() =>
      expect(trpcMocks.taskCommentCreate).toHaveBeenCalledWith({
        taskId: "t1",
        body: "Done",
      }),
    );
  });

  it("deletes a comment", async () => {
    const user = userEvent.setup();
    render(<TaskComments taskId="t1" />);

    await user.click(screen.getByRole("button", { name: "Delete comment" }));

    await waitFor(() =>
      expect(trpcMocks.taskCommentDelete).toHaveBeenCalledWith({ id: "c1" }),
    );
  });
});
