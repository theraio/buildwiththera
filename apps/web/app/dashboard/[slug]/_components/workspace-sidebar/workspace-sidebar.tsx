"use client";

import { joinPath } from "@thera/contracts/routes";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "~/utils/cn";
import { Avatar, Button, ConditionalContainer } from "~/components/ui";
import { ChevronDownIcon, ChevronLeftIcon, PlusIcon } from "~/components/icons";
import { ROUTES } from "~/app/_constants/routes";
import NavLink from "../../../_components/nav-link";
import { useToast } from "~/hooks/use-toast";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import ClientStatusBadge from "../../../_components/client-status-badge";
import { FOCUS_RING } from "~/utils/focus-ring";
import { getErrorMessage } from "~/utils/error-message";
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
  // Small screens fold the page list away so the open page stays in view.
  const [arePagesOpen, setArePagesOpen] = useState(false);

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

  function handleTogglePages() {
    setArePagesOpen((open) => !open);
  }

  function handleCreatePage() {
    createPage.mutate({ clientId: client.id, title: NEW_PAGE_TITLE });
  }

  return (
    <nav
      aria-label="Workspace"
      className="flex shrink-0 flex-col gap-5 border-b border-border bg-muted/40 p-3 md:sticky md:top-14 md:h-[calc(100dvh-3.5rem)] md:w-64 md:overflow-y-auto md:border-r md:border-b-0"
    >
      <Link
        href={ROUTES.DASHBOARD}
        className={`flex w-fit items-center gap-1 rounded-full py-1 pr-2 pl-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground ${FOCUS_RING}`}
      >
        <ChevronLeftIcon className="size-4" />
        All clients
      </Link>
      <div className="flex items-center gap-3 px-1">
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

      <ul className="flex flex-col gap-0.5">
        {WORKSPACE_LINKS.map(({ label, path, Icon }) => {
          const href = joinPath(getWorkspacePath(slug), path);

          return (
            <li key={path}>
              <NavLink
                href={href}
                active={pathname === href}
                icon={<Icon />}
                className="h-8 rounded-lg px-2"
              >
                {label}
              </NavLink>
            </li>
          );
        })}
      </ul>

      <section
        aria-labelledby="workspace-pages-heading"
        className="flex flex-col gap-1 border-t border-border pt-4"
      >
        <div className="flex items-center justify-between px-1">
          <h2
            id="workspace-pages-heading"
            className="text-xs font-semibold text-muted-foreground max-md:hidden"
          >
            Pages
          </h2>
          <button
            type="button"
            aria-expanded={arePagesOpen}
            aria-controls="workspace-pages"
            onClick={handleTogglePages}
            className={`flex items-center gap-1 rounded-full py-1 text-xs font-semibold text-muted-foreground md:hidden ${FOCUS_RING}`}
          >
            Pages
            <ChevronDownIcon
              className={cn(
                "size-4 transition-transform",
                arePagesOpen && "rotate-180",
              )}
            />
          </button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2"
            disabled={createPage.isPending}
            onClick={handleCreatePage}
          >
            <PlusIcon />
            New page
          </Button>
        </div>
        <div
          id="workspace-pages"
          className={cn(
            "flex-col gap-1",
            arePagesOpen ? "flex" : "hidden md:flex",
          )}
        >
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
                  className="h-7 animate-pulse rounded-lg bg-muted"
                />
              ))}
            </div>
          </ConditionalContainer>
        </div>
      </section>
    </nav>
  );
}
