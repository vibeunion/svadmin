# Product

## Users

Operators doing repeated administrative work: lists, records, settings, approvals,
audits, and human-in-the-loop AI operations. Developers and coding agents building
those products on `@svadmin/ui`, `@svadmin/core`, `@svadmin/surface`, and
`@svadmin/ai-elements`. Downstream applications consume these published packages
and treat this repository as the authoritative product and design contract.

## Product purpose

svadmin is a headless Svelte 5 admin framework. `@svadmin/ui` and
`@svadmin/ui-enterprise` supply the application shell, settings, Pro tables, Pro
forms, and vertical enterprise workflows. `@svadmin/core` supplies TypeBox 1.x
resource/command/draft contracts, theme ownership, 80 reactive DataProvider/Auth
hooks, controlled IndexedDB browser storage, and W3C WebMCP page-tool bridges.
`@svadmin/surface` and `@svadmin/ai-elements` supply policy-governed generative
dashboards and auditable AI copilot cards. A successful screen is dense,
trustworthy, and repeatable. It is not a marketing page.

## Positioning

The visual language is svadmin (`clean-flat` by default): neutral canvas `#F7F8FA`,
one primary action accent (`#165DFF` light / `#3C7EFF` dark), hairline structure
`#E5E6EB`, 14px CJK-ready typography, and 2px/4px radius, authored on a pure
Tailwind CSS v4 single-entry architecture (`@import "@svadmin/ui/tailwind.css";`)
with 3-tier perceptual OKLCH tokens (47 groups / 184 component tokens) and Bits UI
accessibility primitives. It does not adopt marketing gradients, decorative card
walls, or an Inter-only aesthetic. Named color presets swap the accent without
replacing the neutral operational surface system.

## Capabilities and constraints

- Compose `AdminApp`, `Layout`, `Sidebar`, `AutoTable`, `AutoForm`,
  `PagePattern`, `ConfigurationPage`, `SettingsGroup`, and `SettingsFieldRow`
  before adding bespoke markup, and follow the 4-tier Vibe escape hatch ladder.
- Keep `DataProvider`, `AuthProvider`, `AccessControlProvider`, and TypeBox 1.x
  resource contracts stable; never call unmanaged `fetch()` or `axios` in views.
- Separate safe AI draft prefill (`fill`) from confirmation-gated commits
  (`submit`) across WebMCP page tools, HITL approval cards, and OpenUI surfaces.
- Preserve Zero-FOUC dark/light/system theme hydration, 4 density tiers
  (`mini`/`small`/`default`/`large`), and 16 built-in locales (including RTL).
- `DESIGN.md` wins when a visual instruction conflicts with this file. This
  file wins when a change would turn the product into a different kind of
  interface.
