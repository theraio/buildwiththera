export interface BlockListProps {
  blocks: unknown[];
  resolveFileUrl?: (url: string) => Promise<string>;
}
