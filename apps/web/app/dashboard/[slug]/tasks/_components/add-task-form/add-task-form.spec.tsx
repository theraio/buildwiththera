import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetTrpcMocks,
  trpcError,
  trpcMocks,
} from "~/app/dashboard/_mocks/trpc";
import AddTaskForm from "./add-task-form";

vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("~/app/dashboard/_mocks/trpc")).trpcModuleMock,
);

function renderForm() {
  return render(<AddTaskForm clientId="client-1" status="review" />);
}

describe("AddTaskForm", () => {
  beforeEach(() => {
    resetTrpcMocks();
    trpcMocks.taskCreate.mockResolvedValue({ id: "t1", title: "Ship it" });
  });

  it("starts as a button that says which column it adds to", () => {
    renderForm();

    expect(
      screen.getByRole("button", { name: "Add task to Review" }),
    ).toBeVisible();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("opens an input with focus, and adds the task to its column", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(
      screen.getByRole("button", { name: "Add task to Review" }),
    );
    const input = screen.getByRole("textbox", { name: "New task in Review" });
    expect(input).toHaveFocus();

    await user.type(input, "  Ship it  {Enter}");

    expect(trpcMocks.taskCreate).toHaveBeenCalledWith({
      clientId: "client-1",
      title: "Ship it",
      status: "review",
    });
    // The board's list and the client list's open counts are refreshed.
    await waitFor(() => expect(trpcMocks.invalidate).toHaveBeenCalledTimes(2));
    // Stays open and empty for the next task, with the result announced.
    await waitFor(() => expect(input).toHaveValue(""));
    expect(input).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent(
      'Added "Ship it" to Review.',
    );
  });

  it("explains a blank title next to the input and doesn't call the server", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(
      screen.getByRole("button", { name: "Add task to Review" }),
    );
    const input = screen.getByRole("textbox");
    await user.type(input, "   {Enter}");

    expect(trpcMocks.taskCreate).not.toHaveBeenCalled();
    const error = await screen.findByRole("alert");
    expect(error).toHaveTextContent("Enter a title of up to 200 characters.");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(error.textContent!);
    expect(input).toHaveFocus();
  });

  it("shows the server's reason when the task can't be created", async () => {
    trpcMocks.taskCreate.mockRejectedValue(trpcError("clients.notFound"));
    const user = userEvent.setup();
    renderForm();

    await user.click(
      screen.getByRole("button", { name: "Add task to Review" }),
    );
    await user.type(screen.getByRole("textbox"), "Ship it{Enter}");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That client doesn't exist.",
    );
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("closes with Escape or Cancel and gives focus back to the button", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(
      screen.getByRole("button", { name: "Add task to Review" }),
    );
    await user.type(screen.getByRole("textbox"), "draft{Escape}");

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Add task to Review" }),
      ).toHaveFocus(),
    );

    await user.click(
      screen.getByRole("button", { name: "Add task to Review" }),
    );
    // A closed form forgets what was typed.
    expect(screen.getByRole("textbox")).toHaveValue("");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
