# @svadmin/ui

Svelte 5 admin components built on `shadcn-svelte` composition patterns, semantic design tokens, Tailwind v4 CSS-first theming, and Bits UI primitives.

## CSS Integration (Tailwind v4 CSS-First)

Configure `@tailwindcss/vite` in `vite.config.ts` and import `tailwindcss` followed by `@svadmin/ui/tailwind.css` once in your host entry stylesheet (`src/app.css`):

```css
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
```

`@svadmin/ui/tailwind.css` registers the cascade layers (`@layer theme, base, components, utilities`), dual dark-mode variant (`@custom-variant dark`), semantic `@theme inline` tokens, `@source` scanning paths for `@svadmin/ui` components and `tailwind-variants` recipes, and imports `styles/tokens.css` and `styles/base.css`.

Theme overrides continue to use public semantic CSS variables (`--primary`, `--background`, `--radius`, and `--sv-*` component tokens); nested theme scopes use `.svadmin-theme`.

### CSS Source of Truth

- `src/tailwind.css` (`dist/tailwind.css`): single published CSS-first entry (`@theme inline` semantic tokens and `@theme` keyframes).
- `src/styles/tokens.css`: DTCG-synchronized semantic tokens and `@layer base` compatibility `--sv-*` / `--color-*` alias bridge.
- `src/styles/base.css`: `@layer base` theme scopes, print/motion/high-contrast rules, focus accessibility primitives, and merged `@layer components` anatomy rules that yield cleanly to `@layer utilities` and `cn()` overrides.
- `src/component-token-classes.ts`: typed Tailwind v4 utility bindings for component-scoped CSS variables.
- `src/components.css`: frozen offline Figma snapshot pinned by `design/admin-ui/runtime-source.json` (excluded from npm tarballs).

## Migration from Static CSS (`app.css` / `app.theme.css`)

Legacy `@svadmin/ui/app.css`, `@svadmin/ui/app.theme.css`, chrome sub-entries, and hashed `svadmin-u-*` utility aliases have been removed. Run the automated CLI migration in downstream projects:

```bash
bunx @svadmin/create migrate --write
bunx @svadmin/create doctor
```

## Product Layer

Use the business page layer as the default application API:

- `ListPage`, `CreatePage`, `EditPage`, and `ShowPage` for resource CRUD.
- `PagePattern` for custom list, form, detail, workspace, and dashboard pages with deterministic runtime page states (`ready`, `loading`, `empty`, `filtered-empty`, `error`, `forbidden`).
- `AppShellPage` for hosts bringing their own router.
- `FilterToolbar`, `AutoTable`, `SavedViewsMenu`, `ListPagination`, `ListFooter`, `DataTableShell`, `ScrollableTable`, `CopyButton`, `AutoForm`, `DetailDrawer`, `RowActions`, and `DataState` for recurring enterprise workflows.

## Validation

```bash
bun run build
bun run test
bun run test:css
```
