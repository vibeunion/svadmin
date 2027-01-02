# Component / Pro parity audit

Status date: 2026-12-12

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

Current snapshot: **56 direct**, **13 alias**, **1 partial**, **0 missing**,
**1 internal** across 71 reference React components.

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
| ConfigProvider | `ConfigProvider` | ✅ | Size, density, direction (`ltr`/`rtl`), `variant` (`ControlVariant`), `themeConfig` (`token`/`components`/`algorithm`), locale, `cssOverrides`, `localeMessages`, and `autoInsertSpaceInButton`. Typed `componentDefaults` supports 35 component keys (`Button`, `Input`, `Select`, `DatePicker`, `Card`, `Badge`, `Alert`, `Modal`, `Drawer`, `Table`, `Form`, `Empty`, `Pagination`, `Tag`, `Tabs`, `Steps`, `Switch`, `Checkbox`, `Radio`, `Slider`, `Transfer`, `Tree`, `TreeSelect`, `Cascader`, `TimePicker`, `ColorPicker`, `Collapse`, `Tooltip`, `Popover`, `Dropdown`, `Upload`, `Mentions`, `Segmented`, `Skeleton`, `Space`); `getPopupContainer` receives the trigger or anchor for overlays. Not reference prop/event compatibility |
| DatePicker | `DatePicker`, `DateRangePicker`, `DateTimePicker` | ✅ | |
| Descriptions | `DescriptionList`, alias `Descriptions` | 🔁 | |
| Divider | `Separator`, alias `Divider` | ✅ | |
| Drawer | `Sheet` namespace, alias `Drawer` | 🔁 | Namespace alias; compound API differs from the reference |
| Dropdown | `DropdownMenu` namespace, alias `Dropdown` | 🔁 | Namespace alias; compound API differs from the reference |
| Empty | `EmptyState`, `LiteEmptyState` | ✅ | Supports `image` / `imageUrl` and custom icon slot |
| Form | `Form` + `FormItem` + `useForm` + `useWatch`, `AutoForm`, `JsonSchemaForm`, `BetaSchemaForm`, `StepsForm` | ✅ | Dual ownership: declarative `Form`/`FormItem`/`ProForm*` + `useWatch`, and schema-first `AutoForm`/`BetaSchemaForm` |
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
| Trigger | `Trigger` | ✅ | High-level popup positioning trigger; internal bits-ui portal seams stay private |
| Typography | `Title`, `Text`, `TypographyEllipsis`, `TypographyText` | ✅ | |
| Upload | `FileUpload`, alias `Upload` | 🔁 | Supports `directory`, `uploadChunk`, `beforeUpload`, and `listType="picture-circle"` |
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
| schema-form adapter | Schema-driven conditional visibility, disable/require reactions, and derived field values | `visibleWhen`/`disabledWhen`/`requiredWhen` (`in`, `notIn`, `gt`/`gte`/`lt`/`lte`, `contains`), `computed` (`diff`, `multiply`, `divide`, `min`, `max`, `avg`), `applySchemaFormComputed` | ✅ adopted | Closed condition & arithmetic derivations plus declarative `layout` (grid, section, steps). Arbitrary expression evaluation and `Form.Item` stay rejected. |
| bundler lazy-load plugin | Preload a module when the user hovers, focuses, or scrolls it into view | `intentPreload` action and `preloadModule` | ✅ adopted | SSR does not call the loader. The inflight budget is two modules; this is not a component import-rewrite plugin. |
| reference design documentation site | Generate a props table, state matrix, and copyable Svelte snippet per registered component | `scripts/component-docs.ts` | ✅ adopted | Built from the existing component registry and design contract. It does not introduce a second documentation runtime. |
| enterprise table workflow kit | Pinned columns, drag column resize, grouped headers, cell span matrix, radio/predicate selection, bar query filter, polling, and actionRef | `AutoTable`, `AutoTableFilterBar`, `list-column-preferences`, `saved-list-views` | ✅ adopted | Keeps table specialization clean (`AutoTable` / `TreeTable` / `VirtualTable` / `GroupedTable`) instead of collapsing every mode into one React-style mega-table. |
| enterprise form and async dependency kit | Horizontal/inline/readonly form layouts, cross-field validation, convertValues/transformValues transforms, and async FormDependency options | `AutoForm`, `JsonSchemaForm`, `AutoFormReadonlyView`, `FormDependency` | ✅ adopted | Schema-first ownership stays intact (no `Form.Item` wrapper); transforms and aborted async dependencies remain deterministic. |
| enterprise admin layout shell | Split/side/top/mix navigation modes, multi-tab bar, sidebar search/accordion/badges/flyout, custom brand hex picker, and JSON config export | `Layout`, `SplitNavigationRail`, `LayoutTabBar`, `ThemeSettingsDrawer`, `AdminApp` | ✅ adopted | Runs natively on Svelte 5 runes and CSS custom properties with zero Less compilation overhead. |
| global config provider and locale packs | Typed componentDefaults (Button/Input/Table/Form/Empty/Pagination), scoped cssOverrides, localeMessages, RTL rules, and @svadmin/core/locales | `ConfigProvider`, `@svadmin/core/locales` (`zh-TW`, `ja-JP`, `ko-KR`) | ✅ adopted | Explicit component props remain highest priority; RTL and scoped token overrides stay within standard CSS cascade. |
| admin CLI scaffolding and local mock workflow | Simple/pro init presets, OpenAPI resource generation (--from-openapi), and built-in CRUD mock server (create-svadmin mock) | `create-svadmin init --preset`, `--from-openapi`, `create-svadmin mock` | ✅ adopted | Generates zero-hallucination defineResource() modules and local REST mock fixtures without external server dependencies. |
| enterprise admin shell tabs, session lock, and async menu | Route tab pinning, LRU eviction, context actions & Keep-Alive refresh, initialPreferences injection, AdminLockController idle/manual lock, and async menuLoader with access filtering + sidebar skeleton | `AdminApp` (`initialPreferences`, `menuLoader`, `enableLockScreen`, `keepAliveTabs`), `LayoutTabBar`, `AdminLockController` | ✅ adopted | Preserves explicit access control filtering via AccessControlProvider while keeping unlocked routes clean. |
| compact control composition and interactive picker/media controls | SpaceCompact unified border/radius/focus merging, ConfigProvider Input defaults, picture-card FileUpload (paste, drag reorder, preview/crop), column TimePicker/TimeRangePicker/DateTimePicker, multiple DatePicker, 2D HSV+Alpha ColorPicker, and ImagePreview flip/reset/wheel/keyboard navigation | `SpaceCompact`, `TimePickerPanel`, `TimeRangePicker`, `DateTimePicker`, `ColorPicker`, `FileUpload`, `ImagePreview` | ✅ adopted | Built with semantic CSS tokens and accessible popovers rather than native-only browser input popups. |
| pro list, rich descriptions, controlled editable grid, light filter, and multi-mode login | ProList (ItemList) grid/selection/expand/pagination/resource binding, ProDescriptions rich formatters + resource inline edit writeback, EditableTable single/multiple row edit + top/bottom creator + drag reorder, AutoTable filterMode="light", sticky FooterToolbar, multi-mode split LoginPage, Schema digitRange/segmented/slider/otp fields, and ModalForm/DrawerForm save-and-continue | `ProList`, `ProDescriptions`, `EditableTable`, `FooterToolbar`, `LoginPage`, `DigitRangeInput`, `ModalForm`, `DrawerForm` | ✅ adopted | Keeps specialized tables split cleanly while completing DataProvider-backed inline edits and schema fields. |
| runtime theme tokens, CLI pro page blocks, and Storybook showcase | Live ThemeSettingsDrawer + ThemeStudioWidget borderRadiusPx (0–8px), fontSizePx (13–16px), grayMode, and highContrast tokens; 19 installable create-svadmin add block templates (all 11 Pro pages aligned); Storybook coverage for primitives, pro data, forms, and shell | `ThemeSettingsDrawer`, `ThemeStudioWidget`, `create-svadmin add block` (19 blocks), Storybook stories | ✅ adopted | All tokens apply dynamically via CSS variables without Sass/Less rebuilds; Pro templates mirror @svadmin/ui exports. |
| route keep-alive pane cache, responsive overflow nav, schema-bound dialogs, and 7-locale RTL i18n | `LayoutKeepAliveViewport` mounted DOM cache with LRU eviction and epoch refresh; `OverflowList` resize-aware collapsed `+N` popover; `ModalForm`/`DrawerForm` `resourceName` SchemaDialogFormBody; `create-svadmin --preset pro` preferences snapshot wiring; `@svadmin/core/locales` (`zh-TW`, `ja-JP`, `ko-KR`, `ar-EG` RTL, `de-DE`, `fr-FR`, `es-ES`) | `LayoutKeepAliveViewport`, `OverflowList`, `SchemaDialogFormBody`, `create-svadmin --preset pro`, `@svadmin/core/locales` | ✅ adopted | Keeps heavy AutoForm instances lazy until modal/drawer activation and keeps RTL locale direction explicit. |
| CheckCardGroup, StatisticCardGroup, Splitter, Masonry, async Mentions, ConfigProvider defaults, and multi-format token export | `CheckCardGroup` single/multi context & `StatisticCardGroup` divider strips; keyboard/collapsible `Splitter`/`SplitterPanel` & responsive `Masonry`; debounced async `MentionsInput` with `autoSize`; `AutoTable` `draggableRows`/`onRowReorder`; expanded `ConfigProvider.componentDefaults`; `exportThemeTokens` (CSS/Tailwind `@theme`/W3C DTCG/JSON) across `ThemeSettingsDrawer` and `ThemeStudioWidget` | `CheckCardGroup`, `StatisticCardGroup`, `Splitter`, `Masonry`, `MentionsInput`, `AutoTable`, `ConfigProvider`, `exportThemeTokens` | ✅ adopted | Exports multi-format design tokens directly from runtime preferences while preserving component-level override precedence. |
| responsive Descriptions breakpoints, draggable DynamicFormList, range hover preview & disabledTime, live docs islands | `ProDescriptions` responsive `{ xs, sm, md, lg, xl }` column breakpoints; `DynamicFormList` HTML5 drag reorder + `inline` variant; `DateRangePanel`/`DateRangeInput` keyboard+mouse hover range preview and `disabledTime`; interactive Svelte 5 Playground islands (`ControlsDemo`, `ProWorkflowDemo`, `ThemeTokensDemo`) + Storybook `LayoutComposition` stories | `ProDescriptions`, `DynamicFormList`, `DateRangePanel`, `docs/.../playground.mdx`, `layout-composition.stories.ts` | ✅ adopted | Responsive descriptions and interactive Svelte demo islands stay zero-dependency and token-driven. |
| sidebar RTL locale sync, async Popconfirm, ImagePreviewGroup, resizable/push Sheets, draggable/fullscreen Dialog | `Sidebar` locale selector with `getLocaleDisplayName` + `<html dir="rtl"|"ltr">` sync; `Popconfirm` i18n confirm/cancel + async loading spinner & error retention; `ImagePreviewGroup` gallery context for `Image preview`; multi-side `Sheet` (`left`/`right`/`top`/`bottom`, drag-resize handle, `push` stack depth); draggable & fullscreenable `Dialog` / `ModalForm` | `Sidebar`, `Popconfirm`, `Image`, `ImagePreviewGroup`, `Sheet`, `Dialog`, `ModalForm` | ✅ adopted | Shared overlay primitives own stacking, resize, fullscreen, and async confirmation without introducing a second modal runtime. |
| chunked/directory FileUpload, year Calendar, paginated Transfer, countUp Statistic, Anchor/Tour, AutoTable cards, ModalStepsForm & ChartContainer tools | `FileUpload` `beforeUpload` hook, `directory` selection, chunked `uploadChunk`, download link & lightbox preview; `Calendar` month/year mode & custom cell/header slots; `Transfer` `pagination`/`filterOption`/`footer`; `Statistic` `countUp` & `formatter`; horizontal `Anchor` + `Tour` `target()`/`cover`; `AutoTable` column reorder + card grid switcher; collapsible `AutoForm` groups; `ModalStepsForm`; `ChartContainer` SVG/CSV export, data table toggle, brush range & ResizeObserver sizing | `FileUpload`, `Calendar`, `Transfer`, `Statistic`, `Anchor`, `Tour`, `AutoTable`, `AutoForm`, `StepsForm`, `ModalStepsForm`, `ChartContainer` | ✅ adopted | High-density controls and wizards stay modular and contract-bound without bloating AutoForm past the module line budget. |
| interactive feedback/data docs islands, Storybook overlay/navigation stories & create-svadmin enterprise/SvelteKit scaffold | Interactive `FeedbackOverlayDemo` & `DataDisplayDemo` embedded in EN/ZH MDX docs; `OverlaysFeedbackStory` & `DataNavigationStory` Storybook suites; `create-svadmin init --preset enterprise --framework sveltekit` with prewired `svelte.config.js`, catch-all routes, `menuLoader`, `keepAliveTabs`, and `enableLockScreen` | `docs/.../feedback.mdx`, `content-components.mdx`, `overlays-feedback.stories.ts`, `data-navigation.stories.ts`, `create-svadmin` | ✅ adopted | Docs demos and Storybook suites run without inline hex/palette utilities while the CLI adds non-destructive SvelteKit SPA routes. |
| runnable SvelteKit SPA scaffold, AutoTable column metadata/tabs, 7-locale sync, NumberInput & ColorPicker gradient, useAdminFeedback, theme JSON/DTCG import, live docs sandbox | `create-svadmin --framework sveltekit` full SPA routes (`+layout.ts`, `[...path]/+page.svelte`, `createSvelteKitRouterProvider`); `AutoTable` `stickyHeader`, `toolbarTabs`, column `align`/`ellipsis`/`copyable`/`tooltip`; complete 7-locale parity; `NumberInput` `controls`/`controlsMode`/`formatter`/`parser`/`prefix`/`suffix`/`stringMode`; `ColorPicker` `mode="gradient"` & `allowModeSwitch`; `useAdminFeedback()` context hook; `importUiPreferencesSnapshot` (JSON/DTCG) & `densityPreset`; real `@svadmin/ui` `LiveUiSandbox` & expanded Storybook suites | `create-svadmin`, `AutoTable`, `NumberInput`, `ColorPicker`, `useAdminFeedback`, `ThemeSettingsDrawer`, `LiveUiSandbox`, `packages/ui/stories/*` | ✅ adopted | Closes SvelteKit runnable scaffolding, Pro table column metadata, numeric/color controls, unified feedback hooks, orthogonal density presets, and live docs/Storybook verification. |
| ConfigProvider ControlVariant, AutoTable multiSort/headerFilter, isolated route errors, CheckboxGroup, local AutoComplete, showCheckedStrategy, 24-grid ProCardGroup, live docs demos, Storybook play() assertions & LiteCheckboxGroup | App-wide `ControlVariant` (`outlined`/`filled`/`borderless`/`underlined`) across 10 form primitives; `AutoTable` `headerFilter`/`multiSort`/`rowClassName`/`onRowClick`/`onRowDoubleClick`; `AdminApp` route-level `ErrorBoundary` isolation (`isolateRouteErrors`) + shell slots (`menuHeader`/`menuFooter`/`headerActions`) + `searchableSidebar`; multi-page `--preset enterprise` starter; `CheckboxGroup` + `checkbox-group` schema mapping + `LiteCheckboxGroup` SSR parity; standalone local `AutoComplete`; `Cascader`/`TreeSelect` `showCheckedStrategy`; 24-grid `ProCardGroup` + `PageContainer` `loading`/`tabBarExtraContent`/`watermark`; `Steps` `percent` ring & `inline` mode; live `@svadmin/ui` docs demos (`client:only="svelte"`) + Storybook `play()` assertions | `ConfigProvider`, `AutoTable`, `AdminApp`, `CheckboxGroup`, `AutoComplete`, `Cascader`, `TreeSelect`, `ProCardGroup`, `PageContainer`, `Steps`, `LiteCheckboxGroup`, `docs/.../demos/*`, `packages/ui/stories/*` | ✅ adopted | Aligns global form surface variants, route error isolation, composable 24-column cards, multi-column table sorting/filtering, standalone autocomplete, live documentation islands, and Storybook interaction testing without adding heavyweight dependencies. |
| request client, initialState, standalone ProTable, primitives depth, 15 charts, 15 locales & CLI blocks | `createRequestClient` (`ErrorShowType`, interceptors, single-flight 401 refresh), `provideInitialState`/`useInitialState`, standalone `AutoTable` `request`/`fieldDefs`/`summaryColumns`/`childrenColumnName`/virtualization, 3-tier density, `App`/`useApp`/`modalConfirm`/`useBreakpoint`, P2 controls (`InputSearch`, `ButtonGroup`, `CardMeta`/`CardGrid`, `DropdownButton`, `CheckableTag`, `DirectoryTree`, `StatisticTimer`, `FloatButtonBackTop`, `RadioItem`, `TypographyParagraph`, `LayoutHeader`/`Sider`/`Content`/`Footer`), 15 chart types in `@svadmin/charts`, 15 extended locales + `he-IL`/`ar-EG` RTL + logical CSS utilities, 14 Pro CLI blocks + `--ssr` + 10 Lite SSR fallbacks | `createRequestClient`, `provideInitialState`, `AutoTable`, `App`, `useApp`, `modalConfirm`, `useBreakpoint`, `@svadmin/charts` (15), `@svadmin/core/locales` (15), `create-svadmin add block` (22) | ✅ adopted | Completes full workflow, visual control, locale/RTL, chart, CLI, and SSR parity with zero brand lock-in or heavy external runtime dependencies. |
| visual design tokens, compound Modal/Drawer/Layout, ProTable/BetaSchemaForm/ProLayout hooks, LayerChart/ECharts parity, SSR request isolation & 17-locale ICU | Exact dark/light surface & border ramps, compound `Modal` (`confirm`/`info`/`useModal`) + declarative `Drawer` + flexbox 24-grid `Row`/`Col`, `AutoTable` optimistic/drag/column-state persistence, `BetaSchemaForm` & `ProLayout` `menuDataRender`/`bgLayoutImgList` hooks, `@svadmin/charts` `ChartTooltipContent` init-context safety + bidirectional brush + RTL axes + `LayerAreaChart`/`LayerBarChart`/`LayerLineChart`/`LayerPieChart` + ECharts 5/6 `oklch` SSR presets, `@svadmin/core` SSR request isolation (`provideThemeScope`/`provideRequestCache`) + 401 re-intercept/progress/ICU plurals, `@svadmin/sveltekit` 3 SSR/Form Actions, OpenAPI 3.1 codegen, and multi-locale Storybook/DevTools | `Modal`, `Drawer`, `LayoutPrimitive`, `AutoTable`, `BetaSchemaForm`, `@svadmin/charts`, `@svadmin/charts/layerchart`, `@svadmin/charts/echarts`, `@svadmin/core`, `@svadmin/sveltekit`, `create-svadmin` | ✅ adopted | Completes R5 visual alignment, enterprise widget parity, multi-engine chart adapters, SSR concurrency safety, and DX toolchain coverage cleanly within bundle budgets. |
| filled-input baseline, component tokens, semantic scale derivation, Pro carded workspace, sliding indicators, vector illustrations & Form useWatch | Default filled form controls (opt-in outlined/borderless/underlined), real CSS consumption across 12 Component Token groups (`COMPONENT_TOKEN_REGISTRY`), full 10-step `deriveSemanticColorScale` for primary/success/warning/danger/info, proportional `compact` algorithm scaling, distinct `dark-sider` active highlight, 14px table body alignment, Pro Carded Workspace (`surfaceStyle="carded"`), GPU sliding `Tabs` ink-bar & `SegmentedControl` thumb, RTL-aware `AutoTable` pin shadows, theme-aware SVG `StatusIllustration` for `EmptyState`/`Result`, and reactive `useWatch` for declarative `Form` | `ConfigProvider`, `COMPONENT_TOKEN_REGISTRY`, `deriveSemanticColorScale`, `ThemeSettingsDrawer`, `Tabs`, `SegmentedControl`, `StatusIllustration`, `EmptyState`, `Result`, `useWatch` | ✅ adopted | Keeps a single unified flat visual language backed by pure CSS custom properties without adding CSS-in-JS or Less runtimes. |
| QueryFilter vertical-split, Sidebar submenu motion, compact Toast bar, dark-carousel LoginTemplate, unified useWatch, picture-circle Upload, Notification progress/stack & modular CSS | `QueryFilter` native `Button` primitives + `actionsLayout="vertical-split"`, `Sidebar` 2px filled search/locale + smooth submenu reveal + compact collapse trigger, compact centered `Toast` bar, `LoginTemplate` `heroTheme="dark-carousel"`, unified useWatch across `Form` & `ProForm`/`QueryFilter`/`AutoForm`, `FileUpload` `listType="picture-circle"`, `Notification` `showProgress` countdown bar & `stack` threshold collapse, `DateRangeInput` `allowEmpty` text-clear enforcement, consolidated `tokens.css`/`base.css` + `component-token-classes.ts`, and interactive per-component docs catalog | `QueryFilter`, `Sidebar`, `Toast`, `LoginTemplate`, `useWatch`, `FileUpload`, `NotificationHost`, `DateRangeInput`, `styles/tokens.css`, `styles/base.css`, `ComponentCatalogDemo` | ✅ adopted | Consolidates component token classes in Tailwind v4 and keeps layered base/component styles in the 3-layer zero-compiler published stylesheet. |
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
| Directory & chunked upload | SPA `FileUpload` (`directory`, `uploadChunk`, `listType="picture-circle"`) and `@svadmin/lite` `LiteDirectoryUpload.svelte` | Directory selection, chunked upload, multiple files, crop/preview, and Lite ZIP fallback | Paths, permissions, server validation, and storage persistence stay host-owned |
| Time zones / business calendars | `DateTimeInput`, `DateRangeInput`, `registerDateAdapter`, `FieldRenderer.dateInput` | Instant values, configured time zone, DST disambiguation, disabled dates, presets, and pluggable date adapters | No workday, schedule, recurrence, or holiday calendar engine. Host rules and server revalidation are required |
| Modal / Drawer / Dropdown | `Dialog`, `Sheet`, `DropdownMenu`; aliases `Modal`, `Drawer`, `Dropdown`; `<App>` + `useApp()` / `modalConfirm`, `DropdownButton` | Overlay, cascading menu, form compositions, and context-scoped imperative `modalConfirm` / `Modal.confirm` | Imperative dialogs run inside `<App>` / `useApp()` or `modalConfirm` rather than unguarded global singleton DOM injection |
| `Form` / `FormItem` | `Form`, `FormItem`, `FormList`, `useForm`, `useWatch`, `AutoForm`, `BetaSchemaForm` | Declarative form items, reactive `useWatch`, schema-first CRUD forms and dependencies | Keep schema-first `AutoForm` for resource CRUD and declarative `Form`/`FormItem` for custom forms; do not mix both owners on one form |
| Portal / Trigger | High-level overlays, `<Trigger>`, and `ConfigProvider.getPopupContainer` | Popup placement, custom anchor trigger, and host container selection | Low-level bits-ui portal seams (`PopupPortal`, `Dialog.Trigger`) remain internal implementation details |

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
| Table | Selection, expandable rows, tree data and virtualization in one table API | `AutoTable` (standalone `request`, `childrenColumnName`, `virtual`, `summaryColumns`) plus specialized `TreeTable`, `VirtualTable`, `GroupedTable`, `EditableTable` | Keep specialized tables composable while `AutoTable` covers standard CRUD + tree/virtual/summary workflows |
| Upload | Drag/drop, directory upload, custom request | `FileUpload` has drag/drop, `directory`, `beforeUpload`, chunked `uploadChunk`, progress, cancel, retry, and `picture-circle` | Server storage validation and persistence remain host-owned |
| Select | Remote search and virtualized option list | `Select` / `RichSelect` plus `ComboboxField` with remote search/virtualization | Prefer `ComboboxField` or `RichSelect` for large remote lists |
| ConfigProvider | Reference defaults cascade into every component's props and events | `componentSize` / `density` / `variant` cascade across controls; `componentDefaults` supports 35 typed component keys; `themeConfig.components` feeds CSS Component Tokens; `cssOverrides`, `localeMessages`, `autoInsertSpaceInButton`, and `getPopupContainer(node)` cascade cleanly | Do not treat `componentDefaults` as an untyped wildcard prop injector for unknown components. Explicit props always win |
| DatePicker | Timezone, recurrence and business calendars | Date/range/time/week/month/quarter/year pickers + `registerDateAdapter` | Keep recurrence and business holiday rules in the host domain layer |
| Modal / Drawer / Dropdown | Compound call shape | `Dialog`/`Sheet`/`DropdownMenu` + `Modal`/`Drawer`/`Dropdown` + `<App>`/`useApp()`/`modalConfirm`/`DropdownButton` | Keep context-scoped controllers instead of global DOM singletons |
| Form | `Form.Item` + `Form.useWatch` | Declarative `Form` / `FormItem` / `FormList` / `useWatch` plus schema-first `AutoForm` / `BetaSchemaForm` | Covered; pick one owner per form surface |
| Portal / Trigger | Public primitives | Exported `<Trigger>` + `ConfigProvider.getPopupContainer`; internal portal seams | Keep low-level bits-ui portal internals private |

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

`componentDefaults` is a strictly typed map keyed by the supported component defaults (unknown keys are rejected, and explicit props always win):

| Map key | Component | Examples |
| --- | --- | --- |
| `Button` | `Button` | `variant`, `size` |
| `Input` | `Input` | `size`, `allowClear` |
| `Table` | `AutoTable` | `density`, `resizableColumns`, `filterMode` |
| `Form` | `AutoForm` | `layout`, `labelAlign`, `scrollToFirstError` |
| `Empty` | `EmptyState` | `title`, `description`, `image`, `imageAlt` |
| `Pagination` | `ListPagination` | `pageSize`, `pageSizeOptions`, `showSummary`, `simple`, `showJumper`, `size` |

Select, Badge, and Tag continue reading `componentSize` and `density`; `cssOverrides` and `localeMessages` cascade to subtree components via `ConfigProvider`. Explicit props continue to win.

## Remaining non-goals

### P2 — not recommended

1. **JSX runtime `Form.Item` call-shape shim.** svadmin provides native Svelte 5 declarative `Form` / `FormItem` / `FormList` / `useWatch` alongside schema-first `AutoForm` / `BetaSchemaForm`; emulating React JSX `Form.Item` static subcomponents is intentionally out of scope.
2. **Low-level internal `Portal` seams as public API.** svadmin exports `<Trigger>` and `ConfigProvider.getPopupContainer` for custom popup anchoring, while internal bits-ui portal plumbing (`PopupPortal`, `Dialog.Trigger` internals) stays private.
3. **Full reference component API compatibility.** Matching capability, interaction, and feedback does not include copying reference React props or event signatures verbatim. Published SVAdmin APIs stay stable.

## What changed in this round

Added compatible aliases: `Comment`, `InputTag`, `List`, `Message`,
`Notification`, `Radio`, `Split`, `VerificationCode`, plus namespace aliases
`Modal`, `Drawer` and `Dropdown`. Existing aliases `Descriptions`, `InputNumber`,
`Mentions`, `message` and `Upload` remain.

The alias identities are covered by `packages/ui/src/public-alias-exports.test.ts`.
