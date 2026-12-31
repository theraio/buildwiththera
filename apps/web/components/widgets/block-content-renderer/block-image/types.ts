export interface BlockImageProps {
  url: string;
  caption: string;
  name: string;
  resolveFileUrl?: (url: string) => Promise<string>;
}
