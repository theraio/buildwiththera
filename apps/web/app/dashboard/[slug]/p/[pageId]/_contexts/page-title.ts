import { createContext } from "react";
import type { PageTitleContextValue } from "../_types/page-title";

// The default lets the editor render on its own (specs) without a provider.
export const PageTitleContext = createContext<PageTitleContextValue>({
  title: "",
  setTitle: () => {},
});
