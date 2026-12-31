import { RESERVED_SLUGS } from "@thera/contracts/clients";
import { like, or, eq } from "drizzle-orm";
import type { Database } from "../db/client.ts";
import { client } from "../db/schemas/client.ts";
import { FALLBACK_SLUG, MAX_SLUG_BASE_LENGTH } from "./constants.ts";

/**
 * Turns a name into a slug: lowercase ASCII letters and digits joined by single hyphens
 * ("Café Müller & Co." becomes "cafe-muller-co").
 *
 * @param name - The client's name.
 * @returns The slug, never empty.
 */
export function slugify(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_BASE_LENGTH)
    .replace(/-+$/, "");

  return slug || FALLBACK_SLUG;
}

/**
 * Finds a slug for a new client: the name's own, or the first free (and not reserved) `-2`, `-3`, ... after it.
 *
 * @param db - The Drizzle instance.
 * @param name - The new client's name.
 * @returns A slug no client has right now. A concurrent create can still take it first, which the
 * unique index catches.
 */
export async function getAvailableSlug(
  db: Database,
  name: string,
): Promise<string> {
  const base = slugify(name);
  const rows = await db
    .select({ slug: client.slug })
    .from(client)
    .where(or(eq(client.slug, base), like(client.slug, `${base}-%`)));
  // Reserved slugs count as taken, so a client named "Tasks" gets `tasks-2`.
  const taken = new Set([...rows.map((row) => row.slug), ...RESERVED_SLUGS]);

  if (!taken.has(base)) return base;
  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) suffix++;
  return `${base}-${suffix}`;
}
