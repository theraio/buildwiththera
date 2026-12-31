import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ChipsInput from "./chips-input";

function Harness({
  initial = ["docs"],
  onValueChange,
  max,
  maxLength,
}: {
  initial?: string[];
  onValueChange?: (value: string[]) => void;
  max?: number;
  maxLength?: number;
}) {
  const [value, setValue] = useState(initial);

  return (
    <ChipsInput
      aria-label="Labels"
      itemName="label"
      max={max}
      maxLength={maxLength}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onValueChange?.(next);
      }}
    />
  );
}

describe("ChipsInput", () => {
  it("lists its chips, each with a remove button that names it", () => {
    render(<Harness initial={["docs", "web"]} />);

    const list = screen.getByRole("list", { name: "Current labels" });
    expect(list.querySelectorAll("li")).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Remove label web" }),
    ).toBeInTheDocument();
  });

  it("has no list without chips", () => {
    render(<Harness initial={[]} />);

    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("adds chips with Enter or a comma, announcing them, and skips repeats", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Labels" });

    await user.type(input, "api{Enter}");
    await user.type(input, "ui, docs, ");

    expect(onValueChange).toHaveBeenLastCalledWith(["docs", "api", "ui"]);
    expect(screen.getByRole("status")).toHaveTextContent("Added ui");
  });

  it("adds what's typed when the field loses focus", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.type(screen.getByRole("textbox", { name: "Labels" }), "api");
    await user.tab();

    expect(
      screen.getByRole("button", { name: "Remove label api" }),
    ).toBeInTheDocument();
  });

  it("removes a chip, announcing it and keeping focus in the field", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Remove label docs" }));

    expect(screen.getByRole("status")).toHaveTextContent("Removed docs");
    expect(screen.getByRole("textbox", { name: "Labels" })).toHaveFocus();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("refuses a chip past the maximum, saying so in the status region and next to the field", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness max={2} onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Labels" });

    await user.type(input, "api{Enter}");
    await user.type(input, "ui{Enter}");

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("Up to 2 labels");
    expect(
      screen.getByText("Up to 2 labels", { selector: "p[aria-hidden]" }),
    ).toBeInTheDocument();
    // What was typed stays to be edited, and removing a chip clears the message.
    expect(input).toHaveValue("ui");
    await user.click(screen.getByRole("button", { name: "Remove label api" }));
    expect(
      screen.queryByText("Up to 2 labels", { selector: "p[aria-hidden]" }),
    ).not.toBeInTheDocument();
  });

  it("refuses a chip that is too long, even with a comma", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness maxLength={3} onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Labels" });

    fireEvent.change(input, { target: { value: "abcd," } });

    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent(
      "A label can have up to 3 characters",
    );
    expect(input).toHaveValue("abcd");
    await user.clear(input);
    await user.type(input, "abc{Enter}");
    expect(onValueChange).toHaveBeenCalledWith(["docs", "abc"]);
  });
});
