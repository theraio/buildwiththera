import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetTrpcMocks, trpcError, trpcMocks } from "../../../_mocks/trpc";
import ClientSettings from "./client-settings";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("~/hooks/use-toast", () => ({
  useToast: () => ({ success: vi.fn() }),
}));
vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("../../../_mocks/trpc")).trpcModuleMock,
);

const CLIENT = {
  id: "9f1b5c3e-0d7a-4c52-8a55-3f5f0a9a1b11",
  name: "Acme Corp",
  slug: "acme",
  contactEmail: "hello@acme.com",
  status: "active" as const,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("ClientSettings", () => {
  beforeEach(() => {
    resetTrpcMocks();
    router.push.mockReset();
    router.replace.mockReset();
    trpcMocks.clientGet.mockReturnValue({ data: CLIENT });
  });

  it("saves the edited details", async () => {
    trpcMocks.clientUpdate.mockResolvedValue({ ...CLIENT, name: "Acme Inc" });
    const user = userEvent.setup();
    render(<ClientSettings slug="acme" />);

    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Acme Inc");
    await user.click(screen.getByRole("radio", { name: "Paused" }));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(trpcMocks.clientUpdate).toHaveBeenCalledWith({
        id: CLIENT.id,
        name: "Acme Inc",
        contactEmail: "hello@acme.com",
        status: "paused",
        slug: "acme",
      }),
    );
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("moves to the new URL when the slug changes", async () => {
    trpcMocks.clientUpdate.mockResolvedValue({ ...CLIENT, slug: "acme-inc" });
    const user = userEvent.setup();
    render(<ClientSettings slug="acme" />);

    await user.clear(screen.getByLabelText("URL slug"));
    await user.type(screen.getByLabelText("URL slug"), "acme-inc");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(
        "/dashboard/acme-inc/settings",
      ),
    );
  });

  it("flags a slug another client already uses", async () => {
    trpcMocks.clientUpdate.mockRejectedValue(trpcError("clients.slugTaken"));
    const user = userEvent.setup();
    render(<ClientSettings slug="acme" />);
    const slug = screen.getByLabelText("URL slug");
    const atFocus = { invalid: "", description: "" };
    slug.addEventListener("focus", () => {
      atFocus.invalid = slug.getAttribute("aria-invalid") ?? "";
      atFocus.description = (slug.getAttribute("aria-describedby") ?? "")
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent ?? "")
        .join(" ");
    });

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(slug).toHaveAttribute("aria-invalid", "true"));
    expect(slug).toHaveAccessibleDescription(
      "That URL is already used by another client.",
    );
    await waitFor(() => expect(slug).toHaveFocus());
    expect(atFocus.invalid).toBe("true");
    expect(atFocus.description).toBe(
      "That URL is already used by another client.",
    );
  });

  it("rejects an invalid slug before calling the API", async () => {
    const user = userEvent.setup();
    render(<ClientSettings slug="acme" />);

    await user.clear(screen.getByLabelText("URL slug"));
    await user.type(screen.getByLabelText("URL slug"), "Not A Slug");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(screen.getByLabelText("URL slug")).toHaveAccessibleDescription(
      "Use lowercase letters and numbers, joined by single hyphens.",
    );
    expect(screen.getByLabelText("URL slug")).toHaveFocus();
    expect(trpcMocks.clientUpdate).not.toHaveBeenCalled();
  });

  it("focuses the first invalid field and explains a reserved slug", async () => {
    const user = userEvent.setup();
    render(<ClientSettings slug="acme" />);

    await user.clear(screen.getByLabelText("Name"));
    await user.clear(screen.getByLabelText("URL slug"));
    await user.type(screen.getByLabelText("URL slug"), "tasks");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(screen.getByLabelText("Name")).toHaveFocus();
    expect(screen.getByLabelText("URL slug")).toHaveAccessibleDescription(
      "That URL is reserved. Pick another one.",
    );
  });

  it("names the status group by its legend", () => {
    render(<ClientSettings slug="acme" />);

    expect(
      screen.getByRole("radiogroup", { name: "Status" }),
    ).toBeInTheDocument();
  });

  it("only deletes once the client's name is typed, then returns to the list", async () => {
    trpcMocks.clientDelete.mockResolvedValue({ id: CLIENT.id });
    const user = userEvent.setup();
    render(<ClientSettings slug="acme" />);

    await user.click(screen.getByRole("button", { name: "Delete client" }));
    const dialog = screen.getByRole("dialog", { name: "Delete client" });
    const confirm = within(dialog).getByRole("button", {
      name: "Delete client",
    });
    expect(confirm).toBeDisabled();

    await user.type(within(dialog).getByLabelText(/Type/), "Acme");
    expect(confirm).toBeDisabled();

    await user.type(within(dialog).getByLabelText(/Type/), " Corp");
    expect(confirm).toBeEnabled();

    await user.click(confirm);

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/dashboard"));
    expect(trpcMocks.clientDelete).toHaveBeenCalledWith({ id: CLIENT.id });
  });

  it("keeps the dialog open and explains a failed delete", async () => {
    trpcMocks.clientDelete.mockRejectedValue(trpcError("clients.notFound"));
    const user = userEvent.setup();
    render(<ClientSettings slug="acme" />);

    await user.click(screen.getByRole("button", { name: "Delete client" }));
    const dialog = screen.getByRole("dialog", { name: "Delete client" });
    await user.type(within(dialog).getByLabelText(/Type/), "Acme Corp");
    await user.click(
      within(dialog).getByRole("button", { name: "Delete client" }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "That client doesn't exist.",
    );
    expect(router.push).not.toHaveBeenCalled();
  });
});
