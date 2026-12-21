# SVAdmin Design System Specification (`design.md`)

## 1. Visual & Architectural Principles

- **CSS-First Single Entry (Tailwind v4)**: Import exactly one stylesheet entry (`@import "@svadmin/ui/tailwind.css";`, or `@import "@svadmin/ui-enterprise/tailwind.css";` when using enterprise suites). Each package ships self-contained `@source` directives and modular relative `@import` layers verified at tarball pack time.
- **3-Tier Perceptual OKLCH Tokens**: Colors derive algorithmically through `Seed -> Map (1..10 OKLCH perceptual ramp) -> Semantic Alias -> 184 Component Tokens`, supporting composable `default`, `dark` (automatic chroma attenuation + luminance inversion), and `compact` algorithms as well as nested `<ConfigProvider>` sub-tree scoping and W3C DTCG `.tokens.json` bidirectional sync.
- **4 Enterprise Density Tiers**:
  - `mini`: `24px` control height, compact filter bars, inline editable cells, high-density operations desks.
  - `small`: `28px` control height, dense side-panel inspectors and drawers.
  - `default`: `32px` control height, standard B2B desktop workspaces.
  - `large`: `40px` control height, touch-friendly kiosks and executive forms.
- **Container-Query Responsive Surfaces**: Prefer `@container` (`cq-content`) over viewport `@media` breakpoints inside workspace content panels, drawers, and splitters so layouts reflow cleanly alongside collapsible sidebars and docked AI copilots.

## 2. Native Web Platform & W3C Open UI Baseline

- **Top-Layer Overlays**: Modals mount on native `<dialog>` (`showModal()`); popovers, dropdowns, tooltips, and compact form error bubbles use `[popover]` + CSS Anchor Positioning (`anchor-name`, `position-anchor`, `position-try-fallbacks`) with explicit `margin: 0` reset and discrete `@starting-style` transitions (`transition-behavior: allow-discrete` placed after `transition`).
- **Declarative Invokers & Focusgroups**: Interactive triggers progressively enhance W3C Invoker Commands (`commandfor` / `command`) and declarative roving tabindex (`use:focusgroup`) across toolbars, tablists, menus, and 2D grids.
- **Customizable Select**: `NativeCustomizableSelect` enhances `<select>` + `<selectedcontent>` under `@supports (appearance: base-select)` on both `select` and `::picker(select)` while synchronizing dynamic option state mutations.

## 3. Semantic Slot Anatomy (`data-slot` & `classNames` / `styles`)

Every component exposes deterministic `data-svadmin-component` and `data-slot` hooks backed by 7 modular `styles/anatomy/*.css` stylesheets (each capped at 1,600 lines):

1. `actions-and-badges.css` — Buttons, ButtonGroup, Tag, Badge, Ribbon, CopyButton, FloatButton
2. `inputs-and-dialogs.css` — Input, NumericInput, Form, FormItem, Modal, Drawer, ConfirmDialog, FileUpload
3. `selection-and-menus.css` — RichSelect, NativeCustomizableSelect, Cascader, TreeSelect, ComboboxField, Menu, ContextMenu
4. `content-and-metrics.css` — AutoTable, DataTable, VirtualTable, ProCard, ProDescriptions, KpiCard, Statistic
5. `activity-and-auth.css` — Timeline, Steps, AuditLogViewer, PresenceAvatarGroup, LoginPage, LockScreen
6. `pickers-and-navigation.css` — DatePicker, DateRangePanel, TimePicker, ColorPicker, Tabs, Breadcrumbs, Pagination
7. `shell-and-panels.css` — AdminApp, Layout, Sidebar, MultiTabKeepAlive, Splitter, ResizeBox, Tour, Watermark

## 4. Global Localization & RTL

`@svadmin/ui/locales` ships 16 plug-and-play enterprise locale packs (`en`, `zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`, `de-DE`, `fr-FR`, `es-ES`, `pt-BR`, `ru-RU`, `ar-EG` [RTL], `vi-VN`, `th-TH`, `id-ID`, `it-IT`, `tr-TR`). Layout styles use CSS logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `inset-inline-*`, `text-start`, `text-end`).
