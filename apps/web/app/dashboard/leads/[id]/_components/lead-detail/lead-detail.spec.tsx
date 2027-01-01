import { TRPCClientError } from "@trpc/client";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetTrpcMocks,
  trpcError,
  trpcMocks,
} from "~/app/dashboard/_mocks/trpc";
import { makeLeadRecord } from "../../../_mocks/leads";
import LeadDetail from "./lead-detail";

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
    expect(screen.getByText("Meeting")).toBeVisible();
    expect(screen.getByRole("link", { name: "Back to leads" })).toHaveAttribute(
      "href",
      "/dashboard/leads",
    );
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
