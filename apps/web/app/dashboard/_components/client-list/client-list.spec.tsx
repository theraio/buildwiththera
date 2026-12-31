import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetTrpcMocks, trpcMocks } from "../../_mocks/trpc";
import ClientList from "./client-list";

vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("../../_mocks/trpc")).trpcModuleMock,
);

function listItem(overrides: Record<string, unknown>) {
  return {
    id: "1",
    name: "Acme Corp",
    slug: "acme-corp",
    contactEmail: "hello@acme.com",
    status: "active",
    openTaskCount: 3,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    lastActivity: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    ...overrides,
  };
}

describe("ClientList", () => {
  beforeEach(resetTrpcMocks);

  it("renders a link per client with its status, open tasks and last activity", () => {
    trpcMocks.clientList.mockReturnValue({
      data: [
        listItem({}),
        listItem({
          id: "2",
          name: "Globex",
          slug: "globex",
          status: "paused",
          openTaskCount: 1,
        }),
      ],
      isPending: false,
    });
    render(<ClientList />);

    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);

    const acme = within(rows[0]);
    expect(acme.getByRole("link")).toHaveAttribute(
      "href",
      "/dashboard/acme-corp",
    );
    expect(acme.getByText("Acme Corp")).toBeInTheDocument();
    expect(acme.getByText("hello@acme.com")).toBeInTheDocument();
    expect(acme.getByText("Active")).toBeInTheDocument();
    expect(acme.getByText("3 open tasks")).toBeInTheDocument();
    expect(acme.getByText("2 days ago")).toBeInTheDocument();

    const globex = within(rows[1]);
    expect(globex.getByText("Paused")).toBeInTheDocument();
    expect(globex.getByText("1 open task")).toBeInTheDocument();
  });

  it("shows an empty state without clients", () => {
    trpcMocks.clientList.mockReturnValue({ data: [], isPending: false });
    render(<ClientList />);

    expect(screen.getByText("No clients yet")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("shows a loading state while fetching", () => {
    render(<ClientList />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading clients");
  });

  it("explains a failed fetch", () => {
    trpcMocks.clientList.mockReturnValue({
      data: undefined,
      isPending: false,
      error: new Error("common.internal"),
    });
    render(<ClientList />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Something went wrong. Try again.",
    );
  });
});
