import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, within } from "storybook/test";
import ShareToggle from "./share-toggle";

const meta = {
  title: "Dashboard/Page editor/ShareToggle",
  component: ShareToggle,
  args: { shared: false, pending: false, onToggle: fn() },
  argTypes: { onToggle: { table: { disable: true } } },
} satisfies Meta<typeof ShareToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NotShared: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("switch", { name: "Share with client" }),
    ).toHaveAttribute("aria-checked", "false");
  },
};

export const Shared: Story = { args: { shared: true } };

export const Saving: Story = { args: { pending: true } };
