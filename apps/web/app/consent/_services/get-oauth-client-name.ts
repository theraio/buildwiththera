import { API_PATHS } from "@thera/contracts/routes";
import { cookies } from "next/headers";
import { getApiUrl } from "~/utils/api-proxy";

export const FALLBACK_CLIENT_NAME = "An application";

/**
 * Looks up the name a connector registered with, with the owner's session cookie. Server-only.
 *
 * @param clientId - The `client_id` of the authorization request.
 * @returns The registered name, or a generic one when the client has none or can't be read.
 */
export async function getOAuthClientName(clientId: string): Promise<string> {
  const cookieHeader = (await cookies()).toString();
  const url = `${getApiUrl(`${API_PATHS.auth}/oauth2/public-client`)}?${new URLSearchParams({ client_id: clientId })}`;

  const response = await fetch(url, {
    headers: cookieHeader ? { cookie: cookieHeader } : {},
    cache: "no-store",
  });
  if (!response.ok) return FALLBACK_CLIENT_NAME;

  const client = (await response.json()) as { client_name?: string };
  return client.client_name || FALLBACK_CLIENT_NAME;
}
