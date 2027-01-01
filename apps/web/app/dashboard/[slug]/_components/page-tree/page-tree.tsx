"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  FileTextIcon,
} from "~/components/icons";
import { ConditionalContainer } from "~/components/ui";
import { cn } from "~/utils/cn";
import { FOCUS_RING_INSET } from "~/utils/focus-ring";
import { getPagePath } from "../../../_utils/paths";
import type { PageTreeNode } from "../../_types/page-tree";
import type { PageTreeProps } from "./types";

export default function PageTree({
  slug,
  nodes,
  activePageId,
  activeAncestorIds = [],
}: PageTreeProps) {
  const [expandedIds, setExpandedIds] = useState(
    () => new Set(activeAncestorIds),
  );
  // Opens down to the page each time the viewed page changes, keeping what the user opened.
  const [syncedPageId, setSyncedPageId] = useState(activePageId);
  if (syncedPageId !== activePageId) {
    setSyncedPageId(activePageId);
    setExpandedIds((current) => new Set([...current, ...activeAncestorIds]));
  }

  function toggle(id: string) {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  function renderNodes(list: PageTreeNode[], depth: number) {
    return (
      <ul className="flex flex-col gap-0.5">
        {list.map((node) => {
          const hasChildren = node.children.length > 0;
          const isExpanded = expandedIds.has(node.id);
          const isActive = node.id === activePageId;
          const childrenId = `page-tree-${node.id}`;

          return (
            <li key={node.id}>
              <div
                className={cn(
                  "flex items-center rounded-lg text-sm transition-colors",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-accent-foreground",
                )}
                style={{
                  paddingInlineStart: `calc(var(--spacing) * ${depth * 3})`,
                }}
              >
                <ConditionalContainer conditional={hasChildren}>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={isExpanded ? childrenId : undefined}
                    aria-label={`Toggle ${node.title} subpages`}
                    onClick={() => toggle(node.id)}
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-lg",
                      FOCUS_RING_INSET,
                    )}
                  >
                    <ConditionalContainer conditional={isExpanded}>
                      <ChevronDownIcon className="size-4" />
                    </ConditionalContainer>
                    <ConditionalContainer conditional={!isExpanded}>
                      <ChevronRightIcon className="size-4" />
                    </ConditionalContainer>
                  </button>
                </ConditionalContainer>
                <ConditionalContainer conditional={!hasChildren}>
                  <span aria-hidden className="size-6 shrink-0" />
                </ConditionalContainer>
                <Link
                  href={getPagePath(slug, node.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1.5 pr-2",
                    isActive && "font-medium",
                    FOCUS_RING_INSET,
                  )}
                >
                  <ConditionalContainer conditional={Boolean(node.icon)}>
                    <span aria-hidden>{node.icon}</span>
                  </ConditionalContainer>
                  <ConditionalContainer conditional={!node.icon}>
                    <FileTextIcon className="size-4 shrink-0" />
                  </ConditionalContainer>
                  <span title={node.title} className="truncate">
                    {node.title}
                  </span>
                  <ConditionalContainer conditional={isActive}>
                    <span
                      aria-hidden
                      className="ml-auto size-1.5 shrink-0 rounded-full bg-action shadow-[0_0_8px_1px_var(--color-action)]"
                    />
                  </ConditionalContainer>
                </Link>
              </div>
              <ConditionalContainer conditional={hasChildren && isExpanded}>
                <div id={childrenId}>
                  {renderNodes(node.children, depth + 1)}
                </div>
              </ConditionalContainer>
            </li>
          );
        })}
      </ul>
    );
  }

  return renderNodes(nodes, 0);
}
