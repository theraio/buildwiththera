/** The signed-query parameter that lists the names the signature covers. */
const SIGNED_NAMES_PARAM = "ba_param";

/**
 * Builds the `oauth_query` the OAuth provider expects on login and consent requests: the signed
 * authorization parameters Better Auth put on the `/login` or `/consent` URL, and nothing else.
 *
 * @param search - A URL query string, e.g. `window.location.search`.
 * @returns The signed query, or `undefined` when the URL doesn't carry one.
 */
export function getOAuthQuery(search: string): string | undefined {
  const params = new URLSearchParams(search);
  const signedNames = new Set(params.getAll(SIGNED_NAMES_PARAM));
  if (!params.has("sig") || signedNames.size === 0) return undefined;

  const signed = new URLSearchParams();
  for (const [name, value] of params) {
    if (
      name === "sig" ||
      name === SIGNED_NAMES_PARAM ||
      signedNames.has(name)
    ) {
      signed.append(name, value);
    }
  }
  return signed.toString();
}

/**
 * Serializes a page's `searchParams`, keeping repeated values.
 *
 * @param params - A Next.js `searchParams` object.
 * @returns A query string without the leading `?`.
 */
export function toSearchString(
  params: Record<string, string | string[] | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    for (const item of [value ?? []].flat()) search.append(name, item);
  }
  return search.toString();
}
