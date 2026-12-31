# @thera/contracts

Zod schemas, and the types inferred from them, for everything that crosses the API–web boundary and that the web also needs at runtime. Both `@thera/api` and `@thera/web` may import it. Zod is its only dependency, and the code runs unchanged in Node and the browser.

## Layout

One folder per domain under `src/`, each exported as its own entry point (`@thera/contracts/common`, `@thera/contracts/routes`):

```
src/<domain>/
  schemas.ts   # zod schemas
  types.ts     # z.infer<> types
  constants.ts # error keys and limits
  index.ts     # the entry point listed in package.json `exports`
```

A new domain needs a matching `exports` entry in `package.json`. Only create the files a domain needs.

## Rules

- Only schemas both apps need go here; anything used by one app stays in that app.
- Error messages are i18n keys (`"common.internal"`), never English or Spanish text.
- Code style is the API's: erasable TypeScript only, relative imports with `.ts`, named exports.

## How the apps load it

`exports` has three conditions per entry: `development` → `src/` (TypeScript source), `types` → `dist/*.d.ts`, `default` → `dist/*.js`. Dev, tests and type-checks use `src/` (`customConditions: ["development"]`); production builds use `dist/` (`pnpm -r build` builds this package first).
