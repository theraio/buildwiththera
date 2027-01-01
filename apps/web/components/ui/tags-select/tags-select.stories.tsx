import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, userEvent, within } from "storybook/test";
import TagsSelect from "./tags-select";

const OPTIONS = ["design", "bug", "ui", "backend"];

function TagsSelectDemo({ initial = [] }: { initial?: string[] }) {
  const [value, setValue] = useState(initial);

  return (
    <div className="w-80">
      <span id="tags-label" className="text-sm">
        Tags
      </span>
      <TagsSelect
        aria-labelledby="tags-label"
        value={value}
        onValueChange={setValue}
        options={OPTIONS}
        max={10}
        maxLength={32}
      />
    </div>
  );
}

const meta = {
  title: "UI/TagsSelect",
  component: TagsSelectDemo,
} satisfies Meta<typeof TagsSelectDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const WithTags: Story = { args: { initial: ["bug", "ui"] } };

export const CreatesATag: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("combobox", { name: "Tags" }),
    );
    await userEvent.type(
      screen.getByPlaceholderText("Search or create…"),
      "research",
    );
    await userEvent.click(
      screen.getByRole("option", { name: "Create tag “research”" }),
    );
    await expect(
      within(canvasElement).getByRole("combobox", { name: "Tags" }),
    ).toHaveTextContent("research");
  },
};
