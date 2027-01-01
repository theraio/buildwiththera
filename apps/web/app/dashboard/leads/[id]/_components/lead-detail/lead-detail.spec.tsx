import { TRPCClientError } from "@trpc/client";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetTrpcMocks,
  trpcError,
  trpcMocks,
} from "~/app/dashboard/_mocks/trpc";
import { makeLeadRecord } from "../../../_mocks/leads";
import LeadDetail from "./lead-detail";

const toast = vi.hoisted(() => ({ error: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("~/hooks/use-toast", () => ({ useToast: () => toast }));
vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("~/app/dashboard/_mocks/trpc")).trpcModuleMock,
);

function trpcCodeError(code: string) {
  return Object.assign(new TRPCClientError("leads.notFound"), {
    data: { code },
  });
}

describe("LeadDetail", () => {
  beforeEach(resetTrpcMocks);

  it("offers to create the workspace, or to open it once the lead has a client", () => {
    trpcMocks.leadGet.mockReturnValue({
      data: makeLeadRecord({ id: "7", client: { slug: "acme" } }),
      isPending: false,
    });
    render(<LeadDetail id="7" />);

    expect(
      screen.getByRole("link", { name: "Open workspace" }),
    ).toHaveAttribute("href", "/dashboard/acme");
  });

  it("shows the lead's name, Instagram link and status, and asks for it by id", () => {
    trpcMocks.leadGet.mockReturnValue({
      data: makeLeadRecord({
        id: "7",
        name: "Acme Shop",
        instagramHandle: "acme.shop",
        status: "meeting",
      }),
      isPending: false,
    });
    render(<LeadDetail id="7" />);

    expect(trpcMocks.leadGet).toHaveBeenCalledWith({ id: "7" });
    expect(
      screen.getByRole("heading", { level: 1, name: "Acme Shop" }),
    ).toBeVisible();
    const instagram = screen.getByRole("link", { name: "@acme.shop" });
    expect(instagram).toHaveAttribute(
      "href",
      "https://www.instagram.com/acme.shop",
    );
    expect(instagram).toHaveAttribute("target", "_blank");
    expect(instagram).toHaveAttribute("rel", "noopener noreferrer");
    expect(
      screen.getByRole("combobox", { name: "Status of Acme Shop" }),
    ).toHaveTextContent("Meeting");
    expect(screen.getByRole("link", { name: "Back to leads" })).toHaveAttribute(
      "href",
      "/dashboard/leads",
    );
  });

  it("changes the status and refreshes the lead and the list", async () => {
    const user = userEvent.setup();
    trpcMocks.leadGet.mockReturnValue({
      data: makeLeadRecord({ id: "7", name: "Acme Shop", status: "new" }),
      isPending: false,
    });
    trpcMocks.leadUpdate.mockResolvedValue({});
    render(<LeadDetail id="7" />);

    await user.click(
      screen.getByRole("combobox", { name: "Status of Acme Shop" }),
    );
    await user.click(screen.getByRole("option", { name: "Proposal" }));

    expect(trpcMocks.leadUpdate).toHaveBeenCalledWith({
      id: "7",
      status: "proposal",
    });
    await vi.waitFor(() =>
      expect(trpcMocks.invalidate).toHaveBeenCalledTimes(2),
    );
  });

  it("explains a failed status change", async () => {
    const user = userEvent.setup();
    trpcMocks.leadGet.mockReturnValue({
      data: makeLeadRecord({ id: "7", name: "Acme Shop" }),
      isPending: false,
    });
    trpcMocks.leadUpdate.mockRejectedValue(trpcError("leads.notFound"));
    render(<LeadDetail id="7" />);

    await user.click(
      screen.getByRole("combobox", { name: "Status of Acme Shop" }),
    );
    await user.click(screen.getByRole("option", { name: "Lost" }));

    await vi.waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "That lead doesn't exist. It may have been removed.",
      ),
    );
  });

  it("shows the lead's notes", () => {
    trpcMocks.leadGet.mockReturnValue({
      data: makeLeadRecord({ id: "7", notes: "Call Monday" }),
      isPending: false,
    });
    render(<LeadDetail id="7" />);

    expect(screen.getByLabelText("Notes")).toHaveValue("Call Monday");
  });

  it("shows every filled section with its heading and hides the empty ones", () => {
    trpcMocks.leadGet.mockReturnValue({
      data: makeLeadRecord({
        id: "7",
        sells: "Candles",
        audience: "Gift buyers",
        audienceSource: "Comments",
        location: "Lisbon",
        howWeHelp: "A shop",
        businessProblem: "Orders by DM",
        contactApproach: "Compliment a post",
        contactTiming: "Weekday mornings",
        whatToBuild: "A storefront",
        income: {
          min: 1000,
          max: 5000,
          currency: "USD",
          period: "monthly",
          reasoning: "Steady orders",
        },
      }),
      isPending: false,
    });
    const { rerender } = render(<LeadDetail id="7" />);

    const sections: [string, string][] = [
      ["Sells", "Candles"],
      ["Audience", "Gift buyers"],
      ["Audience source", "Comments"],
      ["Location", "Lisbon"],
      ["How we can help", "A shop"],
      ["What it solves", "Orders by DM"],
      ["Contact approach", "Compliment a post"],
      ["Contact timing", "Weekday mornings"],
      ["What to build", "A storefront"],
      ["Income estimate", "1,000–5,000 USD / month"],
    ];
    for (const [heading, text] of sections) {
      expect(
        screen.getByRole("heading", { level: 2, name: heading }),
      ).toBeVisible();
      expect(screen.getByText(text)).toBeVisible();
    }
    expect(screen.getByText("Steady orders")).toBeVisible();

    trpcMocks.leadGet.mockReturnValue({
      data: makeLeadRecord({ id: "7", sells: "Candles" }),
      isPending: false,
    });
    rerender(<LeadDetail id="7" />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Sells" }),
    ).toBeVisible();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
  });

  it("lists sources as external links and leaves out non-http ones", () => {
    trpcMocks.leadGet.mockReturnValue({
      data: makeLeadRecord({
        id: "7",
        sources: [
          { label: "Website", url: "https://acme.test/about" },
          { label: "Sneaky", url: "javascript:alert(1)" },
        ],
      }),
      isPending: false,
    });
    render(<LeadDetail id="7" />);

    const link = screen.getByRole("link", { name: "Website" });
    expect(link).toHaveAttribute("href", "https://acme.test/about");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(
      screen.queryByRole("link", { name: "Sneaky" }),
    ).not.toBeInTheDocument();
  });

  it("hides the sources section when there are none", () => {
    trpcMocks.leadGet.mockReturnValue({
      data: makeLeadRecord({ id: "7" }),
      isPending: false,
    });
    render(<LeadDetail id="7" />);

    expect(
      screen.queryByRole("heading", { name: "Sources" }),
    ).not.toBeInTheDocument();
  });

  it("shows a not-found state with a way back when the lead is missing", () => {
    trpcMocks.leadGet.mockReturnValue({
      data: undefined,
      isPending: false,
      error: trpcCodeError("NOT_FOUND"),
    });
    render(<LeadDetail id="nope" />);

    expect(
      screen.getByRole("heading", { name: "Lead not found" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Back to leads" })).toHaveAttribute(
      "href",
      "/dashboard/leads",
    );
  });

  it("explains any other failure", () => {
    trpcMocks.leadGet.mockReturnValue({
      data: undefined,
      isPending: false,
      error: trpcError("common.internal"),
    });
    render(<LeadDetail id="7" />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Something went wrong. Try again.",
    );
    expect(screen.queryByText("Lead not found")).not.toBeInTheDocument();
  });

  it("shows a status while loading", () => {
    render(<LeadDetail id="7" />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading lead");
  });
});
