"use client";

import { useContext } from "react";
import { PageTitleContext } from "../_contexts/page-title";

/** Reads and updates the live page title shared by the heading, the document title and the editor. */
export function usePageTitle() {
  return useContext(PageTitleContext);
}
