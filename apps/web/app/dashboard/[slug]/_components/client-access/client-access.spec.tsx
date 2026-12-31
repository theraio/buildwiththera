import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetTrpcMocks,
  trpcError,
  trpcMocks,
} from "~/app/dashboard/_mocks/trpc";
import ClientAccess from "./client-access";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("~/hooks/use-toast", () => ({ useToast: () => toast }));
vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("~/app/dashboard/_mocks/trpc")).trpcModuleMock,
);

const CLIENT = { id: "9f1b5c3e-0d7a-4c52-8a55-3f5f0a9a1b11", slug: "acme" };
const ENTRY = {
  id: "0b7a1d3e-5c52-4a55-8f5f-0a9a1b119f1b",
  clientId: CLIENT.id,
  email: "ana@acme.com",
  createdAt: "2026-01-02T00:00:00.000Z",
};

describe("ClientAccess", () => {
  beforeEach(() => {
    resetTrpcMocks();
    toast.success.mockReset();
    toast.error.mockReset();
    trpcMocks.accessList.mockReturnValue({ data: [ENTRY] });
  });

  it("lists the emails and says which pages clients can see", () => {
    render(<ClientAccess client={CLIENT} />);

    const list = screen.getByRole("list", { name: "Emails with access" });
    expect(within(list).getByText("ana@acme.com")).toBeInTheDocument();
    expect(
      screen.getByText(
        /only see the pages you share from Onboarding, Contract and Analysis/,
      ),
    ).toBeInTheDocument();
  });

  it("copies the portal link", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    render(<ClientAccess client={CLIENT} />);

    await user.click(screen.getByRole("button", { name: "Copy portal link" }));

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        `${window.location.origin}/c/acme`,
      ),
    );
    expect(toast.success).toHaveBeenCalledWith("Portal link copied");
    expect(
      screen.getByText(`${window.location.origin}/c/acme`),
    ).toBeInTheDocument();
  });

  it("says so, pointing at the address, when the link can't be copied", async () => {
    const user = userEvent.setup();
    // After `setup()`, which installs its own clipboard.
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
      configurable: true,
    });
    render(<ClientAccess client={CLIENT} />);

    await user.click(screen.getByRole("button", { name: "Copy portal link" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't copy the link. Select the address above and copy it.",
      ),
    );
  });

  it("adds a lowercased email", async () => {
    trpcMocks.accessAdd.mockResolvedValue({ ...ENTRY, email: "bob@acme.com" });
    const user = userEvent.setup();
    render(<ClientAccess client={CLIENT} />);

    await user.type(screen.getByLabelText("Add an email"), " Bob@Acme.com ");
    await user.click(screen.getByRole("button", { name: "Add email" }));

    await waitFor(() =>
      expect(trpcMocks.accessAdd).toHaveBeenCalledWith({
        clientId: CLIENT.id,
        email: "bob@acme.com",
      }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("Add an email")).toHaveValue(""),
    );
    expect(trpcMocks.invalidate).toHaveBeenCalled();
  });

  it("flags an invalid email without calling the API, and moves focus to the field", async () => {
    const user = userEvent.setup();
    render(<ClientAccess client={CLIENT} />);

    await user.type(screen.getByLabelText("Add an email"), "nope");
    await user.click(screen.getByRole("button", { name: "Add email" }));

    const field = screen.getByLabelText("Add an email");
    await waitFor(() => expect(field).toHaveFocus());
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("Enter a valid email address.");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a valid email address.",
    );
    expect(trpcMocks.accessAdd).not.toHaveBeenCalled();
  });

  it("flags an email that already has access", async () => {
    trpcMocks.accessAdd.mockRejectedValue(trpcError("access.emailTaken"));
    const user = userEvent.setup();
    render(<ClientAccess client={CLIENT} />);

    await user.type(screen.getByLabelText("Add an email"), "ana@acme.com");
    await user.click(screen.getByRole("button", { name: "Add email" }));

    expect(
      await screen.findByText("That email already has access."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Add an email")).toHaveFocus();
  });

  it("asks for confirmation before removing, then removes", async () => {
    trpcMocks.accessRemove.mockResolvedValue({ id: ENTRY.id });
    const user = userEvent.setup();
    render(<ClientAccess client={CLIENT} />);

    await user.click(
      screen.getByRole("button", { name: "Remove access for ana@acme.com" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Remove access" });
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Cancel" }),
      ).toHaveFocus(),
    );
    expect(trpcMocks.accessRemove).not.toHaveBeenCalled();
    await user.click(
      within(dialog).getByRole("button", { name: "Remove access" }),
    );

    await waitFor(() =>
      expect(trpcMocks.accessRemove).toHaveBeenCalledWith({ id: ENTRY.id }),
    );
    expect(toast.success).toHaveBeenCalledWith("Access removed");
    // The row's button is gone, so focus goes to the add field instead of getting lost.
    await waitFor(() =>
      expect(screen.getByLabelText("Add an email")).toHaveFocus(),
    );
  });

  it("shows a failed removal in the dialog and puts focus back on Cancel", async () => {
    trpcMocks.accessRemove.mockRejectedValue(trpcError("access.notFound"));
    const user = userEvent.setup();
    render(<ClientAccess client={CLIENT} />);

    await user.click(
      screen.getByRole("button", { name: "Remove access for ana@acme.com" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Remove access" });
    await user.click(
      within(dialog).getByRole("button", { name: "Remove access" }),
    );

    expect(
      await within(dialog).findByText(/That access entry doesn't exist/),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Cancel" }),
      ).toHaveFocus(),
    );
  });

  it("ignores a second click on Remove while the first is pending", async () => {
    trpcMocks.accessRemove.mockReturnValue(new Promise(() => undefined));
    const user = userEvent.setup();
    render(<ClientAccess client={CLIENT} />);

    await user.click(
      screen.getByRole("button", { name: "Remove access for ana@acme.com" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Remove access" });
    const remove = within(dialog).getByRole("button", {
      name: "Remove access",
    });
    await user.click(remove);
    await waitFor(() =>
      expect(remove).toHaveAttribute("aria-disabled", "true"),
    );
    await user.click(remove);

    expect(trpcMocks.accessRemove).toHaveBeenCalledTimes(1);
  });

  it("keeps the email when the removal is cancelled", async () => {
    const user = userEvent.setup();
    render(<ClientAccess client={CLIENT} />);

    await user.click(
      screen.getByRole("button", { name: "Remove access for ana@acme.com" }),
    );
    await user.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(trpcMocks.accessRemove).not.toHaveBeenCalled();
  });
});
