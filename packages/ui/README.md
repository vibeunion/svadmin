# @svadmin/ui

Svelte 5 admin components built on `shadcn-svelte` composition patterns, semantic design tokens, Tailwind v4 CSS-first theming, and Bits UI primitives.

## CSS Integration (Tailwind v4 CSS-First)

Configure `@tailwindcss/vite` in `vite.config.ts` and import `tailwindcss` followed by `@svadmin/ui/tailwind.css` once in your host entry stylesheet (`src/app.css`):

```css
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
```

`@svadmin/ui/tailwind.css` registers the cascade layers (`@layer theme, base, components, utilities`), dual dark-mode variant (`@custom-variant dark`), semantic `@theme inline` tokens, `@source` scanning paths for `@svadmin/ui` components and `tailwind-variants` recipes, and layered component anatomy (`styles/anatomy.css`).

Theme overrides continue to use public semantic CSS variables (`--primary`, `--background`, `--radius`, and `--sv-*` component tokens); nested theme scopes use `.svadmin-theme`.

### CSS Source of Truth

- `src/tailwind.css` (`dist/tailwind.css`): single published CSS-first entry.
- `src/styles/tokens.css` & `src/styles/component-tokens.css`: DTCG-synchronized semantic and component token declarations.
- `src/styles/base.css`: `@layer base` theme scopes, print/motion/high-contrast rules, and focus accessibility primitives.
- `src/styles/anatomy.css`: `@layer components` complex Pro/OpenUI/overlay anatomy rules that yield cleanly to `@layer utilities` and `cn()` overrides.
- `src/styles/aliases.css`: public `--sv-*` token alias bridge.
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
