import { useSyncExternalStore } from "react";

const subscribe = () => () => undefined;

/**
 * Gives the page's origin (`https://buildwiththera.com`), or `""` while rendering on the server,
 * so a full URL can be shown without a hydration mismatch.
 *
 * @returns The origin.
 */
export function useOrigin(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => "",
  );
}
