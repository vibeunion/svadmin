# `@svadmin/ui`

Pure-Tailwind CSS v4 Svelte 5 enterprise admin component system built on 3-tier perceptual OKLCH tokens (`47` groups / `184` component tokens), `clean-flat` default layout preset, Zero-FOUC storage hydration, W3C Open UI top-layer overlays (`<dialog>`, `[popover]`, CSS Anchor Positioning), and Bits UI accessibility primitives.

Across `726` `.svelte` components in `@svadmin/ui`, `725` ship zero `<style>` blocks (only `NativeCustomizableSelect.svelte` retains a W3C `@supports (appearance: base-select)` `::picker(select)` bridge).

## CSS Integration (Tailwind CSS v4 CSS-First Single Entry)

Configure `@tailwindcss/vite` in `vite.config.ts` and import `tailwindcss` followed by `@svadmin/ui/tailwind.css` once in your root `src/app.css`:

```css
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
```

`@svadmin/ui/tailwind.css` registers cascade layers (`@layer theme, base, components, utilities`), dual dark-mode variant (`@custom-variant dark`), semantic `@theme inline` tokens, tarball-verified `@source` scanning paths, and 7 modular `styles/anatomy/*.css` stylesheets.

## Key Entrypoints

- `@svadmin/ui` — `AdminApp`, `Layout`, `AutoTable`, `AutoForm`, `PagePattern` (covering `ready`, `loading`, `empty`, `filtered-empty`, `error`, and `forbidden` states), `ProList`, `ConfigProvider`, `ConfirmDialogHost`, `ThemeSettingsDrawer`, and 27+ typed field components.
- `@svadmin/ui/pro` — `ProTable`, `TableDropdown`, `ProForm`, `ModalForm`, `DrawerForm`, `StepsForm`, `QueryFilter`, `LightFilter`, and `ProForm*` controls (`ProFormText`, `ProFormSelect`, `ProFormCascader`, `ProFormTreeSelect`, `ProFormOtp` / `ProFormVerificationCode`, `ProFormTags` / `ProFormInputTag`, `ProFormTransfer`, etc.).
- `@svadmin/ui/primitives` — Base controls, dialogs, drawers, popovers, and `confirmDialog()`.
- `@svadmin/ui/theme-algorithm` & `./zero-fouc-theme` — 3-tier OKLCH token derivation (`default`, `dark`, `compact`), W3C DTCG round-trip sync, and Zero-FOUC first-paint hydration.
- `@svadmin/ui/code-editor`, `./json-editor`, `./qr-code`, `./file-browser` — Opt-in ecosystem adapters with dual CJS/ESM interop.

License: MIT
