export interface InlineLinkProps {
  /** The target when it is safe to follow; `null` keeps the text and drops the link. */
  href: string | null;
  content: unknown;
}
