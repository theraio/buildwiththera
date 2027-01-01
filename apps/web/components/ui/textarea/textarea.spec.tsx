import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import Textarea from "./textarea";
import { createRef } from "react";
import userEvent from "@testing-library/user-event";

describe("Textarea", () => {
  it("renders a textarea", () => {
    render(<Textarea placeholder="Notes" />);

    expect(screen.getByPlaceholderText("Notes").tagName).toBe("TEXTAREA");
  });

  it("matches its snapshot", () => {
    const { container } = render(<Textarea placeholder="Notes" />);

    expect(container).toMatchSnapshot();
  });

  it("forwards aria attributes", () => {
    render(<Textarea aria-label="Notes" aria-invalid="true" />);

    expect(screen.getByLabelText("Notes")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("shows a controlled value and calls onChange when typed into", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Textarea aria-label="Notes" value="abc" onChange={onChange} />);

    const textarea = screen.getByLabelText("Notes");
    await user.type(textarea, "d");

    expect(textarea).toHaveValue("abc");
    expect(onChange).toHaveBeenCalled();
  });

  it("does not accept input when disabled", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Textarea aria-label="Notes" disabled onChange={onChange} />);

    const textarea = screen.getByLabelText("Notes");
    await user.type(textarea, "hello");

    expect(textarea).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("merges a custom className", () => {
    render(<Textarea aria-label="Notes" className="min-h-40" />);

    expect(screen.getByLabelText("Notes")).toHaveClass("min-h-40");
  });

  it("forwards a ref to the underlying textarea", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea ref={ref} aria-label="Notes" />);

    expect(ref.current).toBe(screen.getByLabelText("Notes"));
  });
});
