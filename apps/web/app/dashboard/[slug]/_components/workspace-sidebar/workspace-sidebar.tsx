"use client";

import { joinPath } from "@thera/contracts/routes";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  Avatar,
  Button,
  Combobox,
  ConditionalContainer,
} from "~/components/ui";
import { PlusIcon } from "~/components/icons";
import NavLink, {
  SIDEBAR_LINK_CLASS,
} from "~/app/dashboard/_components/nav-link";
import ClientStatusBadge from "~/app/dashboard/_components/client-status-badge";
import { getInitials } from "~/app/dashboard/_utils/get-initials";
import { getPagePath, getWorkspacePath } from "~/app/dashboard/_utils/paths";
import { useToast } from "~/hooks/use-toast";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { buildPageTree, getAncestorIds } from "../../_utils/build-page-tree";
import PageTree from "../page-tree";
import PageTreeSkeleton from "../page-tree-skeleton";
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
  const { data: clients } = trpc.client.list.useQuery();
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

  function handleSwitchClient(nextSlug: string | null) {
    if (nextSlug && nextSlug !== slug) router.push(getWorkspacePath(nextSlug));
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
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <span id="workspace-client-switcher" className="sr-only">
            Switch client
          </span>
          <Combobox
            aria-labelledby="workspace-client-switcher"
            value={slug}
            onValueChange={handleSwitchClient}
            options={(clients ?? [client]).map(({ slug: value, name }) => ({
              value,
              label: name,
            }))}
            searchPlaceholder="Search clients"
            emptyMessage="No clients found"
            className="h-auto w-full border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold"
          />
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
                className={SIDEBAR_LINK_CLASS}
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
          <PageTreeSkeleton />
        </ConditionalContainer>
      </section>
    </nav>
  );
}
