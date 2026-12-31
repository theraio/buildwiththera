export interface PageTitleContextValue {
  /** The page's title as the user has it now, not as the server rendered it. */
  title: string;
  setTitle: (title: string) => void;
}
