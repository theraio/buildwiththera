"use client";

import { joinPath } from "@thera/contracts/routes";
import { getPortalPath } from "~/app/_utils/get-portal-path";
import { Button } from "~/components/ui";
import { useToast } from "~/hooks/use-toast";
import { COPY_MESSAGES } from "./constants";
import type { CopyPortalLinkProps } from "./types";
import { useOrigin } from "./use-origin";

export default function CopyPortalLink({ slug }: CopyPortalLinkProps) {
  const toast = useToast();
  const origin = useOrigin();
  const portalUrl = joinPath(origin, getPortalPath(slug));

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(portalUrl);
      toast.success(COPY_MESSAGES.copied);
    } catch {
      toast.error(COPY_MESSAGES.failed);
    }
  }

  function handleCopy() {
    void copyLink();
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <code className="min-w-0 break-all rounded-md bg-muted px-2 py-1 text-xs text-foreground">
        {portalUrl}
      </code>
      <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
        Copy portal link
      </Button>
    </div>
  );
}
