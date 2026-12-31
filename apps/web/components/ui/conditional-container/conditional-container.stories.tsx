import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import ConditionalContainer from "./conditional-container";

const meta = {
  title: "UI/ConditionalContainer",
  component: ConditionalContainer,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "The one way to render something only when a condition holds — use it instead of inline `cond && <X />` or a ternary that returns JSX. Renders its children when `conditional` is true and nothing otherwise, without adding a DOM element.",
      },
    },
  },
  argTypes: {
    conditional: {
      control: "boolean",
      description: "Renders `children` when true, nothing otherwise.",
    },
  },
  args: {
    conditional: true,
    children: <p className="text-sm text-foreground">Only shown when true.</p>,
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ConditionalContainer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Both states side by side — a single snapshot target for visual regression. */
export const AllVariants: Story = {
  parameters: {
    controls: { disable: true },
    chromatic: { disableSnapshot: false },
  },
  render: () => (
    <div className="flex flex-col gap-3 text-sm text-foreground">
      <p className="font-semibold">conditional = true</p>
      <ConditionalContainer conditional>
        <p>Rendered.</p>
      </ConditionalContainer>
      <p className="font-semibold">conditional = false</p>
      <ConditionalContainer conditional={false}>
        <p>Never rendered.</p>
      </ConditionalContainer>
    </div>
  ),
};

export const Shown: Story = {};

export const Hidden: Story = {
  args: { conditional: false },
};
