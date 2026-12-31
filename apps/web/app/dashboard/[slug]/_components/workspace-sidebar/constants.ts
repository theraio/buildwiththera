/** The title a page gets when created from the sidebar; renamed in the editor. */
export const NEW_PAGE_TITLE = "Untitled";

/** The workspace's fixed sections, as paths under the client's URL. */
export const WORKSPACE_LINKS = [
  { label: "Tasks", path: "tasks" },
  { label: "GitHub", path: "github" },
  { label: "Settings", path: "settings" },
] as const;
