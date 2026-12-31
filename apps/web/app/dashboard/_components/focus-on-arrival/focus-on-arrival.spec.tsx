import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { requestHeadingFocus } from "../../_utils/focus-request";
import FocusOnArrival from "./focus-on-arrival";

function renderPage() {
  render(
    <main>
      <h1 tabIndex={-1}>Clients</h1>
      <FocusOnArrival />
    </main>,
  );
}

describe("FocusOnArrival", () => {
  it("focuses the heading once after a request", async () => {
    requestHeadingFocus();
    renderPage();

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Clients" })).toHaveFocus(),
    );
  });

  it("leaves focus alone without a request", async () => {
    renderPage();
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(screen.getByRole("heading", { name: "Clients" })).not.toHaveFocus();
  });
});
