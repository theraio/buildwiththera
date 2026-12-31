# How to use the tRPC integration

The tRPC router lives in the API ([`apps/api/src/trpc`](../apps/api/src/trpc)); the web only talks to it through [`widgets/trpc`](../apps/web/widgets/trpc):

- The browser calls this app's same-origin `/api/trpc/*`, which `widgets/trpc/route-handler.ts` forwards to the API's `/trpc/*` (using `API_URL`, never exposed to the browser).
- The web imports only the `AppRouter` **type** (`@thera/api/trpc`), so renaming or reshaping a procedure breaks the web's type-check. Never import runtime code from the API; shared runtime code goes in [`@thera/contracts`](../packages/contracts).
- Plain JSON, no transformer: send dates as ISO strings. Errors carry i18n keys from `@thera/contracts` (`common.internal`, `common.invalidInput`), never stack traces.

**No auth yet.** Every procedure is public and `me.get` returns `{ user: null }` until auth lands.

## Calling a procedure from a Client Component

```tsx
"use client";

import { trpc } from "~/widgets/trpc/client";

export default function HealthCheck() {
  const { data, isLoading } = trpc.health.ping.useQuery();

  if (isLoading) return <p>Loading…</p>;
  return <p>Status: {data?.status}</p>;
}
```

`trpc.<router>.<procedure>.useQuery()`/`.useMutation()` only work inside the `TrpcProvider` mounted in `app/layout.tsx` — every route already has it. For an imperative (non-hook) call — inside an event handler or effect — use `trpc.useUtils().client`, e.g. `await trpc.useUtils().client.health.ping.query()`.

## Adding a new router

1. In `apps/api/src/<name>/`, create `schemas.ts` (zod input/output schemas) and `<name>.ts` exporting `<name>Router`, built with `publicProcedure` and `router` from `../trpc/trpc.ts`.
2. Register it in `apps/api/src/trpc/root-router.ts`.
3. Add a behavior spec next to it, calling the router through `createCallerFactory(appRouter)` with a hand-built context (see `src/trpc/root-router.spec.ts`).
4. Schemas the web also needs at runtime (e.g. form validation) go in `packages/contracts` instead.

The web needs no change: `trpc.<name>.…` is typed from the API's `AppRouter`.

## Checking it by hand

`GET /api/health` on the web returns the API's `{ "status": "ok" }`, and `GET /api/trpc/health.ping` returns the procedure's result, both through the proxy. The API itself answers on `http://localhost:3001` when run with `pnpm dev:api`; in Docker it is only reachable from the web.
