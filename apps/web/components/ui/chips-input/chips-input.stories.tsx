import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import ChipsInput from "./chips-input";

function ChipsInputDemo({ initial, max }: { initial: string[]; max?: number }) {
  const [value, setValue] = useState(initial);

  return (
    <div className="w-80">
      <ChipsInput
        aria-label="Labels"
        itemName="label"
        max={max}
        value={value}
        onValueChange={setValue}
      />
    </div>
  );
}

const meta = {
  title: "UI/ChipsInput",
  component: ChipsInput,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "A text input that turns what is typed into removable chips: a comma or Enter ends a chip, and leaving the field adds what is typed. The caller keeps the list (`value`/`onValueChange`) and decides what is valid. Adding and removing a chip is announced in a live region, and removing one keeps focus in the input. Inside a form, use `Form.ChipsInput`.",
      },
    },
  },
  args: { value: [], onValueChange: () => undefined },
  tags: ["autodocs"],
} satisfies Meta<typeof ChipsInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every state side by side, so one Chromatic snapshot covers them all. */
export const AllVariants: Story = {
  parameters: {
    controls: { disable: true },
    chromatic: { disableSnapshot: false },
  },
  render: () => (
    <div className="flex flex-col gap-6 text-foreground">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">Empty</p>
        <ChipsInputDemo initial={[]} />
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">With chips</p>
        <ChipsInputDemo initial={["docs", "web", "a very long label"]} />
      </div>
    </div>
  ),
};

export const Empty: Story = {
  render: () => <ChipsInputDemo initial={[]} />,
};

export const WithChips: Story = {
  render: () => (
    <ChipsInputDemo initial={["docs", "web", "a very long label"]} />
  ),
};

/** Interaction test: Enter adds a chip and announces it. */
export const AddsAChip: Story = {
  render: () => <ChipsInputDemo initial={["docs"]} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(
      canvas.getByRole("textbox", { name: "Labels" }),
      "api{Enter}",
    );

    await expect(canvas.getByText("Added api")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Remove label api" }),
    ).toBeInTheDocument();
  },
};

/** Interaction test: past the maximum, the add is refused and the reason is announced. */
export const RefusesPastTheMaximum: Story = {
  render: () => <ChipsInputDemo initial={["docs", "web"]} max={2} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(
      canvas.getByRole("textbox", { name: "Labels" }),
      "api{Enter}",
    );

    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Up to 2 labels",
    );
    await expect(
      canvas.queryByRole("button", { name: "Remove label api" }),
    ).not.toBeInTheDocument();
  },
};
