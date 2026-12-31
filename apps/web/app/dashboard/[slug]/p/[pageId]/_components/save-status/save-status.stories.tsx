import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, within } from "storybook/test";
import SaveStatus from "./save-status";

const meta = {
  title: "Dashboard/Page editor/SaveStatus",
  component: SaveStatus,
  args: { status: "saved", onRetry: fn() },
  argTypes: { onRetry: { table: { disable: true } } },
} satisfies Meta<typeof SaveStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Saved: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent(
      "Saved",
    );
  },
};

export const Saving: Story = { args: { status: "saving" } };

export const Failed: Story = {
  args: { status: "error" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "Retry" }),
    ).toBeVisible();
  },
};

export const TitleNotSaved: Story = {
  args: { titleInvalid: true },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("Title not saved"),
    ).toBeVisible();
  },
};
