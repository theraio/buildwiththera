export interface BlockFileLinkProps {
  url: string;
  name: string;
  resolveFileUrl?: (url: string) => Promise<string>;
}
