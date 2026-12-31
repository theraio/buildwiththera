import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { ROUTES } from "~/app/_constants/routes";
import { createServerClient } from "~/widgets/trpc";
import {
  isNotFoundError,
  isUnauthorizedError,
} from "../../_utils/is-not-found-error";

/**
 * Gets a page, with its content, for a Server Component. Ends the request for a page that
 * isn't there (404) or a missing session (`/login`).
 *
 * @param id - The page's id, from the URL.
 * @returns The page.
 */
export const getPage = cache(async (id: string) => {
  const trpc = await createServerClient();

  try {
    return await trpc.page.get.query({ id });
  } catch (error) {
    if (isNotFoundError(error)) notFound();
    if (isUnauthorizedError(error)) redirect(ROUTES.LOGIN);
    throw error;
  }
});
