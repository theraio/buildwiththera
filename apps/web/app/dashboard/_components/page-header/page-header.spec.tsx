import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PageHeader from "./page-header";

describe("PageHeader", () => {
  it("names the page with a focusable heading and explains it", () => {
    render(
      <PageHeader
        title="Clients"
        description="Open a client to manage its workspace."
        actions={<button type="button">New client</button>}
      />,
    );

    const heading = screen.getByRole("heading", { level: 1, name: "Clients" });
    expect(heading).toHaveAttribute("tabindex", "-1");
    expect(
      screen.getByText("Open a client to manage its workspace."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "New client" }),
    ).toBeInTheDocument();
  });
});
