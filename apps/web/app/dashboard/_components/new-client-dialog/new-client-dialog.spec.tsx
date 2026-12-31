import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetTrpcMocks, trpcError, trpcMocks } from "../../_mocks/trpc";
import NewClientDialog from "./new-client-dialog";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("../../_mocks/trpc")).trpcModuleMock,
);

async function openDialog() {
  const user = userEvent.setup();
  render(<NewClientDialog />);
  await user.click(screen.getByRole("button", { name: "New client" }));
  return user;
}

describe("NewClientDialog", () => {
  beforeEach(() => {
    resetTrpcMocks();
    router.push.mockReset();
  });

  it("opens a labelled dialog with the two fields", async () => {
    await openDialog();

    expect(
      screen.getByRole("dialog", { name: "New client" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Contact email")).toBeInTheDocument();
  });

  it("validates with the contract before calling the API", async () => {
    const user = await openDialog();

    await user.type(screen.getByLabelText("Contact email"), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Create client" }));

    const name = screen.getByLabelText("Name");
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription(
      "Enter a name of up to 100 characters.",
    );
    expect(screen.getByLabelText("Contact email")).toHaveAccessibleDescription(
      "Enter a valid email address.",
    );
    expect(trpcMocks.clientCreate).not.toHaveBeenCalled();
    expect(name).toHaveFocus();
  });

  it("opens on the name field", async () => {
    await openDialog();

    expect(screen.getByLabelText("Name")).toHaveFocus();
  });

  it("creates the client and opens its workspace", async () => {
    trpcMocks.clientCreate.mockResolvedValue({ id: "1", slug: "acme-corp" });
    const user = await openDialog();

    await user.type(screen.getByLabelText("Name"), "  Acme Corp ");
    await user.type(screen.getByLabelText("Contact email"), "Hello@Acme.com");
    await user.click(screen.getByRole("button", { name: "Create client" }));

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/dashboard/acme-corp"),
    );
    expect(trpcMocks.clientCreate).toHaveBeenCalledWith({
      name: "Acme Corp",
      contactEmail: "hello@acme.com",
    });
    expect(trpcMocks.invalidate).toHaveBeenCalled();
  });

  it("shows an API failure and keeps the dialog open", async () => {
    trpcMocks.clientCreate.mockRejectedValue(
      trpcError("common.tooManyRequests"),
    );
    const user = await openDialog();

    await user.type(screen.getByLabelText("Name"), "Acme");
    await user.type(screen.getByLabelText("Contact email"), "hello@acme.com");
    await user.click(screen.getByRole("button", { name: "Create client" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many requests. Wait a moment and try again.",
    );
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
