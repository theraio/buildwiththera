// Error keys the page procedures return as the error's `message`. The web translates them.
export const PAGE_ERRORS = {
  idInvalid: "pages.idInvalid",
  titleInvalid: "pages.titleInvalid",
  iconInvalid: "pages.iconInvalid",
  contentInvalid: "pages.contentInvalid",
  positionInvalid: "pages.positionInvalid",
  notFound: "pages.notFound",
  parentNotFound: "pages.parentNotFound",
  differentClient: "pages.differentClient",
  invalidMove: "pages.invalidMove",
  notShareable: "pages.notShareable",
  templateProtected: "pages.templateProtected",
} as const;

export const PAGE_KINDS = [
  "onboarding",
  "contract",
  "analysis",
  "branding",
  "custom",
] as const;

/** The kinds every client starts with, in order. They can't be deleted. */
export const TEMPLATE_PAGE_KINDS = [
  "onboarding",
  "contract",
  "analysis",
  "branding",
] as const;

/** The kinds the client can see in their portal once shared. Branding and custom pages never are. */
export const SHAREABLE_PAGE_KINDS = [
  "onboarding",
  "contract",
  "analysis",
] as const;

export const MAX_TITLE_LENGTH = 200;

export const MAX_ICON_LENGTH = 32;

/** Largest page `content`, as the length of its serialized JSON (~1 MB for ASCII text). */
export const MAX_CONTENT_LENGTH = 1024 * 1024;

/** Deepest `content` may nest, counting the top-level list as 1 (a block's `children` adds 2). */
export const MAX_CONTENT_DEPTH = 32;
