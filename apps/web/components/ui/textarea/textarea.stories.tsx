import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Textarea from "./textarea";

const meta = {
  title: "UI/Textarea",
  component: Textarea,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "A native `<textarea>` styled like `Input` against `DESIGN.md`'s `Inputs & forms` spec: a `bg-transparent` field with a `{rounded.md}` `{colors.input}` border, the lime focus halo and the destructive invalid state.",
      },
    },
  },
  argTypes: {
    disabled: { control: "boolean" },
    placeholder: { control: "text" },
    rows: { control: "number" },
    "aria-invalid": {
      control: "boolean",
      description:
        "Marks the field as invalid, switching the border/focus ring to the error tokens.",
    },
    onChange: { table: { disable: true } },
  },
  args: {
    placeholder: "Add some notes...",
    className: "w-80",
    onChange: fn(),
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** An uncontrolled field pre-filled via `defaultValue`. */
export const WithValue: Story = {
  args: { defaultValue: "Met at the design conference. Wants a follow-up." },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: "Read-only notes" },
};

/** Driven by the native `aria-invalid` attribute, the same signal form libraries set on failed validation. */
export const Invalid: Story = {
  args: { "aria-invalid": true, defaultValue: "Too short" },
};

/** Interaction test: typing into the textarea fires `onChange` and updates its value. */
export const Typable: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const textarea = canvas.getByPlaceholderText("Add some notes...");

    await userEvent.type(textarea, "hello");

    await expect(textarea).toHaveValue("hello");
    await expect(args.onChange).toHaveBeenCalled();
  },
};
