# `@svadmin/surface` Tailwind CSS v4 & Semantic Styling

`@svadmin/surface` ships `55/55` zero-`<style>` `.svelte` components authored on pure Tailwind CSS v4 semantic utilities and layered CSS variables.

## Standard Host Setup (Tailwind CSS v4)

Import `@svadmin/surface/tailwind.css` after `@svadmin/ui/tailwind.css` in your root `src/app.css`:

```css
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/surface/tailwind.css";
```

`@svadmin/surface/tailwind.css` registers the package's `@source` paths and `@layer components` rules while delegating semantic design tokens (`--background`, `--foreground`, `--primary`, `--border`, `--svadmin-*`) and `design-contract` definitions to `@svadmin/ui`. For non-Tailwind hosts, pre-layered `@svadmin/surface/styles.css`, `@svadmin/surface/layered.css`, and `@svadmin/surface/editor.css` remain exported (using W3C system color keywords `Canvas` / `CanvasText` / `Highlight` with zero hardcoded `#hex` fallbacks).

## Styled Catalog & Security Boundary

To opt into semantic tone variants on base widgets (such as `metric` `tone: "neutral" | "success" | "warning" | "danger" | "info"`), set `spec.catalogVersion = STYLED_SURFACE_CATALOG_VERSION` and pass `styledSurfaceCatalog` to both `validateSurfaceSpec` and `<SurfaceRenderer catalog={styledSurfaceCatalog} />`.

Untrusted specs and AI prompts can only select closed TypeBox enum variants; arbitrary `class`, `style`, raw CSS/HTML, and executable code are rejected fail-closed during schema validation.
