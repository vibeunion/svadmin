# `@svadmin/sveltekit`

SvelteKit 3 router, SSR data loading, and progressive Form Actions integration for `svadmin`.

## Install

```bash
bun add @svadmin/sveltekit @svadmin/core
```

## Entrypoints

- `@svadmin/sveltekit` — `createSvelteKitRouterProvider()` built on `$app/navigation` and `$app/state` with base-path support.
- `@svadmin/sveltekit/ssr` — Server-load prefetch & TanStack Query hydration helpers.
- `@svadmin/sveltekit/server` — Validated SvelteKit Form Actions & TypeBox mutation handlers.

Documentation: https://svadmin.nestjs.cn/providers/sveltekit/

License: MIT
