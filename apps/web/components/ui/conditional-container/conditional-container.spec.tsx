import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import ConditionalContainer from "./conditional-container";

describe("ConditionalContainer", () => {
  it("renders its children when the condition is true", () => {
    render(
      <ConditionalContainer conditional>
        <p>Shown</p>
      </ConditionalContainer>,
    );

    expect(screen.getByText("Shown")).toBeInTheDocument();
  });

  it("renders nothing when the condition is false", () => {
    const { container } = render(
      <ConditionalContainer conditional={false}>
        <p>Hidden</p>
      </ConditionalContainer>,
    );

    expect(screen.queryByText("Hidden")).not.toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
  });

  it("adds no wrapper element around its children", () => {
    const { container } = render(
      <ConditionalContainer conditional>
        <p>Shown</p>
      </ConditionalContainer>,
    );

    expect(container.firstElementChild?.tagName).toBe("P");
  });

  it("matches its snapshot", () => {
    const { container } = render(
      <ConditionalContainer conditional>
        <p>Shown</p>
      </ConditionalContainer>,
    );

    expect(container).toMatchSnapshot();
  });
});
