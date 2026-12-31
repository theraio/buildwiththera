import type { ReactNode } from "react";
import BlockFileLink from "../block-file-link";
import BlockImage from "../block-image";
import { HEADING_TAGS } from "../constants";
import InlineContent from "../inline-content";
import type { Block } from "../types";
import { getPlainText, groupBlocks } from "../utils";
import type { BlockListProps } from "./types";

const asString = (value: unknown): string =>
  typeof value === "string" ? value : "";

export default function BlockList({ blocks, resolveFileUrl }: BlockListProps) {
  /** The children of a block (nested lists, indented text), rendered after it. */
  function renderChildren(block: Block): ReactNode {
    return Array.isArray(block.children) && block.children.length > 0 ? (
      <BlockList blocks={block.children} resolveFileUrl={resolveFileUrl} />
    ) : null;
  }

  function renderTable(block: Block): ReactNode {
    const table = block.content as {
      headerRows?: number;
      rows?: { cells?: unknown[] }[];
    };
    const headerRows =
      typeof table.headerRows === "number" ? table.headerRows : 0;
    const rows = Array.isArray(table.rows) ? table.rows : [];

    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {(Array.isArray(row.cells) ? row.cells : []).map(
                  (cell, cellIndex) => {
                    // A cell is either its inline content or `{ type: "tableCell", content }`.
                    const content =
                      (cell as { content?: unknown } | null)?.content ?? cell;
                    const Cell = rowIndex < headerRows ? "th" : "td";
                    return (
                      <Cell
                        key={cellIndex}
                        {...(Cell === "th" ? { scope: "col" } : {})}
                        className="border border-border px-3 py-2 text-left align-top"
                      >
                        <InlineContent content={content} />
                      </Cell>
                    );
                  },
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  function renderBlock(block: Block): ReactNode {
    const props = block.props ?? {};

    switch (block.type) {
      case "paragraph":
        return (
          <p className="whitespace-pre-wrap">
            <InlineContent content={block.content} />
          </p>
        );
      case "heading": {
        const level = Math.min(Math.max(Number(props.level) || 1, 1), 3);
        const Tag = HEADING_TAGS[level - 1];
        return (
          <Tag
            className={
              level === 1
                ? "text-2xl font-semibold"
                : level === 2
                  ? "text-xl font-semibold"
                  : "text-lg font-semibold"
            }
          >
            <InlineContent content={block.content} />
          </Tag>
        );
      }
      case "quote":
        return (
          <blockquote className="border-l-2 border-border pl-4 text-muted-foreground">
            <InlineContent content={block.content} />
          </blockquote>
        );
      case "codeBlock":
        return (
          <pre className="overflow-x-auto rounded-lg bg-muted p-4 text-sm">
            <code data-language={asString(props.language) || undefined}>
              {getPlainText(block.content)}
            </code>
          </pre>
        );
      case "divider":
        return <hr className="border-border" />;
      case "image": {
        const url = asString(props.url);
        return url ? (
          <BlockImage
            url={url}
            caption={asString(props.caption)}
            name={asString(props.name)}
            resolveFileUrl={resolveFileUrl}
          />
        ) : null;
      }
      case "file": {
        const url = asString(props.url);
        return url ? (
          <BlockFileLink
            url={url}
            name={asString(props.name)}
            resolveFileUrl={resolveFileUrl}
          />
        ) : null;
      }
      case "table":
        return renderTable(block);
      default: {
        // A block this renderer doesn't know (video, audio, toggles, ...): its text, nothing else.
        const text = getPlainText(block.content);
        return text ? <p className="whitespace-pre-wrap">{text}</p> : null;
      }
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {groupBlocks(blocks).map((group, groupIndex) => {
        if (group.list === null) {
          const [block] = group.blocks;
          const rendered = renderBlock(block);
          const children = renderChildren(block);
          if (!rendered && !children) return null;
          return (
            <div key={groupIndex} className="flex flex-col gap-3">
              {rendered}
              {children && <div className="pl-6">{children}</div>}
            </div>
          );
        }

        const items = group.blocks.map((block, index) => {
          const checked =
            group.list === "check" && block.props?.checked === true;
          return (
            <li key={index} className="flex flex-col gap-1">
              <span className="whitespace-pre-wrap">
                {group.list === "check" && (
                  <>
                    {/* Done or not as text for screen readers, a box for everyone else. */}
                    <span aria-hidden>{checked ? "☑ " : "☐ "}</span>
                    <span className="sr-only">
                      {checked ? "Done: " : "To do: "}
                    </span>
                  </>
                )}
                <InlineContent content={block.content} />
              </span>
              {renderChildren(block)}
            </li>
          );
        });

        return group.list === "numbered" ? (
          <ol key={groupIndex} className="list-decimal pl-6">
            {items}
          </ol>
        ) : (
          // role="list": list-style none (the check list) drops the list for some screen readers.
          <ul
            key={groupIndex}
            role="list"
            className={group.list === "check" ? "list-none" : "list-disc pl-6"}
          >
            {items}
          </ul>
        );
      })}
    </div>
  );
}
