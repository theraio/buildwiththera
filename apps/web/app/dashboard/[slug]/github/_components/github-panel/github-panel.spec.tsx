import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetTrpcMocks,
  trpcError,
  trpcMocks,
} from "~/app/dashboard/_mocks/trpc";
import GithubPanel from "./github-panel";
import { INSTALLATION_REPOS_MOCK, METRICS_MOCK, STATS_MOCK } from "./mocks";

vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("~/app/dashboard/_mocks/trpc")).trpcModuleMock,
);

/** The value of a stat tile: the `dd` after its `dt` label (the table has a "Commits" header too). */
function tileValue(card: HTMLElement, label: string) {
  return within(card)
    .getAllByText(label)
    .find((element) => element.tagName === "DT")!.nextElementSibling;
}

function showStats(data: unknown) {
  trpcMocks.githubStats.mockReturnValue({ data, isPending: false });
}

describe("GithubPanel", () => {
  beforeEach(() => {
    resetTrpcMocks();
    trpcMocks.githubInstallationRepos.mockReturnValue({
      data: INSTALLATION_REPOS_MOCK,
      isPending: false,
    });
  });

  it("shows a loading status while the statistics load", () => {
    render(<GithubPanel clientId="c1" />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading GitHub statistics",
    );
  });

  it("shows the setup hint, not an error, when the App isn't configured", () => {
    trpcMocks.githubStats.mockReturnValue({
      data: undefined,
      isPending: false,
      error: trpcError("github.notConfigured"),
    });
    render(<GithubPanel clientId="c1" />);

    expect(
      screen.getByRole("heading", { name: "Connect GitHub" }),
    ).toBeVisible();
    expect(screen.getByText("GITHUB_APP_ID")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Link repository" }),
    ).not.toBeInTheDocument();
  });

  it("shows other failures as an alert with a retry", async () => {
    const refetch = vi.fn();
    trpcMocks.githubStats.mockReturnValue({
      data: undefined,
      isPending: false,
      error: trpcError("github.requestFailed"),
      refetch,
    });
    const user = userEvent.setup();
    render(<GithubPanel clientId="c1" />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "GitHub didn't answer as expected.",
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("shows an empty state when no repository is linked", () => {
    showStats({ repos: [], totals: null });
    render(<GithubPanel clientId="c1" />);

    expect(screen.getByText(/No repositories linked yet/)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Link repository" }),
    ).toBeVisible();
  });

  it("shows the stat tiles and the chart's data table for a linked repo", () => {
    showStats(STATS_MOCK);
    render(<GithubPanel clientId="c1" />);

    const card = screen.getByRole("region", { name: "acme/web" });
    expect(tileValue(card, "Commits")).toHaveTextContent("50");
    expect(tileValue(card, "Pull requests opened")).toHaveTextContent("8");
    expect(tileValue(card, "Pull requests merged")).toHaveTextContent("6");
    expect(tileValue(card, "Median time to merge")).toHaveTextContent("6.5 h");
    expect(tileValue(card, "Open issues")).toHaveTextContent("3");
    expect(tileValue(card, "Closed issues")).toHaveTextContent("21");
    expect(within(card).getByRole("img")).toHaveAccessibleName(/50 in total/);
    expect(
      within(card).getByRole("table", { name: "Commits per week" }),
    ).toBeInTheDocument();
    // One repo: the sum would only repeat it.
    expect(
      screen.queryByRole("region", { name: "All repositories" }),
    ).not.toBeInTheDocument();
  });

  it("sums several repos and says when one was left out", () => {
    showStats({
      repos: [
        ...STATS_MOCK.repos,
        {
          id: "r2",
          owner: "acme",
          name: "gone",
          status: "error",
          error: "github.repoUnavailable",
          warning: null,
          metrics: null,
        },
      ],
      totals: { ...METRICS_MOCK, prsOpened: 20 },
    });
    render(<GithubPanel clientId="c1" />);

    const totals = screen.getByRole("region", { name: "All repositories" });
    expect(tileValue(totals, "Pull requests opened")).toHaveTextContent("20");
    expect(totals).toHaveTextContent(
      "Without 1 repository GitHub couldn't read.",
    );
    // The failing repo explains itself and keeps its unlink button.
    const gone = screen.getByRole("region", { name: "acme/gone" });
    expect(within(gone).getByRole("alert")).toHaveTextContent(
      "GitHub can't show this repository.",
    );
    expect(
      within(gone).getByRole("button", { name: "Unlink acme/gone" }),
    ).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "acme/web" })).queryByRole(
        "alert",
      ),
    ).not.toBeInTheDocument();
  });

  it("shows Unavailable for the figures GitHub couldn't give, and why, keeping the others", () => {
    showStats({
      repos: [
        {
          ...STATS_MOCK.repos[0],
          warning: "github.rateLimited",
          metrics: {
            ...METRICS_MOCK,
            prsOpened: null,
            prsMerged: null,
            medianHoursToMerge: null,
            unavailable: ["pullRequests"],
          },
        },
      ],
      totals: STATS_MOCK.totals,
    });
    render(<GithubPanel clientId="c1" />);

    const card = screen.getByRole("region", { name: "acme/web" });
    expect(card).toHaveTextContent(
      "Some figures are unavailable. GitHub's rate limit was reached.",
    );
    for (const label of [
      "Pull requests opened",
      "Pull requests merged",
      "Median time to merge",
    ]) {
      expect(tileValue(card, label)).toHaveTextContent("Unavailable");
    }
    expect(tileValue(card, "Open issues")).toHaveTextContent("3");
    expect(within(card).getByRole("img")).toBeInTheDocument();
  });

  it("reads placeholders and short units aloud in full", () => {
    showStats({
      repos: [
        {
          ...STATS_MOCK.repos[0],
          metrics: {
            ...METRICS_MOCK,
            medianHoursToMerge: null,
            lastActivityAt: null,
          },
        },
      ],
      totals: STATS_MOCK.totals,
    });
    const { unmount } = render(<GithubPanel clientId="c1" />);

    const card = screen.getByRole("region", { name: "acme/web" });
    const merge = tileValue(card, "Median time to merge")!;
    // The dash is hidden from screen readers, which hear "None".
    expect(merge.querySelector("[aria-hidden]")).toHaveTextContent("—");
    expect(merge.querySelector(".sr-only")).toHaveTextContent("None");
    expect(
      tileValue(card, "Last activity")!.querySelector(".sr-only"),
    ).toHaveTextContent("None");
    unmount();

    showStats(STATS_MOCK);
    render(<GithubPanel clientId="c1" />);
    expect(
      tileValue(
        screen.getByRole("region", { name: "acme/web" }),
        "Median time to merge",
      )!.querySelector(".sr-only"),
    ).toHaveTextContent("6.5 hours");
  });

  it("shows computing instead of the chart while GitHub prepares the history", () => {
    showStats({
      repos: [
        {
          ...STATS_MOCK.repos[0],
          status: "computing",
          metrics: { ...METRICS_MOCK, weeks: null },
        },
      ],
      totals: { ...METRICS_MOCK, weeks: null },
    });
    render(<GithubPanel clientId="c1" />);

    const card = screen.getByRole("region", { name: "acme/web" });
    expect(within(card).getByRole("status")).toHaveTextContent(
      "still computing",
    );
    expect(within(card).queryByRole("img")).not.toBeInTheDocument();
    expect(within(card).getByText("Still computing")).toBeVisible();
    expect(
      tileValue(card, "Commits")!.querySelector(".sr-only"),
    ).toHaveTextContent("Loading");
  });

  describe("linking", () => {
    async function openPicker() {
      showStats(STATS_MOCK);
      const user = userEvent.setup();
      render(<GithubPanel clientId="c1" />);
      await user.click(screen.getByRole("button", { name: "Link repository" }));
      return user;
    }

    it("offers a searchable list of the App's repos and disables the linked one", async () => {
      const user = await openPicker();

      const dialog = screen.getByRole("dialog", { name: "Link repository" });
      await user.click(within(dialog).getByRole("combobox"));
      expect(screen.getByRole("option", { name: /acme\/api/ })).toBeVisible();

      await user.type(
        screen.getByPlaceholderText("Search repositories"),
        "web",
      );
      expect(screen.queryByRole("option", { name: /acme\/api/ })).toBeNull();
      expect(
        screen.getByRole("option", { name: "acme/web · linked" }),
      ).toHaveAttribute("aria-disabled", "true");
    });

    it("links the picked repo, refreshes the stats and announces it", async () => {
      trpcMocks.githubLink.mockResolvedValue({ owner: "acme", name: "api" });
      const user = await openPicker();

      await user.click(screen.getByRole("combobox"));
      await user.click(
        screen.getByRole("option", { name: "acme/api · private" }),
      );
      await user.click(
        screen.getByRole("button", {
          name: "Link repository",
          description: "",
        }),
      );

      await waitFor(() =>
        expect(trpcMocks.githubLink).toHaveBeenCalledWith({
          clientId: "c1",
          owner: "acme",
          name: "api",
        }),
      );
      await waitFor(() => expect(trpcMocks.invalidate).toHaveBeenCalled());
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      await waitFor(() =>
        expect(screen.getByRole("status")).toHaveTextContent(
          "Linked acme/api.",
        ),
      );
      // Focus goes back to the button that opened the dialog, not to the page.
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Link repository" }),
        ).toHaveFocus(),
      );
    });

    it("keeps the submit button focusable while it saves", async () => {
      trpcMocks.githubLink.mockReturnValue(new Promise(() => {}));
      const user = await openPicker();

      await user.click(screen.getByRole("combobox"));
      await user.click(screen.getByRole("option", { name: /acme\/api/ }));
      const submit = within(screen.getByRole("dialog")).getByRole("button", {
        name: "Link repository",
      });
      await user.click(submit);
      await user.click(submit);

      expect(submit).toHaveAttribute("aria-disabled", "true");
      expect(submit).not.toBeDisabled();
      expect(trpcMocks.githubLink).toHaveBeenCalledTimes(1);
    });

    it("names the picker with its label and, once picked, the repository", async () => {
      const user = await openPicker();

      await user.click(screen.getByRole("combobox"));
      await user.click(screen.getByRole("option", { name: /acme\/api/ }));

      // Its name is the label then its own text (the repository picked): the standard
      // self-reference pattern, which browsers resolve but jsdom's name computation doesn't.
      const picker = screen.getByRole("combobox");
      const [labelId, selfId] = picker
        .getAttribute("aria-labelledby")!
        .split(" ");
      expect(selfId).toBe(picker.id);
      expect(document.getElementById(labelId)).toHaveTextContent("Repository");
      expect(picker).toHaveTextContent("acme/api · private");
    });

    it("explains a missing pick next to the picker and moves focus to it", async () => {
      const user = await openPicker();

      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Link repository",
        }),
      );

      const picker = screen.getByRole("combobox");
      expect(picker).toHaveAttribute("aria-invalid", "true");
      expect(picker).toHaveAccessibleDescription("Pick a repository to link.");
      expect(picker).toHaveFocus();
      expect(trpcMocks.githubLink).not.toHaveBeenCalled();
    });

    it("shows the server's reason, e.g. a repo that is already linked", async () => {
      trpcMocks.githubLink.mockRejectedValue(trpcError("github.alreadyLinked"));
      const user = await openPicker();

      await user.click(screen.getByRole("combobox"));
      await user.click(screen.getByRole("option", { name: /acme\/api/ }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Link repository",
        }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "That repository is already linked to this client.",
      );
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("says so when the App is installed on no repository", async () => {
      trpcMocks.githubInstallationRepos.mockReturnValue({
        data: [],
        isPending: false,
      });
      await openPicker();

      expect(screen.getByRole("dialog")).toHaveTextContent(
        "The GitHub App isn't installed on any repository yet.",
      );
    });

    it("shows why the list couldn't load", async () => {
      trpcMocks.githubInstallationRepos.mockReturnValue({
        data: undefined,
        isPending: false,
        error: trpcError("github.requestFailed"),
      });
      await openPicker();

      expect(screen.getByRole("alert")).toHaveTextContent(
        "GitHub didn't answer as expected.",
      );
    });
  });

  describe("unlinking", () => {
    it("asks for confirmation, with the safe choice focused, before unlinking", async () => {
      showStats(STATS_MOCK);
      const user = userEvent.setup();
      render(<GithubPanel clientId="c1" />);

      await user.click(screen.getByRole("button", { name: "Unlink acme/web" }));

      const dialog = screen.getByRole("dialog", { name: "Unlink repository" });
      expect(dialog).toHaveAccessibleDescription(/acme\/web/);
      expect(
        within(dialog).getByRole("button", { name: "Cancel" }),
      ).toHaveFocus();
      expect(trpcMocks.githubUnlink).not.toHaveBeenCalled();

      await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(trpcMocks.githubUnlink).not.toHaveBeenCalled();
      // Cancelling gives focus back to the Unlink button that opened it.
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Unlink acme/web" }),
        ).toHaveFocus(),
      );
    });

    it("unlinks on confirm, refreshes, announces and keeps focus in the list", async () => {
      trpcMocks.githubUnlink.mockResolvedValue({ id: "r1" });
      showStats(STATS_MOCK);
      const user = userEvent.setup();
      render(<GithubPanel clientId="c1" />);

      await user.click(screen.getByRole("button", { name: "Unlink acme/web" }));
      await user.click(
        screen.getByRole("button", { name: "Unlink repository" }),
      );

      await waitFor(() =>
        expect(trpcMocks.githubUnlink).toHaveBeenCalledWith({ id: "r1" }),
      );
      await waitFor(() => expect(trpcMocks.invalidate).toHaveBeenCalled());
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(screen.getByRole("status")).toHaveTextContent(
        "Unlinked acme/web.",
      );
      await waitFor(() =>
        expect(
          screen.getByRole("heading", { name: "Repositories" }),
        ).toHaveFocus(),
      );
    });

    it("keeps the dialog open and shows why an unlink failed", async () => {
      trpcMocks.githubUnlink.mockRejectedValue(trpcError("github.notFound"));
      showStats(STATS_MOCK);
      const user = userEvent.setup();
      render(<GithubPanel clientId="c1" />);

      await user.click(screen.getByRole("button", { name: "Unlink acme/web" }));
      await user.click(
        screen.getByRole("button", { name: "Unlink repository" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "That repository link doesn't exist.",
      );
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Unlink repository" }),
      ).toHaveFocus();
    });

    it("still announces and focuses the heading when closed while it unlinks", async () => {
      let finish: (value: { id: string }) => void = () => undefined;
      trpcMocks.githubUnlink.mockReturnValue(
        new Promise((resolve) => {
          finish = resolve;
        }),
      );
      showStats(STATS_MOCK);
      const user = userEvent.setup();
      render(<GithubPanel clientId="c1" />);

      await user.click(screen.getByRole("button", { name: "Unlink acme/web" }));
      await user.click(
        screen.getByRole("button", { name: "Unlink repository" }),
      );
      await user.click(screen.getByRole("button", { name: "Cancel" }));
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );

      finish({ id: "r1" });

      await waitFor(() =>
        expect(screen.getByRole("status")).toHaveTextContent(
          "Unlinked acme/web.",
        ),
      );
      expect(
        screen.getByRole("heading", { name: "Repositories" }),
      ).toHaveFocus();
    });

    it("keeps the confirm button focusable while it unlinks, and asks once", async () => {
      trpcMocks.githubUnlink.mockReturnValue(new Promise(() => {}));
      showStats(STATS_MOCK);
      const user = userEvent.setup();
      render(<GithubPanel clientId="c1" />);

      await user.click(screen.getByRole("button", { name: "Unlink acme/web" }));
      const confirm = screen.getByRole("button", { name: "Unlink repository" });
      await user.click(confirm);
      await user.click(confirm);

      expect(confirm).toHaveAttribute("aria-disabled", "true");
      expect(confirm).not.toBeDisabled();
      expect(trpcMocks.githubUnlink).toHaveBeenCalledTimes(1);
    });
  });
});
