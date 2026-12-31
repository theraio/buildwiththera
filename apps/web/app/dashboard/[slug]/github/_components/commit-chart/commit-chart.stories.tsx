import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import CommitChart from "./commit-chart";
import { COMMIT_WEEKS_MOCK } from "./mocks";

const meta = {
  title: "Dashboard/GitHub/CommitChart",
  component: CommitChart,
  args: { weeks: COMMIT_WEEKS_MOCK },
} satisfies Meta<typeof CommitChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("img", {
        name: /50 in total.*started May 3 with 12/,
      }),
    ).toBeInTheDocument();
  },
};

export const NoCommits: Story = {
  args: { weeks: COMMIT_WEEKS_MOCK.map((week) => ({ ...week, commits: 0 })) },
};
