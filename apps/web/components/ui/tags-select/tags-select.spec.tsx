import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import TagsSelect from "./tags-select";

function Demo({
  initial = [],
  onChange,
  max,
}: {
  initial?: string[];
  onChange?: (value: string[]) => void;
  max?: number;
}) {
  const [value, setValue] = useState(initial);

  function handleChange(next: string[]) {
    setValue(next);
    onChange?.(next);
  }

  return (
    <TagsSelect
      aria-labelledby="tags-label"
      value={value}
      onValueChange={handleChange}
      options={["design", "bug", "ui"]}
      max={max}
    />
  );
}

function renderDemo(props: Parameters<typeof Demo>[0] = {}) {
  return render(
    <>
      <span id="tags-label">Tags</span>
      <Demo {...props} />
    </>,
  );
}

describe("TagsSelect", () => {
  it("matches its snapshot", () => {
    const { container } = renderDemo({ initial: ["bug"] });

    expect(container).toMatchSnapshot();
  });

  it("shows the chosen tags on the trigger, or a placeholder", () => {
    renderDemo();

    expect(screen.getByRole("combobox", { name: "Tags" })).toHaveTextContent(
      "Empty",
    );
  });

  it("lists every tag sorted, and toggles one on and off", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderDemo({ onChange });

    await user.click(screen.getByRole("combobox", { name: "Tags" }));
    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual(["bug", "design", "ui"]);

    await user.click(screen.getByRole("option", { name: "design" }));
    expect(onChange).toHaveBeenLastCalledWith(["design"]);
    await user.click(screen.getByRole("option", { name: "design" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("creates a new tag from the search, but not a duplicate", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderDemo({ onChange });

    await user.click(screen.getByRole("combobox", { name: "Tags" }));
    await user.type(screen.getByPlaceholderText("Search or create…"), "BUG");
    expect(
      screen.queryByRole("option", { name: /Create tag/ }),
    ).not.toBeInTheDocument();

    await user.clear(screen.getByPlaceholderText("Search or create…"));
    await user.type(
      screen.getByPlaceholderText("Search or create…"),
      " backend ",
    );
    await user.click(
      screen.getByRole("option", { name: "Create tag “backend”" }),
    );
    expect(onChange).toHaveBeenLastCalledWith(["backend"]);
  });

  it("stops adding once the maximum is reached", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderDemo({ initial: ["bug"], onChange, max: 1 });

    await user.click(screen.getByRole("combobox", { name: "Tags" }));
    expect(screen.getByRole("option", { name: "ui" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await user.type(screen.getByPlaceholderText("Search or create…"), "new");
    expect(
      screen.queryByRole("option", { name: /Create tag/ }),
    ).not.toBeInTheDocument();
  });
});
