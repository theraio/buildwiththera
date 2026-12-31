import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadMarkdown, getMarkdownFileName } from "./download-markdown";

describe("getMarkdownFileName", () => {
  it("slugs the title", () => {
    expect(getMarkdownFileName("Kickoff Notes")).toBe("kickoff-notes.md");
    expect(getMarkdownFileName("  Contrato: Año 2026!  ")).toBe(
      "contrato-ano-2026.md",
    );
  });

  it("falls back when nothing is left", () => {
    expect(getMarkdownFileName("???")).toBe("page.md");
  });
});

describe("downloadMarkdown", () => {
  afterEach(() => vi.restoreAllMocks());

  it("downloads the text as a named .md file, then frees the object URL", async () => {
    const created: Blob[] = [];
    URL.createObjectURL = vi.fn((blob: Blob | MediaSource) => {
      created.push(blob as Blob);
      return "blob:x";
    });
    URL.revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    downloadMarkdown("notes.md", "# Hi");

    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe("notes.md");
    expect(link.href).toBe("blob:x");
    expect(await created[0].text()).toBe("# Hi");
    expect(created[0].type).toBe("text/markdown;charset=utf-8");
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:x");
  });
});
