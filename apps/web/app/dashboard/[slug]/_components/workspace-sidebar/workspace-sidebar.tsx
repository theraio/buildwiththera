"use client";

import { joinPath } from "@thera/contracts/routes";
import { useParams, usePathname, useRouter } from "next/navigation";
import { Avatar, Button, ConditionalContainer } from "~/components/ui";
import { PlusIcon } from "~/components/icons";
import NavLink from "~/app/dashboard/_components/nav-link";
import ClientStatusBadge from "~/app/dashboard/_components/client-status-badge";
import { getInitials } from "~/app/dashboard/_utils/get-initials";
import { getPagePath, getWorkspacePath } from "~/app/dashboard/_utils/paths";
import { useToast } from "~/hooks/use-toast";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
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
  const { data: pages, error } = trpc.page.tree.useQuery(
    { clientId: client?.id ?? "" },
    { enabled: Boolean(client) },
  );

  const createPage = trpc.page.create.useMutation({
    onSuccess: async (created) => {
      await invalidate(trpc.page.tree);
      router.push(getPagePath(slug, created.id));
    },
    onError: (mutationError) =>
      toast.error(getErrorMessage(mutationError.message)),
  });

  if (!client) {
    return (
      <div
        role="status"
        className="flex flex-col gap-2 border-t border-border pt-5"
      >
        <span className="sr-only">Loading workspace</span>
        <div className="h-9 animate-pulse rounded-lg bg-muted" />
        <div className="h-24 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  function handleCreatePage() {
    if (client)
      createPage.mutate({ clientId: client.id, title: NEW_PAGE_TITLE });
  }

  return (
    <nav
      aria-label="Workspace"
      className="flex flex-col gap-5 border-t border-border pt-5"
    >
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
        className="flex flex-col gap-1"
      >
        <div className="flex items-center justify-between px-1">
          <h2
            id="workspace-pages-heading"
            className="text-xs font-semibold text-muted-foreground"
          >
            Pages
          </h2>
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
      </section>
    </nav>
  );
}
