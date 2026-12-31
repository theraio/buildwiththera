import { ROUTES } from "~/app/_constants/routes";

/** PostHog Cloud (US region) ingest host, used when no custom host is configured. */
export const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";

/**
 * Closed vocabulary of product-analytics event names for this app. Empty for
 * now — spar has no established event taxonomy yet. Add entries here as real
 * events emerge, then reference them via `ANALYTICS_EVENTS.<KEY>` instead of
 * a raw string.
 */
export const ANALYTICS_EVENTS = {} as const;

/**
 * Areas where analytics must never capture anything: the owner's dashboard and the client portal
 * hold client content (pages, files, names). Matched as a path segment, so `/dashboard/acme` is
 * covered and `/dashboards` isn't.
 */
export const PRIVATE_PATH_PREFIXES = [ROUTES.DASHBOARD, "/c"] as const;
