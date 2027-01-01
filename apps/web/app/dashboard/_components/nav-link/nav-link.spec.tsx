import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NavLink from "./nav-link";

describe("NavLink", () => {
  it("marks the current page for assistive tech", () => {
    render(
      <NavLink href="/dashboard" active>
        Clients
      </NavLink>,
    );

    expect(screen.getByRole("link", { name: "Clients" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("leaves other links unmarked", () => {
    render(
      <NavLink href="/dashboard/tasks" active={false}>
        My tasks
      </NavLink>,
    );

    expect(screen.getByRole("link", { name: "My tasks" })).not.toHaveAttribute(
      "aria-current",
    );
  });
});
