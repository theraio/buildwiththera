import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetTrpcMocks } from "../../../../_mocks/trpc";
import LeadWorkspaceAction from "./lead-workspace-action";

const LEAD = { id: "0b0a6f0e-4f4e-4c55-9d6c-3f1d2a9a7c11", name: "Acme Shop" };

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("../../../../_mocks/trpc")).trpcModuleMock,
);

describe("LeadWorkspaceAction", () => {
  beforeEach(resetTrpcMocks);

  it("offers to create the workspace when the lead has no client", () => {
    render(<LeadWorkspaceAction lead={{ ...LEAD, client: null }} />);

    expect(
      screen.getByRole("button", { name: "Create client workspace" }),
    ).toBeVisible();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("links to the client's workspace once the lead is converted", () => {
    render(
      <LeadWorkspaceAction lead={{ ...LEAD, client: { slug: "acme-shop" } }} />,
    );

    expect(
      screen.getByRole("link", { name: "Open workspace" }),
    ).toHaveAttribute("href", "/dashboard/acme-shop");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
