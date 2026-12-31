import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { ROUTES } from "~/app/_constants/routes";
import { createServerClient } from "~/widgets/trpc";
import {
  isNotFoundError,
  isUnauthorizedError,
} from "../../_utils/is-not-found-error";

/**
 * Gets a client by slug for a Server Component, once per request however many layouts and
 * pages ask. Ends the request for a slug nobody has (404) or a missing session (`/login`).
 *
 * @param slug - The client's slug, from the URL.
 * @returns The client.
 */
export const getClient = cache(async (slug: string) => {
  const trpc = await createServerClient();

  try {
    return await trpc.client.get.query({ slug });
  } catch (error) {
    if (isNotFoundError(error)) notFound();
    if (isUnauthorizedError(error)) redirect(ROUTES.LOGIN);
    throw error;
  }
});
