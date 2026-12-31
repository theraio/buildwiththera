"use client";

import { useEffect, useMemo, useState } from "react";
import { PageTitleContext } from "../../_contexts/page-title";
import type { PageTitleProviderProps } from "./types";

export default function PageTitleProvider({
  initialTitle,
  clientName,
  children,
}: PageTitleProviderProps) {
  const [title, setTitle] = useState(initialTitle);
  const value = useMemo(() => ({ title, setTitle }), [title]);

  // Keeps the browser tab in step with a rename, in the format the page's metadata uses.
  useEffect(() => {
    document.title = `${title} · ${clientName}`;
  }, [title, clientName]);

  return <PageTitleContext value={value}>{children}</PageTitleContext>;
}
