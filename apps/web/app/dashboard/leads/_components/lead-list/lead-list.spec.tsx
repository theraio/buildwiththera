import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

  it("says there are no leads yet when the list is empty", () => {
    trpcMocks.leadList.mockReturnValue({ data: [], isPending: false });
    render(<LeadList />);

    expect(screen.getByText("No leads yet")).toBeVisible();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("says no leads match, and keeps the filter, when only lost leads exist", async () => {
    trpcMocks.leadList.mockReturnValue({
      data: [makeLead({ id: "1", name: "Globex", status: "lost" })],
      isPending: false,
    });
    const user = userEvent.setup();
    render(<LeadList />);

    expect(screen.getByText("No leads match")).toBeVisible();
    expect(screen.queryByText("No leads yet")).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("combobox", { name: "Filter by status" }),
    );
    await user.click(screen.getByRole("option", { name: "All" }));

    expect(screen.getByText("Globex")).toBeVisible();
    expect(screen.queryByText("No leads match")).not.toBeInTheDocument();
  });

  it("shows only the picked status", async () => {
    trpcMocks.leadList.mockReturnValue({
      data: [
        makeLead({ id: "1", name: "Acme Shop", status: "new" }),
        makeLead({ id: "2", name: "Globex", status: "lost" }),
      ],
      isPending: false,
    });
    const user = userEvent.setup();
    render(<LeadList />);

    await user.click(
      screen.getByRole("combobox", { name: "Filter by status" }),
    );
    await user.click(screen.getByRole("option", { name: "Lost" }));

    expect(screen.getByText("Globex")).toBeVisible();
    expect(screen.queryByText("Acme Shop")).not.toBeInTheDocument();
  });

  it("sorts by income and reflects it in aria-sort", async () => {
    const income = (max: number) => ({
      min: 1,
      max,
      currency: "USD",
      period: "monthly" as const,
      reasoning: "",
    });
    trpcMocks.leadList.mockReturnValue({
      data: [
        makeLead({ id: "1", name: "None" }),
        makeLead({ id: "2", name: "Big", income: income(9000) }),
        makeLead({ id: "3", name: "Small", income: income(100) }),
      ],
      isPending: false,
    });
    const user = userEvent.setup();
    render(<LeadList />);

    const header = screen.getByRole("columnheader", { name: "Income" });
    const names = () =>
      screen
        .getAllByRole("row")
        .slice(1)
        .map((row) => within(row).getAllByRole("link")[0].textContent);
    expect(header).toHaveAttribute("aria-sort", "none");
    expect(names()).toEqual(["None", "Big", "Small"]);

    await user.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "ascending");
    expect(names()).toEqual(["Small", "Big", "None"]);

    await user.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "descending");
    expect(names()).toEqual(["Big", "Small", "None"]);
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
