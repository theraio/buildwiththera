import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetTrpcMocks,
  trpcError,
  trpcMocks,
} from "~/app/dashboard/_mocks/trpc";
import { makeLead } from "../../_mocks/leads";
import LeadList from "./lead-list";

vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("~/app/dashboard/_mocks/trpc")).trpcModuleMock,
);

describe("LeadList", () => {
  beforeEach(resetTrpcMocks);

  it("shows each open lead with what it sells, its audience, income, status and a link to it", () => {
    trpcMocks.leadList.mockReturnValue({
      data: [
        makeLead({
          id: "1",
          name: "Acme Shop",
          instagramHandle: "acme.shop",
          sells: "Candles",
          audience: "Gift buyers",
          income: {
            min: 1000,
            max: 5000,
            currency: "USD",
            period: "monthly",
            reasoning: "Steady orders",
          },
          status: "contacted",
        }),
        makeLead({ id: "2", name: "Globex", status: "proposal" }),
      ],
      isPending: false,
    });
    render(<LeadList />);

    const rows = screen.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);

    const acme = within(rows[0]);
    expect(acme.getByRole("link", { name: "Acme Shop" })).toHaveAttribute(
      "href",
      "/dashboard/leads/1",
    );
    expect(acme.getByText("@acme.shop")).toBeVisible();
    expect(acme.getByText("Candles")).toBeVisible();
    expect(acme.getByText("Gift buyers")).toBeVisible();
    expect(acme.getByText("1,000–5,000 USD / month")).toBeVisible();
    expect(acme.getByText("Contacted")).toBeVisible();

    const globex = within(rows[1]);
    expect(globex.getByText("Proposal")).toBeVisible();
    expect(globex.getAllByText("—")).toHaveLength(3);
  });

  it("leaves lost leads out", () => {
    trpcMocks.leadList.mockReturnValue({
      data: [
        makeLead({ id: "1", name: "Acme Shop", status: "won" }),
        makeLead({ id: "2", name: "Globex", status: "lost" }),
      ],
      isPending: false,
    });
    render(<LeadList />);

    expect(screen.getByText("Acme Shop")).toBeVisible();
    expect(screen.queryByText("Globex")).not.toBeInTheDocument();
  });

  it("shows an empty state when nothing is left after hiding lost leads", () => {
    trpcMocks.leadList.mockReturnValue({
      data: [makeLead({ id: "1", status: "lost" })],
      isPending: false,
    });
    render(<LeadList />);

    expect(screen.getByText("No leads yet")).toBeVisible();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows a status while loading", () => {
    render(<LeadList />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading leads");
  });

  it("explains a failed fetch", () => {
    trpcMocks.leadList.mockReturnValue({
      data: undefined,
      isPending: false,
      error: trpcError("common.internal"),
    });
    render(<LeadList />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Something went wrong. Try again.",
    );
  });
});
