import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { PageTreeNode } from "../../_types/page-tree";
import PageTree from "./page-tree";

function node(
  id: string,
  title: string,
  children: PageTreeNode[] = [],
): PageTreeNode {
  return {
    id,
    title,
    children,
    clientId: "client",
    parentId: null,
    kind: "custom",
    icon: null,
    position: 0,
    shared: false,
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

const NODES = [
  node("onboarding", "Onboarding"),
  node("notes", "Notes", [node("meeting", "Meeting notes")]),
];

describe("PageTree", () => {
  it("links each page to its route and marks the active one", () => {
    render(<PageTree slug="acme" nodes={NODES} activePageId="onboarding" />);

    const active = screen.getByRole("link", { name: "Onboarding" });
    expect(active).toHaveAttribute("href", "/dashboard/acme/p/onboarding");
    expect(active).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Notes" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("starts collapsed and toggles a parent with its button", async () => {
    const user = userEvent.setup();
    render(<PageTree slug="acme" nodes={NODES} />);
    const toggle = screen.getByRole("button", {
      name: "Toggle Notes subpages",
    });

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).not.toHaveAttribute("aria-controls");
    expect(screen.queryByText("Meeting notes")).not.toBeInTheDocument();

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const branch = document.getElementById(
      toggle.getAttribute("aria-controls") ?? "",
    );
    expect(branch).toContainElement(
      screen.getByRole("link", { name: "Meeting notes" }),
    );
    expect(screen.getByRole("link", { name: "Meeting notes" })).toHaveAttribute(
      "href",
      "/dashboard/acme/p/meeting",
    );

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Meeting notes")).not.toBeInTheDocument();
  });

  it("is operable from the keyboard", async () => {
    const user = userEvent.setup();
    render(<PageTree slug="acme" nodes={NODES} />);

    await user.tab(); // Onboarding link
    await user.tab(); // Notes toggle
    await user.keyboard("{Enter}");

    expect(
      screen.getByRole("link", { name: "Meeting notes" }),
    ).toBeInTheDocument();
  });

  it("opens down to the active page", () => {
    render(
      <PageTree
        slug="acme"
        nodes={NODES}
        activePageId="meeting"
        activeAncestorIds={["notes"]}
      />,
    );

    expect(screen.getByRole("link", { name: "Meeting notes" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("opens down to the page whenever the active page changes", () => {
    const { rerender } = render(
      <PageTree slug="acme" nodes={NODES} activePageId="onboarding" />,
    );
    expect(screen.queryByText("Meeting notes")).not.toBeInTheDocument();

    rerender(
      <PageTree
        slug="acme"
        nodes={NODES}
        activePageId="meeting"
        activeAncestorIds={["notes"]}
      />,
    );

    expect(screen.getByRole("link", { name: "Meeting notes" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("gives leaf pages no toggle", () => {
    render(<PageTree slug="acme" nodes={NODES} />);

    expect(
      screen.queryByRole("button", { name: /Onboarding/ }),
    ).not.toBeInTheDocument();
  });
});
