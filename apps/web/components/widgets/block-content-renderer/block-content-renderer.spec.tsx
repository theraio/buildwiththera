import { render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import BlockContentRenderer from "./block-content-renderer";

const text = (value: string, styles: Record<string, boolean> = {}) => ({
  type: "text",
  text: value,
  styles,
});
const block = (
  type: string,
  content: unknown,
  props: Record<string, unknown> = {},
  children: unknown[] = [],
) => ({ type, props, content, children });

function renderBlocks(
  blocks: unknown[],
  resolveFileUrl?: () => Promise<string>,
) {
  return render(
    <BlockContentRenderer
      blocks={blocks}
      resolveFileUrl={resolveFileUrl}
      aria-label="Page content"
    />,
  );
}

describe("BlockContentRenderer", () => {
  it("shifts headings 1 to 3 down to h2 to h4, under the page's own h1", () => {
    renderBlocks([
      block("heading", [text("One")], { level: 1 }),
      block("heading", [text("Two")], { level: 2 }),
      block("heading", [text("Three")], { level: 3 }),
    ]);

    expect(
      screen.getByRole("heading", { level: 2, name: "One" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Two" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 4, name: "Three" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });

  it("groups consecutive list items into one real list, and a paragraph starts a new one", () => {
    renderBlocks([
      block("bulletListItem", [text("a")]),
      block("bulletListItem", [text("b")]),
      block("paragraph", [text("between")]),
      block("bulletListItem", [text("c")]),
      block("numberedListItem", [text("one")]),
      block("numberedListItem", [text("two")]),
    ]);

    const lists = screen.getAllByRole("list");
    expect(lists).toHaveLength(3);
    expect(within(lists[0]).getAllByRole("listitem")).toHaveLength(2);
    expect(within(lists[1]).getAllByRole("listitem")).toHaveLength(1);
    expect(lists[2].tagName).toBe("OL");
    expect(within(lists[2]).getAllByRole("listitem")).toHaveLength(2);
  });

  it("renders a check list as a list, with each item's state as text", () => {
    renderBlocks([
      block("checkListItem", [text("Sign")], { checked: true }),
      block("checkListItem", [text("Pay")], { checked: false }),
    ]);

    const [list] = screen.getAllByRole("list");
    const [done, todo] = within(list).getAllByRole("listitem");
    expect(done).toHaveTextContent("Done: Sign");
    expect(todo).toHaveTextContent("To do: Pay");
  });

  it("nests a list item's children inside it", () => {
    renderBlocks([
      block("bulletListItem", [text("parent")], {}, [
        block("bulletListItem", [text("child")]),
      ]),
    ]);

    const [outer] = screen.getAllByRole("listitem");
    expect(within(outer).getByText("child")).toBeInTheDocument();
    expect(screen.getAllByRole("list")).toHaveLength(2);
  });

  it("applies inline styles", () => {
    const { container } = renderBlocks([
      block("paragraph", [
        text("b", { bold: true }),
        text("i", { italic: true }),
        text("u", { underline: true }),
        text("s", { strike: true }),
        text("c", { code: true }),
      ]),
    ]);

    expect(container.querySelector("strong")).toHaveTextContent("b");
    expect(container.querySelector("em")).toHaveTextContent("i");
    expect(container.querySelector("u")).toHaveTextContent("u");
    expect(container.querySelector("s")).toHaveTextContent("s");
    expect(container.querySelector("code")).toHaveTextContent("c");
  });

  it("links only http, https and mailto, with rel noopener noreferrer", () => {
    renderBlocks([
      block("paragraph", [
        { type: "link", href: "https://thera.test/a", content: [text("web")] },
        { type: "link", href: "mailto:hi@thera.test", content: [text("mail")] },
      ]),
    ]);

    for (const name of ["web", "mail"]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute(
        "rel",
        "noopener noreferrer",
      );
    }
  });

  it.each([
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "/relative/path",
    "//evil.test/x",
    "not a url",
  ])("drops the link but keeps the text for %s", (href) => {
    renderBlocks([
      block("paragraph", [{ type: "link", href, content: [text("click me")] }]),
    ]);

    expect(screen.getByText("click me")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("shows markup in the text as text, never as elements", () => {
    const { container } = renderBlocks([
      block("paragraph", [
        text('<img src=x onerror="alert(1)"><script>alert(1)</script>'),
      ]),
    ]);

    expect(container.querySelector("img, script")).toBeNull();
    expect(container).toHaveTextContent("<script>alert(1)</script>");
  });

  it("renders a quote, a code block and a divider", () => {
    const { container } = renderBlocks([
      block("quote", [text("said")]),
      block("codeBlock", [text("const a = 1;")], { language: "ts" }),
      block("divider", undefined),
    ]);

    expect(container.querySelector("blockquote")).toHaveTextContent("said");
    expect(container.querySelector("pre > code")).toHaveTextContent(
      "const a = 1;",
    );
    expect(screen.getByRole("separator")).toBeInTheDocument();
  });

  it("resolves an uploaded image and uses its caption, else its name, as alt", async () => {
    const resolve = vi.fn().mockResolvedValue("https://s3.test/logo.png");
    renderBlocks(
      [
        block("image", undefined, {
          url: "thera-file:abc",
          caption: "Our logo",
          name: "logo.png",
        }),
        block("image", undefined, {
          url: "https://cdn.test/b.png",
          caption: "",
          name: "b.png",
        }),
      ],
      resolve,
    );

    expect(
      await screen.findByRole("img", { name: "Our logo" }),
    ).toHaveAttribute("src", "https://s3.test/logo.png");
    expect(resolve).toHaveBeenCalledWith("thera-file:abc");
    expect(screen.getByRole("img", { name: "b.png" })).toHaveAttribute(
      "src",
      "https://cdn.test/b.png",
    );
  });

  it("loads no image from a scheme other than http(s)", async () => {
    const resolve = vi.fn().mockResolvedValue("javascript:alert(1)");
    const { container } = renderBlocks(
      [
        block("image", undefined, { url: "javascript:alert(1)", name: "x" }),
        block("image", undefined, { url: "thera-file:evil", name: "y" }),
      ],
      resolve,
    );

    await waitFor(() => expect(resolve).toHaveBeenCalled());
    expect(container.querySelector("img")).toBeNull();
  });

  it("drops the previous file's link while the next one resolves", async () => {
    const resolve = vi
      .fn()
      .mockResolvedValueOnce("https://s3.test/a.png")
      .mockReturnValueOnce(new Promise(() => undefined));
    const imageBlock = (url: string) => [
      block("image", undefined, { url, name: "pic" }),
    ];
    const { rerender } = renderBlocks(imageBlock("thera-file:a"), resolve);
    expect(await screen.findByRole("img", { name: "pic" })).toHaveAttribute(
      "src",
      "https://s3.test/a.png",
    );

    rerender(
      <BlockContentRenderer
        blocks={imageBlock("thera-file:b")}
        resolveFileUrl={resolve}
        aria-label="Page content"
      />,
    );

    await waitFor(() => expect(resolve).toHaveBeenCalledWith("thera-file:b"));
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("treats a block typed after an Object property as plain text, never as a list", () => {
    const { container } = renderBlocks([
      block("constructor", [text("one")]),
      block("toString", [text("two")]),
      block("__proto__", [text("three")]),
    ]);

    expect(container.querySelector("ul, ol, li")).toBeNull();
    for (const value of ["one", "two", "three"]) {
      expect(screen.getByText(value).tagName).toBe("P");
    }
  });

  it("links a file once its URL is ready", async () => {
    const resolve = vi.fn().mockResolvedValue("https://s3.test/contract.pdf");
    renderBlocks(
      [
        block("file", undefined, {
          url: "thera-file:doc",
          name: "contract.pdf",
        }),
      ],
      resolve,
    );

    const link = await screen.findByRole("link", {
      name: "Download contract.pdf",
    });
    expect(link).toHaveAttribute("href", "https://s3.test/contract.pdf");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("shows a file's name without a link when its URL can't be loaded", async () => {
    const resolve = vi.fn().mockRejectedValue(new Error("nope"));
    renderBlocks(
      [
        block("file", undefined, {
          url: "thera-file:doc",
          name: "contract.pdf",
        }),
      ],
      resolve,
    );

    await waitFor(() => expect(resolve).toHaveBeenCalled());
    expect(screen.getByText("contract.pdf")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("renders a table, with its header row as column headers", () => {
    renderBlocks([
      {
        type: "table",
        content: {
          type: "tableContent",
          headerRows: 1,
          rows: [
            { cells: [[text("Item")], [text("Price")]] },
            {
              cells: [
                { type: "tableCell", content: [text("Logo")] },
                { type: "tableCell", content: [text("$10")] },
              ],
            },
          ],
        },
      },
    ]);

    expect(
      screen.getAllByRole("columnheader").map((cell) => cell.textContent),
    ).toEqual(["Item", "Price"]);
    expect(screen.getByRole("cell", { name: "$10" })).toBeInTheDocument();
  });

  it("shows an unknown block's text, and skips what isn't a block", () => {
    const { container } = renderBlocks([
      block("video", [text("a clip")], { url: "https://x.test/v.mp4" }),
      "garbage",
      null,
      { type: 5 },
      block("toggleListItem", [text("hidden text")]),
    ]);

    expect(container).toHaveTextContent("a clip");
    expect(container).toHaveTextContent("hidden text");
    expect(container.querySelector("video")).toBeNull();
  });

  it("names the content for assistive tech", () => {
    renderBlocks([block("paragraph", [text("hello")])]);

    expect(
      screen.getByRole("region", { name: "Page content" }),
    ).toHaveTextContent("hello");
  });
});
