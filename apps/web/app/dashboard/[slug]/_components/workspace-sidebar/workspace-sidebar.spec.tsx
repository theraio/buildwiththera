import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetTrpcMocks, trpcError, trpcMocks } from "../../../_mocks/trpc";
import WorkspaceSidebar from "./workspace-sidebar";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  pathname: "/dashboard/acme/p/onboarding",
  params: { slug: "acme", pageId: "onboarding" } as Record<string, string>,
  error: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push }),
  usePathname: () => nav.pathname,
  useParams: () => nav.params,
}));
vi.mock("~/hooks/use-toast", () => ({
  useToast: () => ({ error: nav.error }),
}));
vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("../../../_mocks/trpc")).trpcModuleMock,
);

const CLIENT = {
  id: "client-1",
  name: "Acme Corp",
  slug: "acme",
  contactEmail: "hello@acme.com",
  status: "active" as const,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function page(
  id: string,
  title: string,
  position: number,
  parentId: string | null = null,
) {
  return {
    id,
    title,
    position,
    parentId,
    clientId: CLIENT.id,
    kind: "custom",
    icon: null,
    shared: false,
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function renderSidebar() {
  return render(<WorkspaceSidebar slug="acme" initialClient={CLIENT} />);
}

describe("WorkspaceSidebar", () => {
  beforeEach(() => {
    resetTrpcMocks();
    nav.push.mockReset();
    nav.error.mockReset();
    trpcMocks.clientGet.mockReturnValue({ data: CLIENT });
    trpcMocks.pageTree.mockReturnValue({
      data: [
        page("contract", "Contract", 1),
        page("onboarding", "Onboarding", 0),
        page("notes", "Notes", 2),
        page("meeting", "Meeting notes", 0, "notes"),
      ],
    });
  });

  it("shows the client, the workspace links and its pages in order", () => {
    renderSidebar();
    const sidebar = screen.getByRole("navigation", { name: "Workspace" });

    expect(within(sidebar).getByText("Acme Corp")).toBeInTheDocument();
    expect(within(sidebar).getByText("Active")).toBeInTheDocument();
    expect(
      within(sidebar)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual([
      "Tasks",
      "GitHub",
      "Settings",
      "Onboarding",
      "Contract",
      "Notes",
    ]);
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
      "href",
      "/dashboard/acme/settings",
    );
    expect(screen.getByRole("link", { name: "Onboarding" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("switches to another client's workspace from the client card", async () => {
    const user = userEvent.setup();
    trpcMocks.clientList.mockReturnValue({
      data: [
        CLIENT,
        { ...CLIENT, id: "client-2", name: "Globex", slug: "globex" },
      ],
    });
    renderSidebar();

    await user.click(screen.getByRole("combobox", { name: "Switch client" }));
    await user.click(await screen.findByRole("option", { name: "Globex" }));

    expect(nav.push).toHaveBeenCalledWith("/dashboard/globex");
  });

  it("expands and collapses a page with children", async () => {
    const user = userEvent.setup();
    renderSidebar();

    await user.click(
      screen.getByRole("button", { name: "Toggle Notes subpages" }),
    );
    expect(
      screen.getByRole("link", { name: "Meeting notes" }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Toggle Notes subpages" }),
    );
    expect(
      screen.queryByRole("link", { name: "Meeting notes" }),
    ).not.toBeInTheDocument();
  });

  it("creates a custom page and opens it", async () => {
    trpcMocks.pageCreate.mockResolvedValue(page("new", "Untitled", 4));
    const user = userEvent.setup();
    renderSidebar();

    await user.click(screen.getByRole("button", { name: "New page" }));

    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith("/dashboard/acme/p/new"),
    );
    expect(trpcMocks.pageCreate).toHaveBeenCalledWith({
      clientId: "client-1",
      title: "Untitled",
    });
  });

  it("reports a failed page creation", async () => {
    trpcMocks.pageCreate.mockRejectedValue(trpcError("common.internal"));
    const user = userEvent.setup();
    renderSidebar();

    await user.click(screen.getByRole("button", { name: "New page" }));

    await waitFor(() =>
      expect(nav.error).toHaveBeenCalledWith(
        "Something went wrong. Try again.",
      ),
    );
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("shows a loading state until the client loads", () => {
    trpcMocks.clientGet.mockReturnValue({ data: undefined });
    render(<WorkspaceSidebar slug="acme" />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading workspace");
  });

  it("shows a loading state while the pages load", () => {
    trpcMocks.pageTree.mockReturnValue({ data: undefined });
    renderSidebar();

    expect(screen.getByRole("status")).toHaveTextContent("Loading pages");
  });
});
