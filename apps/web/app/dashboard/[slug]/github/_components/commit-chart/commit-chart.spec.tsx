import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CommitChart from "./commit-chart";
import { COMMIT_WEEKS_MOCK } from "./mocks";

describe("CommitChart", () => {
  it("describes the chart in one sentence for assistive tech", () => {
    render(<CommitChart weeks={COMMIT_WEEKS_MOCK} />);

    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Commits per week over the last 12 weeks: 50 in total. The busiest week started May 3 with 12.",
    );
  });

  it("offers every week's number in a table", () => {
    render(<CommitChart weeks={COMMIT_WEEKS_MOCK} />);

    const table = screen.getByRole("table", { name: "Commits per week" });
    const rows = within(table).getAllByRole("row");
    // The header and one row per week.
    expect(rows).toHaveLength(13);
    expect(within(rows[6]).getByRole("rowheader")).toHaveTextContent("May 3");
    expect(within(rows[6]).getByRole("cell")).toHaveTextContent("12");
  });

  it("draws no bar for a week without commits and scales the rest to the busiest", () => {
    const { container } = render(<CommitChart weeks={COMMIT_WEEKS_MOCK} />);

    const heights = [
      ...container.querySelectorAll<HTMLElement>(".bg-primary"),
    ].map((bar) => bar.style.height);
    expect(heights[0]).toBe("0px");
    expect(heights[5]).toBe("128px");
    expect(heights[1]).toBe("43px");
  });

  it("says there were no commits when every week is empty", () => {
    render(
      <CommitChart
        weeks={COMMIT_WEEKS_MOCK.map((week) => ({ ...week, commits: 0 }))}
      />,
    );

    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Commits per week over the last 12 weeks: 0 in total.",
    );
  });
});
