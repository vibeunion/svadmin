# Component / Pro parity audit

Status date: 2026-11-29

This audit compares the current `@svadmin/ui` surface with:

- the reference React component catalog;
- the reference Pro React page catalog;
- the svadmin example template gallery and product pages.

The goal is migration compatibility and missing admin capability, not pixel
copying. The default visual style is already represented by the `default` color
preset and the `clean-flat` layout preset. A ✅ here is not pixel acceptance
and it is not a sign-off of the interaction contract. Message, Popconfirm,
Modal, Alert, Input, and Table behavior live in `docs/components/theming.md`.
Mask, hover ramps, and typography live in that same page and in
`packages/ui/src/app.css`.

Parity here means capability, interaction, and feedback on the Svelte 5
boundary. It does not mean reference component API compatibility. Published
SVAdmin props stay as they are: reference `props`, `events`, and `Form.Item`
call shapes are not part of this contract.

Legend: ✅ direct capability · 🔁 compatibility alias · ⚠️ partial or different
API shape · ❌ missing · ➖ internal / not a public contract.

## Component matrix

Current snapshot: **55 direct**, **13 alias**, **1 partial**, **0 missing**,
**2 internal** across 71 reference React components.

| Reference | svadmin surface | Status | Notes |
| --- | --- | --- | --- |
| Affix | `Affix` | ✅ | |
| Alert | `Alert` namespace | ✅ | Compound primitives, closable state |
| Anchor | `Anchor` | ✅ | |
| AutoComplete | `AutoComplete` | ✅ | |
| Avatar | `Avatar` | ✅ | |
| BackTop | `BackTop` | ✅ | |
| Badge | `Badge` | ✅ | |
| Breadcrumb | `Breadcrumb` namespace, `Breadcrumbs` | ✅ | |
| Button | `Button` | ✅ | |
| Calendar | `Calendar` | ✅ | |
| Card | `Card` namespace | ✅ | |
| Carousel | `Carousel` | ✅ | |
| Cascader | `Cascader` | ✅ | |
| Checkbox | `Checkbox` | ✅ | |
| Collapse | `Collapse` | ✅ | aligned expansion behavior |
| ColorPicker | `ColorPicker` | ✅ | |
| Comment | `CommentThread`, alias `Comment` | 🔁 | |
| ConfigProvider | `ConfigProvider` | ✅ | Size, density, direction, and locale. Typed `componentDefaults` is limited to Button, EmptyState, and ListPagination; `getPopupContainer` receives the trigger or anchor for overlays. Not reference prop/event compatibility |
| DatePicker | `DatePicker`, `DateRangePicker`, `DateTimePicker` | ✅ | |
| Descriptions | `DescriptionList`, alias `Descriptions` | 🔁 | |
| Divider | `Separator`, alias `Divider` | ✅ | |
| Drawer | `Sheet` namespace, alias `Drawer` | 🔁 | Namespace alias; compound API differs from the reference |
| Dropdown | `DropdownMenu` namespace, alias `Dropdown` | 🔁 | Namespace alias; compound API differs from the reference |
| Empty | `EmptyState`, `LiteEmptyState` | ✅ | Supports `image` / `imageUrl` and custom icon slot |
| Form | `AutoForm`, `JsonSchemaForm`, `StepForm` | ⚠️ | Schema-first, not `Form.Item` compound API |
| Grid | `Grid`, `GridCell`, `Row`, `Col` | ✅ | |
| Icon | `@lucide/svelte` | ✅ | Ecosystem icon package |
| Image | `Image`, `ImagePreview`, `MediaThumbnail` | ✅ | Fallback and preview states included |
| Input | `Input`, `InputGroup`, `Textarea`, `PasswordInput` | ✅ | `InputGroup` merges leading/trailing affixes onto one hairline border |
| InputNumber | `NumberInput`, alias `InputNumber` | 🔁 | |
| InputTag | `TagsInput`, alias `InputTag` | 🔁 | |
| Layout | `Layout`, `AdminApp` | ✅ | |
| Link | `Link` | ✅ | |
| List | `ItemList`, alias `List` | 🔁 | |
| Mentions | `MentionsInput`, alias `Mentions` | 🔁 | |
| Menu | `Menu` | ✅ | Keyboard and nested menu behavior covered |
| Message | `toast`, `message`, `Message` | 🔁 | Global service, not a component tree |
| Modal | `Dialog` namespace, alias `Modal` | 🔁 | Namespace alias; compound API differs from the reference |
| Notification | `notification`, `Notification`, `NotificationHost` | ✅ | Service, host and four placements. Default duration is 3000ms |
| PageHeader | `PageHeader`, `ContentPageHeader` | ✅ | |
| Pagination | `Pagination`, `ListPagination` | ✅ | |
| Popconfirm | `Popconfirm` | ✅ | |
| Popover | `Popover` namespace | ✅ | |
| Portal | internal portal primitives | ➖ | Not a user-facing contract |
| Progress | `Progress` | ✅ | |
| Radio | `RadioGroup`, alias `Radio` | 🔁 | |
| Rate | `Rate`, `RatingField` | ✅ | |
| ResizeBox | `ResizeBox` | ✅ | |
| Result | `Result`, template `ResultTemplate` | ✅ | Success and error statuses supported |
| Select | `Select`, `SelectField`, `MultiSelectField` | ✅ | Native select heights 24 / 28 / 32 / 36 and a borderless type. Combobox menus reveal about half of the last visible option |
| Skeleton | `Skeleton`, `PageSkeleton` | ✅ | |
| Slider | `Slider`, `RangeSlider` | ✅ | |
| Space | `Space` | ✅ | Official mini / small / medium / large are 4 / 8 / 16 / 24. The 12px `md` size is removed. `lg` stays 16px |
| Spin | `Spin` | ✅ | |
| Statistic | `Statistic`, `StatsCard`, `MetricBlock` | ✅ | |
| Steps | `Steps`, `WorkspaceStageStepper` | ✅ | Connector progress animates between steps; the active node carries a subtle halo |
| Switch | `Switch` | ✅ | Default 40×24, small 28×16. Disabled and loading use fill colors |
| Table | `Table` namespace, `AutoTable`, `GroupedTable`, `TreeTable` | ✅ | `AutoTable` toolbar covers refresh, density, column visibility and an opt-out fullscreen toggle (`showFullscreen`) |
| Tabs | `Tabs`, `EditableTabs`, `StatusTabs` | ✅ | |
| Tag | `Tag`, `LiteTag` | ✅ | Closable, checkable, disabled and compact states |
| Timeline | `Timeline`, `ActivityTimeline` | ✅ | |
| TimePicker | `TimePicker` | ✅ | |
| Tooltip | `Tooltip` namespace | ✅ | |
| Transfer | `Transfer` | ✅ | |
| Tree | `Tree` | ✅ | |
| TreeSelect | `TreeSelect` | ✅ | |
| Trigger | internal trigger primitives | ➖ | Not a user-facing contract |
| Typography | `Title`, `Text`, `TypographyEllipsis`, `TypographyText` | ✅ | |
| Upload | `FileUpload`, alias `Upload` | 🔁 | |
| VerificationCode | `OtpInput`, alias `VerificationCode` | 🔁 | |
| Watermark | `Watermark` | ✅ | |

## Pro page matrix

| Pro page | svadmin route / surface | Status | Notes |
| --- | --- | --- | --- |
| Login | `LoginPage`, `/#/login` | ✅ | |
| Dashboard / Workplace | `/templates/workplace` | ✅ | |
| Dashboard / Monitor | `/templates/monitor` | ✅ | |
| Visualization / Data analysis | `/templates/analysis` | ✅ | Revenue-analysis composition |
| Visualization / Multi-dimension analysis | `/templates/analysis-multi` | ✅ | `MultiDimensionAnalysisTemplate` with dimension switcher and insight rail |
| List / Search table | `/templates/search-table` | ✅ | |
| List / Card | `/templates/card-list` | ✅ | |
| Form / Group | `/templates/group-form` | ✅ | |
| Form / Step | `/templates/step-form` | ✅ | |
| Form / Advanced | `/templates/advanced-form` | ✅ | |
| Form / Schema | `/templates/schema-form` | ⚠️ | `JsonSchemaForm` covers declarative layout, conditional visibility and derived fields; it intentionally does not copy `Form.Item` |
| Profile / Basic | `/templates/profile` | ✅ | Public-profile composition |
| Detail / Basic and advanced | `/templates/basic-detail`, `/templates/advanced-detail` | ✅ | |
| Result / Success | `/templates/result` | ✅ | |
| Result / Error | `/templates/result-error` | ✅ | Failure state with recovery actions |
| Exception / 403 | `/templates/exception` | ✅ | |
| Exception / 404 and 500 | `/templates/exception-404`, `/templates/exception-500` | ✅ | Dedicated routes and E2E coverage |
| User / Info | `/templates/user-info` | ✅ | Rich public-profile sections and activity |
| User / Setting | `/templates/user-settings` | ✅ | Profile, notification and security sections |

## Page composition depth

Route coverage is complete, but Pro pages are richer than a single table or
card grid. The templates now expose optional slots for those sections without
forcing one fixed mock layout.

| Pro page | Pro sections | svadmin slots | Remaining host-owned work |
| --- | --- | --- | --- |
| Workplace | Overview, popular contents, content percentage, shortcuts, carousel, announcement, docs | `metrics`, `primary`, `secondary`, `contentPercentage`, `media`, `shortcuts`, `announcements`, `docs` | Real content-percentage aggregation and carousel assets |
| Monitor | Chat panel, studio, data statistics, studio status, quick operations, studio information | `metrics`, `chart`, `chat`, `activity`, `status`, `quickOperations`, `information` | Live chat transport and telemetry come from the host |
| Search table | Search form, add/upload/download group, table, pagination | `filters`, `bulkActions`, `table`, `pagination`, `footer` | Column settings, export jobs and permission checks |
| Card list | Tabs, search, add card, card grid | `tabs`, `filters`, `addCard`, `items` | Tab-specific queries and add-card mutations |
| Basic detail | Approval steps, current/origin parameters, adjustment history | `steps`, `details`, `summary`, `comparison`, `history` | Parameter diff source and audit writes |
| User settings | Basic info, security, verified identity | `UserSettingsTemplate` with `basic`, `security`, `verification` tabs | Identity-verification provider and document upload |
| User info | Header, projects, news, team | `UserInfoTemplate` with `header`, `projects`, `news`, `team` | News feed and social graph provider |

## Ecosystem matrix

Component and page coverage is not the whole reference ecosystem. This matrix
tracks the engineering layer (theming, icons, CLI materials, schema reactions)
and records the two deliberate non-goals. Each `adopted` / `partial` row is
verified by `scripts/ecosystem-parity.ts`: the evidence file must exist and
still contain the claimed symbol, and `check:parity --check` fails when this
table drifts. Regenerate it with `bun run check:parity`.

<!-- ecosystem-matrix:start -->
| Reference ecosystem | Capability | svadmin surface | Status | Decision |
| --- | --- | --- | --- | --- |
| tone-scale generator, theme editor | Derive a tonal palette from one brand color, emit light/dark tokens, exchange them as data | `generateColorScale`, `deriveColorPreset`, `exportColorThemes`, `importColorThemes` | ✅ adopted | OKLCH scale, DTCG/Figma token import, and a WCAG AA contrast snapshot. No Less variable layer. |
| scaffold CLI, material market | List, install, upgrade, and remove page materials without clobbering local edits | `svadmin add block <name> [--dry-run|--json|--upgrade|--remove]` | ✅ adopted | Shipped registry plus a hash ledger. Dry-run JSON is CI-readable. Conflicting files are never overwritten. |
| framework icon registry | Resolve an icon by name, including sprite sheets and remote SVG templates | `registerIcons`, `registerIconSource`, `Icon` | ✅ adopted | Components stay the default. Sprite sources render server-side `<svg><use>` and stay inside the icon source budget. |
| schema-form adapter | Schema-driven conditional visibility and derived field values | `visibleWhen` combinators, `equalsField`, `computed`, `applySchemaFormComputed` | ⚠️ partial | Closed derivations plus declarative `layout` (grid, section, steps). Expression evaluation and `Form.Item` stay rejected. |
| bundler lazy-load plugin | Preload a module when the user hovers, focuses, or scrolls it into view | `intentPreload` action and `preloadModule` | ✅ adopted | SSR does not call the loader. The inflight budget is two modules; this is not a component import-rewrite plugin. |
| reference design documentation site | Generate a props table, state matrix, and copyable Svelte snippet per registered component | `scripts/component-docs.ts` | ✅ adopted | Built from the existing component registry and design contract. It does not introduce a second documentation runtime. |
| bundler import-rewrite and Less plugins | On-demand component/style imports, Less variable replacement, lazy loading, icon substitution | Not ported | ➖ non-goal | ESM tree-shaking and CSS variables replace import-on-demand and `modifyVars`. `pack:check` and `bundle:check` guard the real risk (exports and bundle shape). |
| mobile component kit | Mobile-first component set with touch gestures | `@svadmin/lite` SSR + responsive table/form layouts | ➖ non-goal | Admin consoles are covered by responsive surfaces and SSR parity. A gesture component library is a separate product with its own accessibility budget. |
<!-- ecosystem-matrix:end -->

## Refine alignment

svadmin follows Refine's split rather than emulating every reference component API:
core owns hooks and provider contracts, while UI components and page
compositions stay in the UI layer.

- `@svadmin/refine-adapter` bridges Refine data, auth, access control,
  notification, live, router and i18n providers.
- Table depth stays split across first-party components instead of one mega
  table API.
- Upload storage, DatePicker timezone rules, Modal/Drawer composition and form
  validation stay with the host or UI layer.
- Trigger/Portal remain internal, matching Refine's UI-kit boundary.

## Boundary map: use these native entry points

This is the short migration map for the five deliberate Arco boundary areas.
Each row names the supported svadmin entry point and the contract that remains
with the host. The map is intentionally separate from the generated component
matrix and API-depth candidates below.

| Area | Native entry point | Covered capability | Explicit boundary |
| --- | --- | --- | --- |
| Directory upload | `@svadmin/lite/components/compatibility/LiteDirectoryUpload.svelte` | Directory selection, multiple files, ZIP fallback | Lite-only; SPA `FileUpload` does not add directory mode. Paths, permissions, server validation, and persistence stay host-owned |
| Time zones / business calendars | `DateTimeInput`, `DateRangeInput`, `FieldRenderer.dateInput` | Instant values, configured time zone, DST disambiguation, disabled dates, presets | No workday, schedule, recurrence, or complex calendar engine. Host rules and server revalidation are required |
| Modal / Drawer / Dropdown | `Dialog`, `Sheet`, `DropdownMenu` plus `Modal` / `Drawer` / `Dropdown` aliases | Overlay and form compositions | Namespace aliases are not Arco compound APIs; do not add `Modal.confirm` or equivalent call-shape shims |
| `Form.Item` | `AutoForm`, `JsonSchemaForm`, `StepForm`, `FormDependency` | Schema-first fields, dependencies, conditional layout and submission lifecycle | `Form.Item` is intentionally not public; keep one schema/form validation owner |
| Portal / Trigger | High-level overlays + `ConfigProvider.getPopupContainer` | Popup placement and host container selection | Portal/Trigger primitives are internal implementation details, not public entry points |

## Classification standard

Lite parity entries follow one published rule set, not per-entry judgement:

- **exact** — the reference capability survives with server HTML and native form
  semantics; only client-only enhancements may be missing (clipboard copy,
  animation, drag handle, popover positioning, optimistic preview) and the data
  contract is unchanged.
- **fallback** — the capability needs client state that changes what is visible or
  computed (virtualization, recursive filter editing, drag with rollback, pivot
  recompute, tree indeterminate selection, canvas/spreadsheet engines, chart
  interaction), so Lite must state its server-owned boundary.
- **spa_only** — meaningless without the client runtime.

Ambiguous entries stay `fallback` until the boundary is proven and recorded.
`scripts/check-parity.ts` enforces this: an `exact` entry may not carry a
" degraded/fallback " strategy, and the generated `packages/lite/PARITY.md`
reprints the rules.

Dashboard-class widgets are the main application of this rule; the accepted
boundary is recorded in
[SSR dashboard-class boundaries](../architecture/ssr-dashboard-boundaries.md).
Field/control mappings follow the
[input-domain rule](../architecture/lite-field-parity-criteria.md): a native control
must match the value domain, otherwise the entry stays `fallback`. Rich content and
remote-search fields follow
[rich content boundaries](../architecture/ssr-rich-content-boundaries.md).
Widget interactivity is deliberately out of SSR scope —
[read-only widget positioning](../architecture/ssr-widget-positioning.md).

## Remaining API-depth candidates

These are behavior or API-shape differences, not missing page families. They are
tracked separately so the route/component coverage remains honest.

| Area | Reference behavior | Current svadmin surface | Next action |
| --- | --- | --- | --- |
| Table | Selection, expandable rows, tree data and virtualization in one table API | Split across `AutoTable`, `TreeTable`, `VirtualTable`, `GroupedTable` | Composition examples now cover flat, grouped, tree and virtual modes; keep the split instead of adding a mega-table |
| Upload | Drag/drop, directory upload, custom request | `FileUpload` has drag/drop, progress, cancel and retry | Directory upload remains host-owned |
| Select | Remote search and virtualized option list | Native `Select` plus `ComboboxField` with remote search/virtualization | Prefer `ComboboxField` for large remote lists |
| ConfigProvider | Reference defaults cascade into every component's props and events | `componentSize` / `density` reach Button, Input, Select, Badge, and Tag. `componentDefaults` is read only by Button (`Button`), EmptyState (`Empty`), and ListPagination (`Pagination`). `getPopupContainer(node)` receives the trigger or anchor for Dropdown, Popover, Dialog, Sheet, and Tooltip | Do not treat `componentDefaults` as a general prop injector. Do not extend it to Input, Select, Badge, or Tag unless that wiring is trivial and tested. Do not claim full reference component API compatibility |
| DatePicker | Timezone, recurrence and business calendars | Date/range/time pickers without timezone ownership | Keep timezone and recurrence in the host domain layer |
| Modal / Drawer / Dropdown | Compound call shape | Namespace aliases to `Dialog`, `Sheet`, `DropdownMenu` | Do not fake the reference compound API |
| Form | `Form.Item` compound validation | Schema-first `AutoForm` / `JsonSchemaForm` | Non-goal: keep one validation owner |
| Portal / Trigger | Public primitives | Internal portal/trigger seams | Non-goal: do not expose implementation details |

## Completed in this round

- Added the generic `Tag` / `LiteTag` primitive with closable, checkable,
  disabled and compact states.
- Added `EmptyState.image` / `imageAlt` and `LiteEmptyState.imageUrl`.
- Added namespace aliases `Modal`, `Drawer` and `Dropdown`.
- Added `/templates/analysis-multi`, `/templates/user-info`,
  `/templates/user-settings`, `/templates/result-error`,
  `/templates/exception-404` and `/templates/exception-500`.
- Added `MultiDimensionAnalysisTemplate` and covered all new routes in E2E.
- Added optional Pro page-depth slots to `WorkplaceTemplate`,
  `MonitorTemplate`, `SearchTableTemplate`, `CardListTemplate` and
  `BasicDetailTemplate`, with gallery demos and E2E assertions.
- Added `UserInfoTemplate` and `UserSettingsTemplate` for the Pro user
  center and tabbed settings compositions.
- Added `contentPercentage`, `chat` and `comparison` slots plus their gallery
  demos and E2E checks.
- Added a SearchTable gallery switcher that demonstrates flat, grouped, tree
  and virtual table composition without changing the public API.
- Added `Alert` closable state and `Notification` top/bottom-left/right
  placement support.
- Added Refine router and i18n provider adapters, completing the Refine-style
  provider bridge without moving UI depth into core.

## Recorded after #630

#630 added app-level defaults (`componentDefaults`, `empty`, `pagination`,
`getPopupContainer`), isolated notification queues per `AdminApp`, and
menu-derived permission checks for custom routes. The popup follow-up keeps
server rendering from throwing when a portal resolves its container, and passes
the trigger or anchor node into `getPopupContainer` for Popover, Dialog, Sheet,
and Tooltip. Dropdown already passed its source node.

`componentDefaults` is not a blanket prop map. Its public type only accepts the
keys that components read today:

| Map key | Component | Examples |
| --- | --- | --- |
| `Button` | `Button` | `variant`, `size` |
| `Empty` | `EmptyState` | `title`, `description`, `image`, `imageAlt` |
| `Pagination` | `ListPagination` | `pageSize`, `pageSizeOptions`, `showSummary`, `simple`, `showJumper` |

Input, Select, Badge, and Tag still read `componentSize` and `density`. They do
not read `componentDefaults`. Explicit props continue to win.

## Remaining non-goals

### P2 — not recommended

1. **`Form.Item` compound parity.** svadmin intentionally uses schema-first
   forms; adding a parallel compound API would fragment validation ownership.
2. **`Trigger` / `Portal` public parity.** These are internal implementation
   seams in bits-ui and should stay out of the public contract.
3. **Full reference component API compatibility.** Matching capability,
   interaction, and feedback does not include copying reference props, events,
   or `Form.Item`. Published SVAdmin APIs stay stable.

## What changed in this round

Added compatible aliases: `Comment`, `InputTag`, `List`, `Message`,
`Notification`, `Radio`, `Split`, `VerificationCode`, plus namespace aliases
`Modal`, `Drawer` and `Dropdown`. Existing aliases `Descriptions`, `InputNumber`,
`Mentions`, `message` and `Upload` remain.

The alias identities are covered by `packages/ui/src/public-alias-exports.test.ts`.
