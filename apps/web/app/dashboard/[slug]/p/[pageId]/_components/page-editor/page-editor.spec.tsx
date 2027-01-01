import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetTrpcMocks,
  trpcError,
  trpcMocks,
} from "~/app/dashboard/_mocks/trpc";
import PageHeading from "../page-heading";
import PageTitleProvider from "../page-title-provider";
import PageEditor from "./page-editor";

const editor = vi.hoisted(() => ({
  blocksToMarkdown: vi.fn(),
  downloadMarkdown: vi.fn(),
}));

vi.mock("~/hooks/use-toast", () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));
vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("~/app/dashboard/_mocks/trpc")).trpcModuleMock,
);
// BlockNote itself is covered by the widget's spec: here a stand-in that "types" on click.
vi.mock("~/components/widgets/rich-text-editor", () => ({
  blocksToMarkdown: editor.blocksToMarkdown,
  LazyRichTextEditor: ({
    initialContent,
    onContentChange,
    "aria-label": label,
  }: {
    initialContent: unknown[];
    onContentChange: (content: unknown[]) => void;
    "aria-label": string;
  }) => (
    <div role="textbox" aria-label={label}>
      {initialContent.length} blocks
      <button
        onClick={() => onContentChange([...initialContent, { id: "new" }])}
      >
        type
      </button>
    </div>
  ),
}));
vi.mock("../../_utils/download-markdown", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../_utils/download-markdown")>()),
  downloadMarkdown: editor.downloadMarkdown,
}));

const PAGE_ID = "9f1b5c3e-0d7a-4c52-8a55-3f5f0a9a1b11";
const PAGE = {
  id: PAGE_ID,
  clientId: "9f1b5c3e-0d7a-4c52-8a55-3f5f0a9a1b12",
  parentId: null,
  kind: "onboarding" as const,
  title: "Kickoff Notes",
  icon: null,
  content: [{ id: "b1" }],
  position: 0,
  shared: false,
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function renderEditor(
  page: Partial<Omit<typeof PAGE, "kind">> & { kind?: string } = {},
) {
  trpcMocks.pageGet.mockReturnValue({ data: { ...PAGE, ...page } });
  trpcMocks.pageUpdate.mockResolvedValue({});
  return render(<PageEditor pageId={PAGE_ID} />);
}

/** Moves past the 1 s autosave delay. */
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("PageEditor", () => {
  beforeEach(() => {
    resetTrpcMocks();
    editor.blocksToMarkdown.mockReset().mockResolvedValue("# Kickoff");
    editor.downloadMarkdown.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("always fetches the page fresh, and shows a placeholder while it loads", () => {
    render(<PageEditor pageId={PAGE_ID} />);

    expect(screen.getByRole("status", { name: "Loading page" })).toBeVisible();
    expect(trpcMocks.pageGet).toHaveBeenCalledWith(
      { id: PAGE_ID },
      expect.objectContaining({ gcTime: 0, staleTime: 0 }),
    );
  });

  it("shows a readable error when the page can't be loaded", () => {
    trpcMocks.pageGet.mockReturnValue({
      data: undefined,
      error: trpcError("pages.notFound"),
    });
    render(<PageEditor pageId={PAGE_ID} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "That page doesn't exist.",
    );
  });

  it("shows the title and content, saved", () => {
    renderEditor();

    expect(screen.getByRole("textbox", { name: "Page title" })).toHaveValue(
      "Kickoff Notes",
    );
    expect(
      screen.getByRole("textbox", { name: "Page content" }),
    ).toHaveTextContent("1 blocks");
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
  });

  it("autosaves the content once, a second after the last edit, announcing only the result", async () => {
    vi.useFakeTimers();
    renderEditor();

    fireEvent.click(screen.getByRole("button", { name: "type" }));

    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    // "Saving…" is on screen but outside the live region, so it isn't announced on every pause.
    expect(screen.getByText("Saving…")).toBeVisible();
    expect(status).not.toHaveTextContent("Saving…");
    expect(status).toBeEmptyDOMElement();
    await wait(999);
    expect(trpcMocks.pageUpdate).not.toHaveBeenCalled();

    await wait(1);

    expect(trpcMocks.pageUpdate).toHaveBeenCalledOnce();
    expect(trpcMocks.pageUpdate).toHaveBeenCalledWith({
      id: PAGE_ID,
      content: [{ id: "b1" }, { id: "new" }],
    });
    await wait(0);
    expect(status).toHaveTextContent("Saved");
    expect(screen.queryByText("Saving…")).not.toBeInTheDocument();
  });

  it("autosaves a renamed title and refreshes the sidebar's tree", async () => {
    vi.useFakeTimers();
    renderEditor();

    fireEvent.change(screen.getByRole("textbox", { name: "Page title" }), {
      target: { value: "Plan" },
    });
    await wait(1000);

    expect(trpcMocks.pageUpdate).toHaveBeenCalledOnce();
    expect(trpcMocks.pageUpdate).toHaveBeenCalledWith({
      id: PAGE_ID,
      title: "Plan",
    });
    await wait(0);
    expect(trpcMocks.invalidate).toHaveBeenCalled();
  });

  it("saves the title at once on Enter, without waiting for the delay", async () => {
    const user = userEvent.setup();
    renderEditor();

    await user.type(
      screen.getByRole("textbox", { name: "Page title" }),
      "!{Enter}",
    );

    await waitFor(() =>
      expect(trpcMocks.pageUpdate).toHaveBeenCalledWith({
        id: PAGE_ID,
        title: "Kickoff Notes!",
      }),
    );
  });

  it("explains a blank title, never saves it, and restores the last good one when the field loses focus", async () => {
    const user = userEvent.setup();
    renderEditor();
    const title = screen.getByRole("textbox", { name: "Page title" });
    expect(title).toHaveAttribute("maxlength", "200");

    await user.clear(title);

    expect(title).toHaveAttribute("aria-invalid", "true");
    expect(title).toHaveAccessibleDescription("Enter a page title.");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a page title.");
    // Not "Saved" while the change can't be saved.
    expect(screen.getByText("Changes not saved")).toBeVisible();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    await user.tab();

    expect(title).toHaveValue("Kickoff Notes");
    expect(title).not.toHaveAttribute("aria-invalid");
    expect(title).not.toHaveAccessibleDescription();
    expect(screen.queryByText("Changes not saved")).not.toBeInTheDocument();
    expect(trpcMocks.pageUpdate).not.toHaveBeenCalled();
  });

  it("keeps the heading and the browser tab in step with the title", async () => {
    vi.useFakeTimers();
    trpcMocks.pageGet.mockReturnValue({ data: PAGE });
    trpcMocks.pageUpdate.mockResolvedValue({});
    render(
      <PageTitleProvider initialTitle="Kickoff Notes" clientName="Acme">
        <PageHeading />
        <PageEditor pageId={PAGE_ID} />
      </PageTitleProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Kickoff Notes",
    );
    expect(document.title).toBe("Kickoff Notes · Acme");

    fireEvent.change(screen.getByRole("textbox", { name: "Page title" }), {
      target: { value: "Plan" },
    });
    await wait(0);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Plan");
    expect(document.title).toBe("Plan · Acme");
  });

  it("keeps the page's title and content out of PostHog", () => {
    const { container } = renderEditor();

    expect(container.firstElementChild).toHaveClass("ph-no-capture");
  });

  it("shows a failed save with a retry that sends the same edits", async () => {
    vi.useFakeTimers();
    renderEditor();
    trpcMocks.pageUpdate.mockRejectedValueOnce(trpcError("common.internal"));

    fireEvent.click(screen.getByRole("button", { name: "type" }));
    await wait(1000);

    const status = screen.getByRole("status");
    await wait(0);
    expect(screen.getByRole("alert")).toHaveTextContent("Error —");
    expect(status).toBeEmptyDOMElement();
    const retry = screen.getByRole("button", { name: "Retry" });
    retry.focus();

    fireEvent.click(retry);
    await wait(0);

    expect(status).toHaveTextContent("Saved");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    // The button is gone, but focus stayed in the status area instead of falling to <body>.
    expect(status.parentElement).toHaveFocus();
    expect(trpcMocks.pageUpdate).toHaveBeenCalledTimes(2);
    expect(trpcMocks.pageUpdate).toHaveBeenLastCalledWith({
      id: PAGE_ID,
      content: [{ id: "b1" }, { id: "new" }],
    });
  });

  it("saves pending edits when the editor goes away", async () => {
    const user = userEvent.setup();
    const { unmount } = renderEditor();

    await user.click(screen.getByRole("button", { name: "type" }));
    unmount();

    await waitFor(() =>
      expect(trpcMocks.pageUpdate).toHaveBeenCalledWith({
        id: PAGE_ID,
        content: [{ id: "b1" }, { id: "new" }],
      }),
    );
  });

  it("asks before the tab closes while an edit is unsaved", async () => {
    const user = userEvent.setup();
    renderEditor();
    const closing = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };

    expect(closing()).toBe(false);
    await user.click(screen.getByRole("button", { name: "type" }));
    expect(closing()).toBe(true);
  });

  describe("Shared toggle", () => {
    it.each(["onboarding", "contract", "analysis"] as const)(
      "is offered on %s pages",
      (kind) => {
        renderEditor({ kind });

        expect(
          screen.getByRole("switch", { name: "Share with client" }),
        ).toBeVisible();
      },
    );

    it.each(["branding", "custom"] as const)(
      "is not offered on %s pages",
      (kind) => {
        renderEditor({ kind });

        expect(
          screen.queryByRole("switch", { name: "Share with client" }),
        ).not.toBeInTheDocument();
      },
    );

    it("shares the page with the client portal and says so", async () => {
      trpcMocks.pageSetShared.mockResolvedValue({ ...PAGE, shared: true });
      const user = userEvent.setup();
      renderEditor();
      const toggle = screen.getByRole("switch", { name: "Share with client" });
      expect(toggle).toHaveAttribute("aria-checked", "false");
      expect(toggle).toHaveAccessibleDescription(/Only you can see this page/);

      await user.click(toggle);

      expect(trpcMocks.pageSetShared).toHaveBeenCalledWith({
        id: PAGE_ID,
        shared: true,
      });
      await waitFor(() =>
        expect(toggle).toHaveAttribute("aria-checked", "true"),
      );
      expect(toggle).toHaveAccessibleDescription(/Visible in their portal/);
    });
  });

  it("keeps the Shared toggle focusable and ignores clicks while its change saves", async () => {
    let finish!: (value: unknown) => void;
    trpcMocks.pageSetShared.mockReturnValue(
      new Promise((resolve) => (finish = resolve)),
    );
    renderEditor();
    const toggle = screen.getByRole("switch", { name: "Share with client" });

    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).toHaveAttribute("aria-busy", "true"));
    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-disabled", "true");
    expect(toggle).not.toBeDisabled();
    expect(trpcMocks.pageSetShared).toHaveBeenCalledOnce();

    await act(async () => finish({ ...PAGE, shared: true }));
    await waitFor(() => expect(toggle).not.toHaveAttribute("aria-busy"));
    expect(toggle).not.toHaveAttribute("aria-disabled");
  });

  it("exports the latest content as a .md file named after the page", async () => {
    const user = userEvent.setup();
    renderEditor();

    await user.click(screen.getByRole("button", { name: "type" }));
    await user.click(screen.getByRole("button", { name: "Export .md" }));

    await waitFor(() =>
      expect(editor.downloadMarkdown).toHaveBeenCalledWith(
        "kickoff-notes.md",
        "# Kickoff",
      ),
    );
    expect(editor.blocksToMarkdown).toHaveBeenCalledWith([
      { id: "b1" },
      { id: "new" },
    ]);
  });
});
