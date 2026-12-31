"use client";

import { joinPath } from "@thera/contracts/routes";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { Avatar, Button, ConditionalContainer } from "~/components/ui";
import { PlusIcon } from "~/components/icons";
import { useToast } from "~/hooks/use-toast";
import { cn } from "~/utils/cn";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import ClientStatusBadge from "../../../_components/client-status-badge";
import { FOCUS_RING_INSET } from "../../../_constants/focus-ring";
import { getErrorMessage } from "../../../_utils/get-error-message";
import { getInitials } from "../../../_utils/get-initials";
import { getPagePath, getWorkspacePath } from "../../../_utils/paths";
import { buildPageTree, getAncestorIds } from "../../_utils/build-page-tree";
import PageTree from "../page-tree";
import { NEW_PAGE_TITLE, WORKSPACE_LINKS } from "./constants";
import type { WorkspaceSidebarProps } from "./types";

export default function WorkspaceSidebar({
  slug,
  initialClient,
}: WorkspaceSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { pageId } = useParams<{ pageId?: string }>();
  const toast = useToast();
  const invalidate = useInvalidate();

  const { data: client } = trpc.client.get.useQuery(
    { slug },
    { initialData: initialClient },
  );
  const { data: pages, error } = trpc.page.tree.useQuery({
    clientId: client.id,
  });

  const createPage = trpc.page.create.useMutation({
    onSuccess: async (created) => {
      await invalidate(trpc.page.tree);
      router.push(getPagePath(slug, created.id));
    },
    onError: (mutationError) =>
      toast.error(getErrorMessage(mutationError.message)),
  });

  return (
    <nav
      aria-label="Workspace"
      className="flex shrink-0 flex-col gap-4 border-b border-border bg-background p-3 md:w-64 md:border-r md:border-b-0"
    >
      <div className="flex items-center gap-3 px-1 pt-1">
        <Avatar
          size="sm"
          fallback={getInitials(client.name)}
          fallbackClassName="bg-secondary text-xs font-semibold text-secondary-foreground"
        />
        <div className="flex min-w-0 flex-col items-start gap-1">
          <span
            title={client.name}
            className="max-w-full truncate text-sm font-semibold text-foreground"
          >
            {client.name}
          </span>
          <ClientStatusBadge status={client.status} />
        </div>
      </div>

      <section
        aria-labelledby="workspace-pages-heading"
        className="flex flex-col gap-1"
      >
        <div className="flex items-center justify-between px-1">
          <h2
            id="workspace-pages-heading"
            className="text-xs font-medium text-muted-foreground"
          >
            Pages
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2"
            disabled={createPage.isPending}
            onClick={() =>
              createPage.mutate({ clientId: client.id, title: NEW_PAGE_TITLE })
            }
          >
            <PlusIcon />
            New page
          </Button>
        </div>
        <ConditionalContainer conditional={Boolean(error)}>
          <p role="alert" className="px-1 text-xs text-foreground">
            {getErrorMessage(error?.message)}
          </p>
        </ConditionalContainer>
        <ConditionalContainer conditional={!error && Boolean(pages)}>
          <PageTree
            slug={slug}
            nodes={buildPageTree(pages ?? [])}
            activePageId={pageId}
            activeAncestorIds={getAncestorIds(pages ?? [], pageId)}
          />
        </ConditionalContainer>
        <ConditionalContainer conditional={!error && !pages}>
          <div role="status" className="flex flex-col gap-1">
            <span className="sr-only">Loading pages</span>
            {[0, 1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-7 animate-pulse rounded-md bg-muted"
              />
            ))}
          </div>
        </ConditionalContainer>
      </section>

      <ul className="flex flex-col gap-0.5 border-t border-border pt-3">
        {WORKSPACE_LINKS.map(({ label, path }) => {
          const href = joinPath(getWorkspacePath(slug), path);
          const isActive = pathname === href;

          return (
            <li key={path}>
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "block rounded-md px-2 py-1 text-sm transition-colors",
                  isActive
                    ? "bg-accent font-medium text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  FOCUS_RING_INSET,
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
