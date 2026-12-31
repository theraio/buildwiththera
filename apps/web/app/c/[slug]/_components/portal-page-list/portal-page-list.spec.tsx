import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PortalPageList from "./portal-page-list";

const signOut = vi.hoisted(() => vi.fn());

vi.mock("~/widgets/auth/client", () => ({ authClient: { signOut } }));

const PAGES = [
  {
    id: "p1",
    title: "Welcome",
    kind: "onboarding" as const,
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
  {
    id: "p2",
    title: "Agreement",
    kind: "contract" as const,
    updatedAt: "2026-01-03T00:00:00.000Z",
  },
];

describe("PortalPageList", () => {
  beforeEach(() => signOut.mockReset().mockResolvedValue({ error: null }));

  it("links to each shared page", () => {
    render(
      <PortalPageList
        slug="acme"
        pages={PAGES}
        focusHeading={false}
        onSignedOut={vi.fn()}
      />,
    );

    expect(screen.getByRole("link", { name: /Welcome/ })).toHaveAttribute(
      "href",
      "/c/acme/p/p1",
    );
    expect(screen.getByRole("link", { name: /Agreement/ })).toHaveAttribute(
      "href",
      "/c/acme/p/p2",
    );
  });

  it("says when nothing is shared", () => {
    render(
      <PortalPageList
        slug="acme"
        pages={[]}
        focusHeading={false}
        onSignedOut={vi.fn()}
      />,
    );

    expect(screen.getByText(/Nothing has been shared/)).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("signs out through Better Auth, then tells the page", async () => {
    const onSignedOut = vi.fn();
    const user = userEvent.setup();
    render(
      <PortalPageList
        slug="acme"
        pages={PAGES}
        focusHeading={false}
        onSignedOut={onSignedOut}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(onSignedOut).toHaveBeenCalled());
    expect(signOut).toHaveBeenCalled();
  });

  it("focuses the heading after signing in", () => {
    render(
      <PortalPageList
        slug="acme"
        pages={PAGES}
        focusHeading
        onSignedOut={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Shared with you" }),
    ).toHaveFocus();
  });
});
