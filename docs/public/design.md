# SVAdmin Design System Specification (`design.md`)

## 1. Visual & Architectural Principles
- **CSS-First Single Entry & 7 Package Tailwind v4 Entries**: Import `@import "tailwindcss";` followed by `@import "@svadmin/ui/tailwind.css";` in your root `src/app.css`. Optional companion packages export self-contained `./tailwind.css` entries (`@svadmin/ui-enterprise/tailwind.css`, `@svadmin/ai-elements/tailwind.css`, `@svadmin/surface/tailwind.css`, `@svadmin/editor/tailwind.css`, `@svadmin/flow/tailwind.css`, `@svadmin/dock/tailwind.css`) with tarball-verified `@source` directives and `@layer components` rules. Never stack legacy multi-CSS imports.
- **Zero-`<style>` Pure-Tailwind Closure**: Across the 8 Tailwind CSS v4 component packages (`1,498` `.svelte` components), `1,497` (`99.93%`) ship zero `<style>` blocks (only `NativeCustomizableSelect.svelte` retains a W3C `@supports (appearance: base-select)` `::picker(select)` bridge).
- **3-Tier Perceptual OKLCH Tokens**: All colors derive through `Seed -> Map (1..10 OKLCH ramp) -> Semantic Alias -> 47 Groups / 184 Component Tokens`, supporting composable `default`, `dark` (automatic chroma attenuation + luminance inversion), and `compact` algorithms, `clean-flat` default layout preset, Zero-FOUC storage hydration (`@svadmin/ui/zero-fouc-theme`), nested `<ConfigProvider>` scoping, and W3C DTCG `.tokens.json` bidirectional sync. Never hardcode hex/rgb Tailwind arbitrary classes (`bg-[#...]`) in business views.
- **4 Enterprise Density Tiers**: `mini` (24px control height, high-density trading/inspection toolbars), `small` (28px), `default` (32px), `large` (40px), switchable globally or per nested `<ConfigProvider>`.
- **Container-Query Responsive Surfaces**: Prefer `@container` (`cq-content`) over viewport media queries inside workspace panels, split panes, and drawers so layouts adapt cleanly alongside collapsible sidebars and docked AI copilots.

## 2. Native Web Platform & W3C Open UI Baseline
- **Top-Layer Overlays**: Modals use native `<dialog>` (`showModal()`); popovers, dropdowns, tooltips, and compact form error bubbles use `[popover]` + CSS Anchor Positioning (`anchor-name`, `position-anchor`, `position-try-fallbacks`) with explicit `margin: 0` reset and discrete `@starting-style` transitions.
- **Declarative Invokers & Focusgroups**: Prefer `commandfor` / `command` progressive enhancement (`invoker-commands.ts`) and `use:focusgroup` roving tabindex (`focusgroup.ts`) over ad-hoc keydown boilerplate.
- **Customizable Select**: `NativeCustomizableSelect` enhances `<select>` + `<selectedcontent>` under `@supports (appearance: base-select)` while synchronizing dynamic option state mutations.

## 3. Semantic Slot Anatomy (`data-slot` & `classNames` / `styles`)
- Every component exposes deterministic `data-svadmin-component` and `data-slot` hooks backed by 7 modular `styles/anatomy/*.css` stylesheets (each capped <= 1,600 lines) and typed `classNames` / `styles` slot resolvers:
  1. `actions-and-badges.css` — Buttons, ButtonGroup, Tag, Badge, Ribbon, CopyButton, FloatButton
  2. `inputs-and-dialogs.css` — Input, NumericInput, Form, FormItem, Modal, Drawer, ConfirmDialog, FileUpload
  3. `selection-and-menus.css` — RichSelect, NativeCustomizableSelect, Cascader, TreeSelect, ComboboxField, Menu, ContextMenu
  4. `content-and-metrics.css` — AutoTable, DataTable, VirtualTable, ProCard, ProDescriptions, KpiCard, Statistic
  5. `activity-and-auth.css` — Timeline, Steps, AuditLogViewer, PresenceAvatarGroup, LoginPage, LockScreen
  6. `pickers-and-navigation.css` — DatePicker, DateRangePanel, TimePicker, ColorPicker, Tabs, Breadcrumbs, Pagination
  7. `shell-and-panels.css` — AdminApp, Layout, Sidebar, MultiTabKeepAlive, Splitter, ResizeBox, Tour, Watermark

## 4. Bilingual & Global RTL Readiness
- Built-in plug-and-play locale packs (`@svadmin/ui/locales` & `@svadmin/core/locales`) cover 16 enterprise languages including RTL (`ar-EG`, `he-IL`) using CSS logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `inset-inline-*`, `text-start`, `text-end`).
