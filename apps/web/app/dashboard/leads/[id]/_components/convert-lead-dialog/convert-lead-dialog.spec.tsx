import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetTrpcMocks, trpcError, trpcMocks } from "../../../../_mocks/trpc";
import ConvertLeadDialog from "./convert-lead-dialog";

const router = vi.hoisted(() => ({ push: vi.fn() }));
const LEAD = { id: "0b0a6f0e-4f4e-4c55-9d6c-3f1d2a9a7c11", name: "Acme Shop" };
const PAGE_ID = "5d1f7f0a-8f3e-4a55-b1a6-6f2a3a7d9c22";

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("../../../../_mocks/trpc")).trpcModuleMock,
);

async function openDialog() {
  const user = userEvent.setup();
  render(<ConvertLeadDialog lead={LEAD} />);
  await user.click(
    screen.getByRole("button", { name: "Create client workspace" }),
  );
  return user;
}

describe("ConvertLeadDialog", () => {
  beforeEach(() => {
    resetTrpcMocks();
    router.push.mockReset();
  });

  it("asks for the client name, prefilled with the lead's, and a contact email", async () => {
    await openDialog();

    expect(
      screen.getByRole("dialog", { name: "Create client workspace" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Client name")).toHaveValue("Acme Shop");
    expect(screen.getByLabelText("Contact email")).toHaveValue("");
  });

  it("validates the email with the contract before calling the API", async () => {
    const user = await openDialog();

    await user.type(screen.getByLabelText("Contact email"), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Create workspace" }));

    expect(screen.getByLabelText("Contact email")).toHaveAccessibleDescription(
      "Enter a valid email address.",
    );
    expect(trpcMocks.leadConvert).not.toHaveBeenCalled();
  });

  it("shows a pending state while converting, then opens the Analysis page", async () => {
    let finish: (value: { slug: string; pageId: string }) => void = () => {};
    trpcMocks.leadConvert.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const user = await openDialog();

    await user.type(screen.getByLabelText("Contact email"), "Hello@Acme.com");
    await user.click(screen.getByRole("button", { name: "Create workspace" }));

    expect(
      await screen.findByRole("button", { name: "Creating workspace…" }),
    ).toBeDisabled();
    expect(router.push).not.toHaveBeenCalled();

    finish({ slug: "acme-shop", pageId: PAGE_ID });

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(
        `/dashboard/acme-shop/p/${PAGE_ID}`,
      ),
    );
    expect(trpcMocks.leadConvert).toHaveBeenCalledWith({
      id: LEAD.id,
      name: "Acme Shop",
      contactEmail: "hello@acme.com",
    });
    expect(trpcMocks.invalidate).toHaveBeenCalledTimes(3);
  });

  it.each([
    ["leads.alreadyConverted", "That lead already has a client workspace."],
    ["clients.slugTaken", "That URL is already used by another client."],
  ])(
    "shows %s as a form error and keeps the dialog open",
    async (key, text) => {
      trpcMocks.leadConvert.mockRejectedValue(trpcError(key));
      const user = await openDialog();

      await user.type(screen.getByLabelText("Contact email"), "hello@acme.com");
      await user.click(
        screen.getByRole("button", { name: "Create workspace" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(text);
      expect(router.push).not.toHaveBeenCalled();
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    },
  );
});
