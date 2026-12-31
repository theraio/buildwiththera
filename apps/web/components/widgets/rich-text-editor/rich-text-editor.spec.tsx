import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import RichTextEditor from "./rich-text-editor";
import { blocksToMarkdown } from "./utils";

const BLOCKS = [
  {
    type: "heading",
    props: { level: 1 },
    content: [{ type: "text", text: "Kickoff", styles: {} }],
  },
  {
    type: "paragraph",
    content: [{ type: "text", text: "Goals for Q1", styles: { bold: true } }],
  },
  {
    type: "checkListItem",
    props: { checked: true },
    content: [{ type: "text", text: "Sign contract", styles: {} }],
  },
];

describe("RichTextEditor", () => {
  it("renders the saved blocks in an editable, labelled area", async () => {
    render(
      <RichTextEditor
        initialContent={BLOCKS}
        onContentChange={vi.fn()}
        aria-label="Page content"
      />,
    );

    expect(
      await screen.findByRole("heading", { name: "Kickoff" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Goals for Q1")).toBeInTheDocument();
    expect(screen.getByText("Sign contract")).toBeInTheDocument();
    expect(screen.getByLabelText("Page content")).toHaveAttribute(
      "contenteditable",
      "true",
    );
  });

  it("describes the area for assistive tech and keeps it out of analytics", async () => {
    const { container } = render(
      <RichTextEditor
        initialContent={BLOCKS}
        onContentChange={vi.fn()}
        aria-label="Page content"
      />,
    );

    const area = await screen.findByLabelText("Page content");
    expect(area).toHaveAttribute("aria-multiline", "true");
    expect(area).toHaveAccessibleDescription("Press Esc to leave the editor");
    expect(container.querySelector(".bn-root")).toHaveClass("ph-no-capture");
  });

  it("shows the blocks without letting anyone edit them when read only", async () => {
    const onContentChange = vi.fn();
    render(
      <RichTextEditor
        initialContent={BLOCKS}
        onContentChange={onContentChange}
        readOnly
        aria-label="Page content"
      />,
    );

    expect(
      await screen.findByRole("heading", { name: "Kickoff" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Page content")).toHaveAttribute(
      "contenteditable",
      "false",
    );
    expect(screen.queryByText("Press Esc to leave the editor")).toBeNull();
    expect(screen.getByLabelText("Page content")).not.toHaveAttribute(
      "aria-multiline",
    );
    expect(onContentChange).not.toHaveBeenCalled();
  });

  it("starts with a blank paragraph when the page has no content yet", async () => {
    render(
      <RichTextEditor
        initialContent={[]}
        onContentChange={vi.fn()}
        aria-label="Page content"
      />,
    );

    expect(await screen.findByLabelText("Page content")).toBeInTheDocument();
  });
});

describe("blocksToMarkdown", () => {
  it("exports headings, formatting and checklists as Markdown", async () => {
    const markdown = await blocksToMarkdown(BLOCKS);

    expect(markdown).toContain("# Kickoff");
    expect(markdown).toContain("**Goals for Q1**");
    expect(markdown).toMatch(/[-*] \[x\] Sign contract/);
  });
});
