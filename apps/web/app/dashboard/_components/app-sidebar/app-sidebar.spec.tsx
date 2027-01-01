import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppSidebar from "./app-sidebar";

const nav = vi.hoisted(() => ({
  pathname: "/dashboard",
  params: {} as Record<string, string>,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useParams: () => nav.params,
}));
vi.mock("~/app/dashboard/[slug]/_components/workspace-sidebar", () => ({
  default: ({ slug }: { slug: string }) => (
    <nav aria-label="Workspace">{slug}</nav>
  ),
}));
vi.mock("~/app/dashboard/_components/user-menu", () => ({
  default: () => <button type="button">Account menu</button>,
}));

function sidebar() {
  return screen.getByRole("complementary", { name: "Sidebar" });
}

describe("AppSidebar", () => {
  beforeEach(() => {
    nav.pathname = "/dashboard";
    nav.params = {};
  });

  it("puts Clients and My tasks in the sidebar and marks where you are", () => {
    render(<AppSidebar userName="Owner" userEmail="owner@example.com" />);

    expect(
      within(sidebar()).getByRole("link", { name: "Clients" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(sidebar()).getByRole("link", { name: "My tasks" }),
    ).not.toHaveAttribute("aria-current");
    expect(
      within(sidebar()).queryByRole("navigation", { name: "Workspace" }),
    ).not.toBeInTheDocument();
  });

  it("marks My tasks on its page", () => {
    nav.pathname = "/dashboard/tasks";
    render(<AppSidebar userName="Owner" userEmail="owner@example.com" />);

    expect(
      within(sidebar()).getByRole("link", { name: "My tasks" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("marks Leads on its page", () => {
    nav.pathname = "/dashboard/leads";
    render(<AppSidebar userName="Owner" userEmail="owner@example.com" />);

    expect(
      within(sidebar()).getByRole("link", { name: "Leads" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("shows only the open client's workspace inside a client", () => {
    nav.pathname = "/dashboard/acme/tasks";
    nav.params = { slug: "acme" };
    render(<AppSidebar userName="Owner" userEmail="owner@example.com" />);

    expect(
      within(sidebar()).queryByRole("link", { name: "Clients" }),
    ).not.toBeInTheDocument();
    expect(
      within(sidebar()).queryByRole("link", { name: "Leads" }),
    ).not.toBeInTheDocument();
    expect(
      within(sidebar()).getByRole("navigation", { name: "Workspace" }),
    ).toHaveTextContent("acme");
  });
});
