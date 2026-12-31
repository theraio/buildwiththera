import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PortalPageView from "./portal-page-view";

const portalFileUrl = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("~/widgets/auth/client", () => ({
  authClient: { signOut: vi.fn().mockResolvedValue({ error: null }) },
}));
vi.mock("~/widgets/trpc/client", () => ({
  createTrpcClient: () => ({
    portal: { fileUrl: { query: portalFileUrl } },
  }),
}));

const FILE_ID = "22222222-2222-4222-8222-222222222222";
const text = (value: string) => ({ type: "text", text: value, styles: {} });
const PAGE = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Welcome",
  kind: "onboarding" as const,
  updatedAt: "2026-01-02T00:00:00.000Z",
  content: [
    { type: "heading", props: { level: 1 }, content: [text("Goals")] },
    { type: "bulletListItem", content: [text("Launch")], children: [] },
    { type: "bulletListItem", content: [text("Grow")], children: [] },
    {
      type: "image",
      props: { url: `thera-file:${FILE_ID}`, name: "logo.png", caption: "" },
    },
  ],
};

describe("PortalPageView", () => {
  beforeEach(() => {
    replace.mockReset();
    portalFileUrl.mockReset().mockResolvedValue({ url: "https://s3.test/x" });
  });

  it("shows the title as the page's h1 and the content with real headings and lists", () => {
    render(<PortalPageView slug="acme" page={PAGE} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Welcome" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Goals" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("list")).getAllByRole("listitem"),
    ).toHaveLength(2);
    // Plain markup, not an editor: nothing to type into.
    expect(document.querySelector("[contenteditable]")).toBeNull();
  });

  it("has a way back and a way out", () => {
    render(<PortalPageView slug="acme" page={PAGE} />);

    expect(
      screen.getByRole("link", { name: "Back to shared pages" }),
    ).toHaveAttribute("href", "/c/acme");
    expect(
      screen.getByRole("button", { name: "Sign out" }),
    ).toBeInTheDocument();
  });

  it("loads files through the portal's scoped procedure, with this page's id", async () => {
    render(<PortalPageView slug="acme" page={PAGE} />);

    expect(await screen.findByRole("img")).toHaveAttribute(
      "src",
      "https://s3.test/x",
    );
    expect(portalFileUrl).toHaveBeenCalledWith({
      slug: "acme",
      pageId: PAGE.id,
      fileId: FILE_ID,
    });
  });

  it("returns to the portal asking for focus on the sign-in heading after signing out", async () => {
    const user = userEvent.setup();
    render(<PortalPageView slug="acme" page={PAGE} />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/c/acme?signed-out=1"),
    );
  });
});
