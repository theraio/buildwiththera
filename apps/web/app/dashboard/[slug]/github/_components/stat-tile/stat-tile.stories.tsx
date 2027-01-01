import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import StatTile from "./stat-tile";

const meta = {
  title: "Dashboard/GitHub/StatTile",
  component: StatTile,
  args: { label: "Pull requests merged", value: "14", detail: "Last 90 days" },
  decorators: [
    (Story) => (
      <dl className="grid w-56">
        <Story />
      </dl>
    ),
  ],
} satisfies Meta<typeof StatTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("Pull requests merged"),
    ).toBeVisible();
  },
};

export const Unavailable: Story = {
  args: { value: "Unavailable", muted: true, detail: "GitHub didn't answer" },
};

export const Placeholder: Story = {
  args: { value: "—", valueLabel: "None" },
};

export const WithoutDetail: Story = { args: { detail: undefined } };
