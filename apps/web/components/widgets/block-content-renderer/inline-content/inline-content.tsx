import { Fragment, type ReactNode } from "react";
import { getSafeHref } from "../utils";
import type { InlineContentProps } from "./types";

/** Wraps text in one element per style it carries. */
function applyStyles(text: ReactNode, styles: Record<string, unknown>) {
  let node = text;
  if (styles.code)
    node = (
      <code className="rounded-sm bg-muted px-1 font-mono text-[0.9em]">
        {node}
      </code>
    );
  if (styles.strike) node = <s>{node}</s>;
  if (styles.underline) node = <u>{node}</u>;
  if (styles.italic) node = <em>{node}</em>;
  if (styles.bold) node = <strong>{node}</strong>;
  return node;
}

export default function InlineContent({ content }: InlineContentProps) {
  if (typeof content === "string") return <>{content}</>;
  if (!Array.isArray(content)) return null;

  return (
    <>
      {content.map((run: unknown, index) => {
        if (typeof run !== "object" || run === null) return null;
        const item = run as {
          type?: unknown;
          text?: unknown;
          href?: unknown;
          content?: unknown;
          styles?: Record<string, unknown>;
        };

        if (item.type === "link") {
          const href = getSafeHref(item.href);
          const label = <InlineContent content={item.content} />;
          // An unsafe or relative link keeps its text and loses the link.
          return href ? (
            <a
              key={index}
              href={href}
              rel="noopener noreferrer"
              target="_blank"
              className="underline underline-offset-4"
            >
              {label}
            </a>
          ) : (
            <Fragment key={index}>{label}</Fragment>
          );
        }
        if (typeof item.text === "string") {
          return (
            <Fragment key={index}>
              {applyStyles(item.text, item.styles ?? {})}
            </Fragment>
          );
        }
        return null;
      })}
    </>
  );
}
