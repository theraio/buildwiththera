import posthog from "posthog-js";
import { DEFAULT_POSTHOG_HOST, PRIVATE_PATH_PREFIXES } from "./constants";
import type { AnalyticsEvent, AnalyticsProperties } from "./types";

/**
 * Whether a path is in an area where nothing may be captured (`/dashboard/**`, `/c/**`).
 *
 * @param pathname - A URL path, e.g. `window.location.pathname`.
 * @returns `true` for the dashboard and the client portal.
 */
export function isPrivatePath(pathname: string): boolean {
  return PRIVATE_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Initializes PostHog for the browser. No-ops when `NEXT_PUBLIC_POSTHOG_KEY`
 * isn't set, so this is safe to call in every environment, including local
 * dev without a key configured. Must run client-side only — call from
 * `instrumentation-client.ts`, never from the server/edge instrumentation
 * entry point. Never starts on a private path (the dashboard, the client
 * portal), and drops any event (pageviews, autocapture, recording snapshots)
 * fired while the browser is on one, e.g. after navigating there from the
 * landing page.
 *
 * @returns void
 */
export function initAnalytics(): void {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key || isPrivatePath(window.location.pathname)) return;

  posthog.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || DEFAULT_POSTHOG_HOST,
    capture_pageview: "history_change",
    person_profiles: "identified_only",
    // By default its extra scripts land before the first <script> in <body> —
    // a React-rendered one (the page's JSON-LD) — and break hydration.
    external_scripts_inject_target: "head",
    before_send: (event) =>
      isPrivatePath(window.location.pathname) ? null : event,
  });
}

/**
 * Reports a product-analytics event to PostHog.
 *
 * @param event - The event name — see {@link AnalyticsEvent}.
 * @param properties - Optional key/value pairs attached to the event.
 * @returns void
 */
export function captureEvent(
  event: AnalyticsEvent,
  properties?: AnalyticsProperties,
): void {
  posthog.capture(event, properties);
}

/**
 * Associates subsequent events with a known user identity.
 *
 * @param id - The user's stable identifier (e.g. a database id).
 * @param properties - Optional user properties to set alongside the identity.
 * @returns void
 */
export function identifyUser(
  id: string,
  properties?: AnalyticsProperties,
): void {
  posthog.identify(id, properties);
}

/**
 * Clears the current user identity, so subsequent events are no longer
 * associated with them. Call on logout.
 *
 * @returns void
 */
export function resetAnalytics(): void {
  posthog.reset();
}
