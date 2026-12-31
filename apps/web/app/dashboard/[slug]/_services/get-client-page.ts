import { notFound } from "next/navigation";
import { getClient } from "./get-client";
import { getPage } from "./get-page";

/**
 * Gets a page through its client's URL, so a page can't be opened under another client's slug.
 *
 * @param slug - The client's slug, from the URL.
 * @param pageId - The page's id, from the URL.
 * @returns The client and the page. Ends the request with a 404 if the page belongs to another client.
 */
export async function getClientPage(slug: string, pageId: string) {
  const [client, page] = await Promise.all([getClient(slug), getPage(pageId)]);
  if (page.clientId !== client.id) notFound();

  return { client, page };
}
