/**
 * Ecosystem parity matrix for the reference admin-ecosystem capabilities.
 *
 * `docs/components/parity.md` already audits components and Pro pages. This
 * module owns the third layer — build plugins, theming, icons, CLI materials,
 * form reactions, mobile — so ecosystem claims stay evidence-backed instead of
 * drifting into aspirational prose.
 *
 * `check:parity --write` rewrites the delimited block; `--check` fails when the
 * document or the referenced evidence no longer matches.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type EcosystemStatus = 'adopted' | 'partial' | 'non_goal';

export interface EcosystemEvidence {
  /** Repository-relative file that must exist. */
  file: string;
  /** Symbol or marker that must appear in the file. */
  contains: string;
}

export interface EcosystemItem {
  /** Stable id used by the document table. */
  id: string;
  /** Reference ecosystem package or project. */
  counterpart: string;
  /** Capability being compared, not the package API. */
  capability: string;
  /** Where the capability lives in svadmin, or the recorded decision. */
  surface: string;
  status: EcosystemStatus;
  /** Why the status is what it is; required for non-goals. */
  note: string;
  /** Evidence enforced for adopted/partial entries. */
  evidence?: readonly EcosystemEvidence[];
}

export const ECOSYSTEM_MATRIX_START = '<!-- ecosystem-matrix:start -->';
export const ECOSYSTEM_MATRIX_END = '<!-- ecosystem-matrix:end -->';

export const ECOSYSTEM_ITEMS: readonly EcosystemItem[] = [
  {
    id: 'theme-tokens',
    counterpart: 'tone-scale generator, theme editor',
    capability: 'Derive a tonal palette from one brand color, emit light/dark tokens, exchange them as data',
    surface: '`generateColorScale`, `deriveColorPreset`, `exportColorThemes`, `importColorThemes`',
    status: 'adopted',
    note: 'OKLCH scale, DTCG/Figma token import, and a WCAG AA contrast snapshot. No Less variable layer.',
    evidence: [
      { file: 'packages/core/src/color-scale.ts', contains: 'export function deriveColorPreset' },
      { file: 'packages/core/src/theme-dtcg.ts', contains: 'export function parseDtcgTheme' },
      { file: 'scripts/audit-theme-contrast.ts', contains: 'export function snapshotDrift' },
    ],
  },
  {
    id: 'material-cli',
    counterpart: 'scaffold CLI, material market',
    capability: 'List, install, upgrade, and remove page materials without clobbering local edits',
    surface: '`svadmin add block <name> [--dry-run|--json|--upgrade|--remove]`',
    status: 'adopted',
    note: 'Shipped registry plus a hash ledger. Dry-run JSON is CI-readable. Conflicting files are never overwritten.',
    evidence: [
      { file: 'packages/create-svadmin/src/blocks.ts', contains: 'export function planAddBlock' },
      { file: 'packages/create-svadmin/src/add-command.ts', contains: "kind === 'block'" },
      { file: 'packages/create-svadmin/src/blocks.test.ts', contains: 'writeAddBlock' },
    ],
  },
  {
    id: 'icon-registry',
    counterpart: 'framework icon registry',
    capability: 'Resolve an icon by name, including sprite sheets and remote SVG templates',
    surface: '`registerIcons`, `registerIconSource`, `Icon`',
    status: 'adopted',
    note: 'Components stay the default. Sprite sources render server-side `<svg><use>` and stay inside the icon source budget.',
    evidence: [
      { file: 'packages/ui/src/icon-registry.ts', contains: 'registerIconSource(source)' },
      { file: 'packages/ui/src/components/Icon.svelte', contains: '<use href={spriteHref} />' },
      { file: 'packages/ui/src/intent-preload.test.ts', contains: 'icon sprite stay inside the source budget' },
    ],
  },
  {
    id: 'schema-reactions',
    counterpart: 'schema-form adapter',
    capability: 'Schema-driven conditional visibility, disable/require reactions, and derived field values',
    surface:
      '`visibleWhen`/`disabledWhen`/`requiredWhen` (`in`, `notIn`, `gt`/`gte`/`lt`/`lte`, `contains`), `computed` (`diff`, `multiply`, `divide`, `min`, `max`, `avg`), `applySchemaFormComputed`',
    status: 'adopted',
    note: 'Closed condition & arithmetic derivations plus declarative `layout` (grid, section, steps). Arbitrary expression evaluation and `Form.Item` stay rejected.',
    evidence: [
      { file: 'packages/core/src/schema-form.ts', contains: 'export function isSchemaFormNodeDisabled' },
      { file: 'packages/core/src/schema-form.ts', contains: 'export function isSchemaFormNodeRequired' },
      { file: 'packages/core/src/schema-form.ts', contains: 'export function applySchemaFormComputed' },
      { file: 'packages/core/src/schema-form.ts', contains: 'export function resolveSchemaFormLayout' },
      { file: 'packages/ui/src/components/JsonSchemaForm.svelte', contains: 'isSchemaFormNodeDisabled' },
    ],
  },
  {
    id: 'intent-preload',
    counterpart: 'bundler lazy-load plugin',
    capability: 'Preload a module when the user hovers, focuses, or scrolls it into view',
    surface: '`intentPreload` action and `preloadModule`',
    status: 'adopted',
    note: 'SSR does not call the loader. The inflight budget is two modules; this is not a component import-rewrite plugin.',
    evidence: [
      { file: 'packages/ui/src/intent-preload.ts', contains: 'export function intentPreload' },
      { file: 'packages/ui/src/intent-preload.test.ts', contains: 'ssr does not call the loader' },
    ],
  },
  {
    id: 'component-docs',
    counterpart: 'reference design documentation site',
    capability: 'Generate a props table, state matrix, and copyable Svelte snippet per registered component',
    surface: '`scripts/component-docs.ts`',
    status: 'adopted',
    note: 'Built from the existing component registry and design contract. It does not introduce a second documentation runtime.',
    evidence: [
      { file: 'scripts/component-docs.ts', contains: 'export function generateComponentDocs' },
      { file: 'docs/components/generated-registry.md', contains: '<!-- component-docs:start -->' },
    ],
  },
  {
    id: 'pro-table-depth',
    counterpart: 'enterprise table workflow kit',
    capability:
      'Pinned columns, drag column resize, grouped headers, cell span matrix, radio/predicate selection, bar query filter, polling, and actionRef',
    surface: '`AutoTable`, `AutoTableFilterBar`, `list-column-preferences`, `saved-list-views`',
    status: 'adopted',
    note: 'Keeps table specialization clean (`AutoTable` / `TreeTable` / `VirtualTable` / `GroupedTable`) instead of collapsing every mode into one React-style mega-table.',
    evidence: [
      {
        file: 'packages/ui/src/components/auto-table-enhancements.ts',
        contains: 'export function computeCellSpanMatrix',
      },
      { file: 'packages/ui/src/pro/index.ts', contains: 'AutoTableActionRef,' },
    ],
  },
  {
    id: 'pro-form-depth',
    counterpart: 'enterprise form and async dependency kit',
    capability:
      'Horizontal/inline/readonly form layouts, cross-field validation, convertValues/transformValues transforms, and async FormDependency options',
    surface: '`AutoForm`, `JsonSchemaForm`, `AutoFormReadonlyView`, `FormDependency`',
    status: 'adopted',
    note: 'Schema-first ownership stays intact (no `Form.Item` wrapper); transforms and aborted async dependencies remain deterministic.',
    evidence: [
      { file: 'packages/ui/src/components/auto-form-values.ts', contains: 'export function applyTransformValues' },
      {
        file: 'packages/ui/src/components/FormDependency.svelte',
        contains: 'export interface FormDependencyAsyncState',
      },
    ],
  },
  {
    id: 'pro-layout-shell',
    counterpart: 'enterprise admin layout shell',
    capability:
      'Split/side/top/mix navigation modes, multi-tab bar, sidebar search/accordion/badges/flyout, custom brand hex picker, and JSON config export',
    surface: '`Layout`, `SplitNavigationRail`, `LayoutTabBar`, `ThemeSettingsDrawer`, `AdminApp`',
    status: 'adopted',
    note: 'Runs natively on Svelte 5 runes and CSS custom properties with zero Less compilation overhead.',
    evidence: [
      { file: 'packages/ui/src/components/SplitNavigationRail.svelte', contains: 'data-svadmin-split-rail' },
      { file: 'packages/ui/src/components/LayoutTabBar.svelte', contains: 'data-svadmin-layout-tabs' },
    ],
  },
  {
    id: 'config-provider-locales',
    counterpart: 'global config provider and locale packs',
    capability:
      'Typed componentDefaults (Button/Input/Table/Form/Empty/Pagination), scoped cssOverrides, localeMessages, RTL rules, and @svadmin/core/locales',
    surface: '`ConfigProvider`, `@svadmin/core/locales` (`zh-TW`, `ja-JP`, `ko-KR`)',
    status: 'adopted',
    note: 'Explicit component props remain highest priority; RTL and scoped token overrides stay within standard CSS cascade.',
    evidence: [
      { file: 'packages/ui/src/components/component-config.ts', contains: 'readonly Table?:' },
      { file: 'packages/core/src/locales/index.ts', contains: 'export function registerLocalePack' },
    ],
  },
  {
    id: 'cli-mock-openapi',
    counterpart: 'admin CLI scaffolding and local mock workflow',
    capability:
      'Simple/pro init presets, OpenAPI resource generation (--from-openapi), and built-in CRUD mock server (create-svadmin mock)',
    surface: '`create-svadmin init --preset`, `--from-openapi`, `create-svadmin mock`',
    status: 'adopted',
    note: 'Generates zero-hallucination defineResource() modules and local REST mock fixtures without external server dependencies.',
    evidence: [
      { file: 'packages/create-svadmin/src/mock-command.ts', contains: 'export async function createMockServer' },
      { file: 'packages/create-svadmin/src/init-arguments.ts', contains: "'pro'," },
    ],
  },
  {
    id: 'shell-keepalive-lock',
    counterpart: 'enterprise admin shell tabs, session lock, and async menu',
    capability:
      'Route tab pinning, LRU eviction, context actions & Keep-Alive refresh, initialPreferences injection, AdminLockController idle/manual lock, and async menuLoader with access filtering + sidebar skeleton',
    surface:
      '`AdminApp` (`initialPreferences`, `menuLoader`, `enableLockScreen`, `keepAliveTabs`), `LayoutTabBar`, `AdminLockController`',
    status: 'adopted',
    note: 'Preserves explicit access control filtering via AccessControlProvider while keeping unlocked routes clean.',
    evidence: [
      { file: 'packages/ui/src/components/AdminLockController.svelte', contains: 'useSessionTimeout' },
      {
        file: 'packages/ui/src/components/admin-menu-loader.ts',
        contains: 'export async function filterAccessibleMenuTree',
      },
    ],
  },
  {
    id: 'rich-picker-upload',
    counterpart: 'compact control composition and interactive picker/media controls',
    capability:
      'SpaceCompact unified border/radius/focus merging, ConfigProvider Input defaults, picture-card FileUpload (paste, drag reorder, preview/crop), column TimePicker/TimeRangePicker/DateTimePicker, multiple DatePicker, 2D HSV+Alpha ColorPicker, and ImagePreview flip/reset/wheel/keyboard navigation',
    surface:
      '`SpaceCompact`, `TimePickerPanel`, `TimeRangePicker`, `DateTimePicker`, `ColorPicker`, `FileUpload`, `ImagePreview`',
    status: 'adopted',
    note: 'Built with semantic CSS tokens and accessible popovers rather than native-only browser input popups.',
    evidence: [
      { file: 'packages/ui/src/components/TimePickerPanel.svelte', contains: 'use12Hours' },
      { file: 'packages/ui/src/components/SpaceCompact.svelte', contains: 'svadmin-space-compact' },
    ],
  },
  {
    id: 'pro-list-descriptions-editable',
    counterpart: 'pro list, rich descriptions, controlled editable grid, light filter, and multi-mode login',
    capability:
      'ProList (ItemList) grid/selection/expand/pagination/resource binding, ProDescriptions rich formatters + resource inline edit writeback, EditableTable single/multiple row edit + top/bottom creator + drag reorder, AutoTable filterMode="light", sticky FooterToolbar, multi-mode split LoginPage, Schema digitRange/segmented/slider/otp fields, and ModalForm/DrawerForm save-and-continue',
    surface:
      '`ProList`, `ProDescriptions`, `EditableTable`, `FooterToolbar`, `LoginPage`, `DigitRangeInput`, `ModalForm`, `DrawerForm`',
    status: 'adopted',
    note: 'Keeps specialized tables split cleanly while completing DataProvider-backed inline edits and schema fields.',
    evidence: [
      { file: 'packages/ui/src/components/FooterToolbar.svelte', contains: 'data-svadmin-component="FooterToolbar"' },
      {
        file: 'packages/ui/src/components/DigitRangeInput.svelte',
        contains: 'data-svadmin-component="DigitRangeInput"',
      },
    ],
  },
  {
    id: 'theme-tokens-cli-blocks',
    counterpart: 'runtime theme tokens, CLI pro page blocks, and Storybook showcase',
    capability:
      'Live ThemeSettingsDrawer + ThemeStudioWidget borderRadiusPx (0–8px), fontSizePx (13–16px), grayMode, and highContrast tokens; 19 installable create-svadmin add block templates (all 11 Pro pages aligned); Storybook coverage for primitives, pro data, forms, and shell',
    surface: '`ThemeSettingsDrawer`, `ThemeStudioWidget`, `create-svadmin add block` (19 blocks), Storybook stories',
    status: 'adopted',
    note: 'All tokens apply dynamically via CSS variables without Sass/Less rebuilds; Pro templates mirror @svadmin/ui exports.',
    evidence: [
      { file: 'packages/create-svadmin/src/pro-blocks.ts', contains: 'export function createProBlocks' },
      { file: 'packages/ui/stories/pro-data.stories.ts', contains: 'ProDescriptionsEditable' },
    ],
  },
  {
    id: 'p0-shell-keepalive-overflow-locales',
    counterpart: 'route keep-alive pane cache, responsive overflow nav, schema-bound dialogs, and 7-locale RTL i18n',
    capability:
      '`LayoutKeepAliveViewport` mounted DOM cache with LRU eviction and epoch refresh; `OverflowList` resize-aware collapsed `+N` popover; `ModalForm`/`DrawerForm` `resourceName` SchemaDialogFormBody; `create-svadmin --preset pro` preferences snapshot wiring; `@svadmin/core/locales` (`zh-TW`, `ja-JP`, `ko-KR`, `ar-EG` RTL, `de-DE`, `fr-FR`, `es-ES`)',
    surface:
      '`LayoutKeepAliveViewport`, `OverflowList`, `SchemaDialogFormBody`, `create-svadmin --preset pro`, `@svadmin/core/locales`',
    status: 'adopted',
    note: 'Keeps heavy AutoForm instances lazy until modal/drawer activation and keeps RTL locale direction explicit.',
    evidence: [
      { file: 'packages/ui/src/components/LayoutKeepAliveViewport.svelte', contains: 'data-svadmin-keep-alive-pane=' },
      { file: 'packages/ui/src/components/OverflowList.svelte', contains: 'data-svadmin-overflow-trigger' },
      { file: 'packages/ui/src/components/SchemaDialogFormBody.svelte', contains: 'showSaveAndContinue' },
      { file: 'packages/core/src/locales/meta.ts', contains: 'export function isRtlLocale' },
    ],
  },
  {
    id: 'p1-composable-cards-splitter-masonry-design-lab',
    counterpart:
      'CheckCardGroup, StatisticCardGroup, Splitter, Masonry, async Mentions, ConfigProvider defaults, and multi-format token export',
    capability:
      '`CheckCardGroup` single/multi context & `StatisticCardGroup` divider strips; keyboard/collapsible `Splitter`/`SplitterPanel` & responsive `Masonry`; debounced async `MentionsInput` with `autoSize`; `AutoTable` `draggableRows`/`onRowReorder`; expanded `ConfigProvider.componentDefaults`; `exportThemeTokens` (CSS/Tailwind `@theme`/W3C DTCG/JSON) across `ThemeSettingsDrawer` and `ThemeStudioWidget`',
    surface:
      '`CheckCardGroup`, `StatisticCardGroup`, `Splitter`, `Masonry`, `MentionsInput`, `AutoTable`, `ConfigProvider`, `exportThemeTokens`',
    status: 'adopted',
    note: 'Exports multi-format design tokens directly from runtime preferences while preserving component-level override precedence.',
    evidence: [
      { file: 'packages/ui/src/components/CheckCardGroup.svelte', contains: 'data-svadmin-component="CheckCardGroup"' },
      {
        file: 'packages/ui/src/components/StatisticCardGroup.svelte',
        contains: 'data-svadmin-component="StatisticCardGroup"',
      },
      { file: 'packages/ui/src/components/Splitter.svelte', contains: 'data-svadmin-component="Splitter"' },
      { file: 'packages/ui/src/components/Masonry.svelte', contains: 'data-svadmin-component="Masonry"' },
      { file: 'packages/ui/src/theme-token-core.ts', contains: 'export function exportThemeTokens' },
    ],
  },
  {
    id: 'p2-descriptions-breakpoints-range-demos',
    counterpart:
      'responsive Descriptions breakpoints, draggable DynamicFormList, range hover preview & disabledTime, live docs islands',
    capability:
      '`ProDescriptions` responsive `{ xs, sm, md, lg, xl }` column breakpoints; `DynamicFormList` HTML5 drag reorder + `inline` variant; `DateRangePanel`/`DateRangeInput` keyboard+mouse hover range preview and `disabledTime`; interactive Svelte 5 Playground islands (`ControlsDemo`, `ProWorkflowDemo`, `ThemeTokensDemo`) + Storybook `LayoutComposition` stories',
    surface:
      '`ProDescriptions`, `DynamicFormList`, `DateRangePanel`, `docs/.../playground.mdx`, `layout-composition.stories.ts`',
    status: 'adopted',
    note: 'Responsive descriptions and interactive Svelte demo islands stay zero-dependency and token-driven.',
    evidence: [
      {
        file: 'packages/ui/src/components/pro-descriptions-helpers.ts',
        contains: 'export interface ProDescriptionsBreakpoints',
      },
      { file: 'packages/ui/src/components/DynamicFormList.svelte', contains: 'data-drag-handle' },
      { file: 'packages/ui/src/components/time-picker-utils.ts', contains: 'export function isTimeStringDisabled' },
      { file: 'docs/src/components/demos/ControlsDemo.svelte', contains: 'data-sv-demo="controls"' },
    ],
  },
  {
    id: 'wave15-rtl-popconfirm-sheet-dialog',
    counterpart:
      'sidebar RTL locale sync, async Popconfirm, ImagePreviewGroup, resizable/push Sheets, draggable/fullscreen Dialog',
    capability:
      '`Sidebar` locale selector with `getLocaleDisplayName` + `<html dir="rtl"|"ltr">` sync; `Popconfirm` i18n confirm/cancel + async loading spinner & error retention; `ImagePreviewGroup` gallery context for `Image preview`; multi-side `Sheet` (`left`/`right`/`top`/`bottom`, drag-resize handle, `push` stack depth); draggable & fullscreenable `Dialog` / `ModalForm`',
    surface: '`Sidebar`, `Popconfirm`, `Image`, `ImagePreviewGroup`, `Sheet`, `Dialog`, `ModalForm`',
    status: 'adopted',
    note: 'Shared overlay primitives own stacking, resize, fullscreen, and async confirmation without introducing a second modal runtime.',
    evidence: [
      {
        file: 'packages/ui/src/components/Sidebar.svelte',
        contains: "document.documentElement.dir = isRtlLocale(locale) ? 'rtl' : 'ltr';",
      },
      { file: 'packages/ui/src/components/Popconfirm.svelte', contains: 'let pendingConfirm = $state(false);' },
      { file: 'packages/ui/src/components/ui/sheet/sheet.svelte', contains: 'resizable?: boolean | undefined;' },
      { file: 'packages/ui/src/components/ui/dialog/dialog-content.svelte', contains: 'fullscreenable?: boolean' },
    ],
  },
  {
    id: 'wave16-p1-controls-pro-workflows',
    counterpart:
      'chunked/directory FileUpload, year Calendar, paginated Transfer, countUp Statistic, Anchor/Tour, AutoTable cards, ModalStepsForm & ChartContainer tools',
    capability:
      '`FileUpload` `beforeUpload` hook, `directory` selection, chunked `uploadChunk`, download link & lightbox preview; `Calendar` month/year mode & custom cell/header slots; `Transfer` `pagination`/`filterOption`/`footer`; `Statistic` `countUp` & `formatter`; horizontal `Anchor` + `Tour` `target()`/`cover`; `AutoTable` column reorder + card grid switcher; collapsible `AutoForm` groups; `ModalStepsForm`; `ChartContainer` SVG/CSV export, data table toggle, brush range & ResizeObserver sizing',
    surface:
      '`FileUpload`, `Calendar`, `Transfer`, `Statistic`, `Anchor`, `Tour`, `AutoTable`, `AutoForm`, `StepsForm`, `ModalStepsForm`, `ChartContainer`',
    status: 'adopted',
    note: 'High-density controls and wizards stay modular and contract-bound without bloating AutoForm past the module line budget.',
    evidence: [
      { file: 'packages/ui/src/components/FileUpload.svelte', contains: 'uploadFileInChunks' },
      { file: 'packages/ui/src/components/Calendar.svelte', contains: 'dateCellRender' },
      { file: 'packages/ui/src/components/Transfer.svelte', contains: 'data-transfer-pagination' },
      { file: 'packages/ui/src/components/Statistic.svelte', contains: 'countFrom' },
      { file: 'packages/ui/src/components/AutoTableToolbar.svelte', contains: 'data-svadmin-view-mode-toggle' },
      { file: 'packages/ui/src/components/AutoFormGroupCard.svelte', contains: 'data-svadmin-group-toggle' },
      { file: 'packages/ui/src/components/ModalStepsForm.svelte', contains: 'StepsForm' },
      { file: 'packages/ui/src/components/content/ChartContainer.svelte', contains: 'exportSvg' },
    ],
  },
  {
    id: 'wave17-docs-storybook-cli-sveltekit',
    counterpart:
      'interactive feedback/data docs islands, Storybook overlay/navigation stories & create-svadmin enterprise/SvelteKit scaffold',
    capability:
      'Interactive `FeedbackOverlayDemo` & `DataDisplayDemo` embedded in EN/ZH MDX docs; `OverlaysFeedbackStory` & `DataNavigationStory` Storybook suites; `create-svadmin init --preset enterprise --framework sveltekit` with prewired `svelte.config.js`, catch-all routes, `menuLoader`, `keepAliveTabs`, and `enableLockScreen`',
    surface:
      '`docs/.../feedback.mdx`, `content-components.mdx`, `overlays-feedback.stories.ts`, `data-navigation.stories.ts`, `create-svadmin`',
    status: 'adopted',
    note: 'Docs demos and Storybook suites run without inline hex/palette utilities while the CLI adds non-destructive SvelteKit SPA routes.',
    evidence: [
      { file: 'docs/src/components/demos/FeedbackOverlayDemo.svelte', contains: 'data-sv-demo="feedback-overlay"' },
      { file: 'packages/ui/stories/overlays-feedback.stories.ts', contains: 'OverlaysFeedbackStory' },
      { file: 'packages/create-svadmin/src/sveltekit-scaffold.ts', contains: 'buildSvelteKitScaffoldFiles' },
    ],
  },
  {
    id: 'wave19-21-closure-parity',
    counterpart:
      'runnable SvelteKit SPA scaffold, AutoTable column metadata/tabs, 7-locale sync, NumberInput & ColorPicker gradient, useAdminFeedback, theme JSON/DTCG import, live docs sandbox',
    capability:
      '`create-svadmin --framework sveltekit` full SPA routes (`+layout.ts`, `[...path]/+page.svelte`, `createSvelteKitRouterProvider`); `AutoTable` `stickyHeader`, `toolbarTabs`, column `align`/`ellipsis`/`copyable`/`tooltip`; complete 7-locale parity; `NumberInput` `controls`/`controlsMode`/`formatter`/`parser`/`prefix`/`suffix`/`stringMode`; `ColorPicker` `mode="gradient"` & `allowModeSwitch`; `useAdminFeedback()` context hook; `importUiPreferencesSnapshot` (JSON/DTCG) & `densityPreset`; real `@svadmin/ui` `LiveUiSandbox` & expanded Storybook suites',
    surface:
      '`create-svadmin`, `AutoTable`, `NumberInput`, `ColorPicker`, `useAdminFeedback`, `ThemeSettingsDrawer`, `LiveUiSandbox`, `packages/ui/stories/*`',
    status: 'adopted',
    note: 'Closes SvelteKit runnable scaffolding, Pro table column metadata, numeric/color controls, unified feedback hooks, orthogonal density presets, and live docs/Storybook verification.',
    evidence: [
      { file: 'packages/create-svadmin/src/sveltekit-scaffold.ts', contains: 'createSvelteKitRouterProvider' },
      { file: 'packages/ui/src/components/AutoTableToolbarTabs.svelte', contains: 'data-svadmin-toolbar-tab' },
      { file: 'packages/ui/src/components/AutoTableCellDisplay.svelte', contains: 'data-cell-ellipsis' },
      { file: 'packages/ui/src/components/NumericInput.svelte', contains: "controlsMode = 'embed'" },
      { file: 'packages/ui/src/components/ColorPicker.svelte', contains: 'allowModeSwitch = false' },
      { file: 'packages/ui/src/admin-feedback.svelte.ts', contains: 'export function useAdminFeedback' },
      { file: 'packages/ui/src/ui-preferences-snapshot.ts', contains: 'export function importUiPreferencesSnapshot' },
      { file: 'docs/src/components/demos/LiveUiSandbox.svelte', contains: 'data-sv-live-sandbox' },
    ],
  },
  {
    id: 'wave23-26-enterprise-controls-docs',
    counterpart:
      'ConfigProvider ControlVariant, AutoTable multiSort/headerFilter, isolated route errors, CheckboxGroup, local AutoComplete, showCheckedStrategy, 24-grid ProCardGroup, live docs demos, Storybook play() assertions & LiteCheckboxGroup',
    capability:
      'App-wide `ControlVariant` (`outlined`/`filled`/`borderless`/`underlined`) across 10 form primitives; `AutoTable` `headerFilter`/`multiSort`/`rowClassName`/`onRowClick`/`onRowDoubleClick`; `AdminApp` route-level `ErrorBoundary` isolation (`isolateRouteErrors`) + shell slots (`menuHeader`/`menuFooter`/`headerActions`) + `searchableSidebar`; multi-page `--preset enterprise` starter; `CheckboxGroup` + `checkbox-group` schema mapping + `LiteCheckboxGroup` SSR parity; standalone local `AutoComplete`; `Cascader`/`TreeSelect` `showCheckedStrategy`; 24-grid `ProCardGroup` + `PageContainer` `loading`/`tabBarExtraContent`/`watermark`; `Steps` `percent` ring & `inline` mode; live `@svadmin/ui` docs demos (`client:only="svelte"`) + Storybook `play()` assertions',
    surface:
      '`ConfigProvider`, `AutoTable`, `AdminApp`, `CheckboxGroup`, `AutoComplete`, `Cascader`, `TreeSelect`, `ProCardGroup`, `PageContainer`, `Steps`, `LiteCheckboxGroup`, `docs/.../demos/*`, `packages/ui/stories/*`',
    status: 'adopted',
    note: 'Aligns global form surface variants, route error isolation, composable 24-column cards, multi-column table sorting/filtering, standalone autocomplete, live documentation islands, and Storybook interaction testing without adding heavyweight dependencies.',
    evidence: [
      { file: 'packages/ui/src/components/component-config.ts', contains: 'export type ControlVariant' },
      { file: 'packages/ui/src/components/AutoTableColumnHead.svelte', contains: 'data-sort-priority=' },
      { file: 'packages/ui/src/components/CheckboxGroup.svelte', contains: 'data-svadmin-component="CheckboxGroup"' },
      { file: 'packages/ui/src/components/ProCardGroup.svelte', contains: 'data-svadmin-component="ProCardGroup"' },
      {
        file: 'packages/lite/src/components/LiteCheckboxGroup.svelte',
        contains: 'data-svadmin-component="LiteCheckboxGroup"',
      },
      { file: 'docs/src/components/demos/ButtonsShowcaseDemo.svelte', contains: 'data-sv-demo="buttons-showcase"' },
    ],
  },
  {
    id: 'wave27-31-full-parity-closure',
    counterpart:
      'request client, initialState, standalone ProTable, primitives depth, 15 charts, 15 locales & CLI blocks',
    capability:
      '`createRequestClient` (`ErrorShowType`, interceptors, single-flight 401 refresh), `provideInitialState`/`useInitialState`, standalone `AutoTable` `request`/`fieldDefs`/`summaryColumns`/`childrenColumnName`/virtualization, 3-tier density, `App`/`useApp`/`modalConfirm`/`useBreakpoint`, P2 controls (`InputSearch`, `ButtonGroup`, `CardMeta`/`CardGrid`, `DropdownButton`, `CheckableTag`, `DirectoryTree`, `StatisticTimer`, `FloatButtonBackTop`, `RadioItem`, `TypographyParagraph`, `LayoutHeader`/`Sider`/`Content`/`Footer`), 15 chart types in `@svadmin/charts`, 15 extended locales + `he-IL`/`ar-EG` RTL + logical CSS utilities, 14 Pro CLI blocks + `--ssr` + 10 Lite SSR fallbacks',
    surface:
      '`createRequestClient`, `provideInitialState`, `AutoTable`, `App`, `useApp`, `modalConfirm`, `useBreakpoint`, `@svadmin/charts` (15), `@svadmin/core/locales` (15), `create-svadmin add block` (22)',
    status: 'adopted',
    note: 'Completes full workflow, visual control, locale/RTL, chart, CLI, and SSR parity with zero brand lock-in or heavy external runtime dependencies.',
    evidence: [
      { file: 'packages/core/src/request.ts', contains: 'export function createRequestClient' },
      { file: 'packages/core/src/initial-state.svelte.ts', contains: 'export function provideInitialState' },
      { file: 'packages/ui/src/components/auto-table-request.ts', contains: 'export function executeAutoTableRequest' },
      { file: 'packages/ui/src/components/App.svelte', contains: 'data-svadmin-component="App"' },
      {
        file: 'packages/charts/src/components/DualAxesChart.svelte',
        contains: 'data-svadmin-component="DualAxesChart"',
      },
      { file: 'packages/core/src/locales/index.ts', contains: "import { ptBR } from './pt-BR.js'" },
      {
        file: 'packages/lite/src/components/LiteActionPalette.svelte',
        contains: 'data-svadmin-component="LiteActionPalette"',
      },
      { file: 'packages/create-svadmin/src/pro-blocks.ts', contains: "name: 'basic-list'" },
    ],
  },
  {
    id: 'wave-r5-enterprise-pro-ecosystem-parity',
    counterpart:
      'visual design tokens, compound Modal/Drawer/Layout, ProTable/BetaSchemaForm/ProLayout hooks, LayerChart/ECharts parity, SSR request isolation & 17-locale ICU',
    capability:
      'Exact dark/light surface & border ramps, compound `Modal` (`confirm`/`info`/`useModal`) + declarative `Drawer` + flexbox 24-grid `Row`/`Col`, `AutoTable` optimistic/drag/column-state persistence, `BetaSchemaForm` & `ProLayout` `menuDataRender`/`bgLayoutImgList` hooks, `@svadmin/charts` `ChartTooltipContent` init-context safety + bidirectional brush + RTL axes + `LayerAreaChart`/`LayerBarChart`/`LayerLineChart`/`LayerPieChart` + ECharts 5/6 `oklch` SSR presets, `@svadmin/core` SSR request isolation (`provideThemeScope`/`provideRequestCache`) + 401 re-intercept/progress/ICU plurals, `@svadmin/sveltekit` 3 SSR/Form Actions, OpenAPI 3.1 codegen, and multi-locale Storybook/DevTools',
    surface:
      '`Modal`, `Drawer`, `LayoutPrimitive`, `AutoTable`, `BetaSchemaForm`, `@svadmin/charts`, `@svadmin/charts/layerchart`, `@svadmin/charts/echarts`, `@svadmin/core`, `@svadmin/sveltekit`, `create-svadmin`',
    status: 'adopted',
    note: 'Completes R5 visual alignment, enterprise widget parity, multi-engine chart adapters, SSR concurrency safety, and DX toolchain coverage cleanly within bundle budgets.',
    evidence: [
      { file: 'packages/ui/src/components/Drawer.svelte', contains: 'data-svadmin-component="Drawer"' },
      {
        file: 'packages/ui/src/components/LayoutPrimitive.svelte',
        contains: 'data-svadmin-component="LayoutPrimitive"',
      },
      { file: 'packages/charts/src/layerchart/LayerAreaChart.svelte', contains: 'LayerChartContainer' },
      { file: 'packages/charts/src/echarts/echarts-register.ts', contains: 'export function renderEChartToSVGString' },
      { file: 'packages/core/src/useRequest-cache.ts', contains: 'export function provideRequestCache' },
      { file: 'packages/sveltekit/src/ssr.ts', contains: 'export function dehydrateAdminState' },
      { file: 'packages/create-svadmin/src/pro-starter.ts', contains: 'ProCrudWorkspace.svelte' },
    ],
  },
  {
    id: 'wave-r6-visual-tokens-microinteractions',
    counterpart:
      'filled-input baseline, component tokens, semantic scale derivation, Pro carded workspace, sliding indicators, vector illustrations & Form useWatch',
    capability:
      'Default filled form controls (opt-in outlined/borderless/underlined), real CSS consumption across 12 Component Token groups (`COMPONENT_TOKEN_REGISTRY`), full 10-step `deriveSemanticColorScale` for primary/success/warning/danger/info, proportional `compact` algorithm scaling, distinct `dark-sider` active highlight, 14px table body alignment, Pro Carded Workspace (`surfaceStyle="carded"`), GPU sliding `Tabs` ink-bar & `SegmentedControl` thumb, RTL-aware `AutoTable` pin shadows, theme-aware SVG `StatusIllustration` for `EmptyState`/`Result`, and reactive `useWatch` for declarative `Form`',
    surface:
      '`ConfigProvider`, `COMPONENT_TOKEN_REGISTRY`, `deriveSemanticColorScale`, `ThemeSettingsDrawer`, `Tabs`, `SegmentedControl`, `StatusIllustration`, `EmptyState`, `Result`, `useWatch`',
    status: 'adopted',
    note: 'Keeps a single unified flat visual language backed by pure CSS custom properties without adding CSS-in-JS or Less runtimes.',
    evidence: [
      { file: 'packages/ui/src/component-tokens.ts', contains: 'export const COMPONENT_TOKEN_REGISTRY' },
      { file: 'packages/core/src/color-scale.ts', contains: 'export function deriveSemanticColorScale' },
      {
        file: 'packages/ui/src/components/illustrations/StatusIllustration.svelte',
        contains: 'data-svadmin-illustration="404"',
      },
      { file: 'packages/ui/src/components/form-context.svelte.ts', contains: 'export function useWatch' },
    ],
  },
  {
    id: 'wave-r7-pro-polish-modular-css-depth',
    counterpart:
      'QueryFilter vertical-split, Sidebar submenu motion, compact Toast bar, dark-carousel LoginTemplate, unified useWatch, picture-circle Upload, Notification progress/stack & modular CSS',
    capability:
      '`QueryFilter` native `Button` primitives + `actionsLayout="vertical-split"`, `Sidebar` 2px filled search/locale + smooth submenu reveal + compact collapse trigger, compact centered `Toast` bar, `LoginTemplate` `heroTheme="dark-carousel"`, unified `useWatch` across `Form` & `ProForm`/`QueryFilter`/`AutoForm`, `FileUpload` `listType="picture-circle"`, `Notification` `showProgress` countdown bar & `stack` threshold collapse, `DateRangeInput` `allowEmpty` text-clear enforcement, modular `component-tokens.css`/`pro-surface.css`, and interactive per-component docs catalog',
    surface:
      '`QueryFilter`, `Sidebar`, `Toast`, `LoginTemplate`, `useWatch`, `FileUpload`, `NotificationHost`, `DateRangeInput`, `styles/component-tokens.css`, `styles/pro-surface.css`, `ComponentCatalogDemo`',
    status: 'adopted',
    note: 'Splits newly added token and Pro-surface styling into dedicated CSS modules inlined into the single zero-compiler published stylesheet.',
    evidence: [
      { file: 'packages/ui/src/component-token-classes.ts', contains: '--svadmin-table-header-bg' },
      { file: 'packages/ui/src/styles/component-tokens.css', contains: '--svadmin-tabs-item-height' },
      { file: 'packages/ui/src/styles/anatomy.css', contains: './anatomy/shell-and-panels.css' },
      { file: 'packages/ui/src/components/Toast.svelte', contains: 'svadmin-toast-item' },
      { file: 'packages/ui/src/components/QueryFilter.svelte', contains: 'actionsLayout' },
      { file: 'packages/ui/src/components/FileUpload.svelte', contains: 'picture-circle' },
      { file: 'packages/ui/src/components/NotificationHost.svelte', contains: 'data-svadmin-notification-progress' },
    ],
  },
  {
    id: 'build-plugins',
    counterpart: 'bundler import-rewrite and Less plugins',
    capability: 'On-demand component/style imports, Less variable replacement, lazy loading, icon substitution',
    surface: 'Not ported',
    status: 'non_goal',
    note: 'ESM tree-shaking and CSS variables replace import-on-demand and `modifyVars`. `pack:check` and `bundle:check` guard the real risk (exports and bundle shape).',
  },
  {
    id: 'mobile-components',
    counterpart: 'mobile component kit',
    capability: 'Mobile-first component set with touch gestures',
    surface: '`@svadmin/lite` SSR + responsive table/form layouts',
    status: 'non_goal',
    note: 'Admin consoles are covered by responsive surfaces and SSR parity. A gesture component library is a separate product with its own accessibility budget.',
  },
];

function statusLabel(status: EcosystemStatus): string {
  switch (status) {
    case 'adopted':
      return '✅ adopted';
    case 'partial':
      return '⚠️ partial';
    default:
      return '➖ non-goal';
  }
}

/** Markdown table without the delimiters. */
export function generateEcosystemMatrix(items: readonly EcosystemItem[] = ECOSYSTEM_ITEMS): string {
  const rows = items.map(
    (item) =>
      `| ${item.counterpart} | ${item.capability} | ${item.surface} | ${statusLabel(item.status)} | ${item.note} |`,
  );
  return [
    '| Reference ecosystem | Capability | svadmin surface | Status | Decision |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n');
}

function extractBlock(markdown: string): string | undefined {
  const start = markdown.indexOf(ECOSYSTEM_MATRIX_START);
  const end = markdown.indexOf(ECOSYSTEM_MATRIX_END);
  if (start === -1 || end === -1 || end < start) return undefined;
  return markdown.slice(start + ECOSYSTEM_MATRIX_START.length, end).trim();
}

function evidenceIssues(repositoryRoot: string, items: readonly EcosystemItem[]): string[] {
  const issues: string[] = [];
  for (const item of items) {
    if (item.status === 'non_goal') continue;
    if (!item.evidence || item.evidence.length === 0) {
      issues.push(`${item.id}: ${item.status} entry has no evidence`);
      continue;
    }
    for (const evidence of item.evidence) {
      const filePath = resolve(repositoryRoot, evidence.file);
      if (!existsSync(filePath)) {
        issues.push(`${item.id}: missing evidence file ${evidence.file}`);
        continue;
      }
      if (!readFileSync(filePath, 'utf8').includes(evidence.contains)) {
        issues.push(`${item.id}: ${evidence.file} no longer contains "${evidence.contains}"`);
      }
    }
  }
  return issues;
}

/** Strip the delimiters so a drift check can compare just the table body. */
export function expectedEcosystemBlock(items: readonly EcosystemItem[] = ECOSYSTEM_ITEMS): string {
  return generateEcosystemMatrix(items);
}

/**
 * Compare the documented matrix with the generator output and verify that every
 * adopted/partial claim still resolves to real code.
 */
export function ecosystemDrift(
  repositoryRoot = resolve(import.meta.dir, '..'),
  documentPath = resolve(repositoryRoot, 'docs/components/parity.md'),
): string[] {
  const drift: string[] = [];
  if (!existsSync(documentPath)) return [`${documentPath} (missing)`];
  const documented = extractBlock(readFileSync(documentPath, 'utf8'));
  if (documented === undefined) {
    drift.push(`${documentPath} (ecosystem matrix block missing)`);
  } else if (documented !== expectedEcosystemBlock()) {
    drift.push(`${documentPath} (ecosystem matrix out of date)`);
  }
  drift.push(...evidenceIssues(repositoryRoot, ECOSYSTEM_ITEMS));
  return drift;
}

/** Render the block with delimiters, for `--write`. */
export function renderEcosystemSection(items: readonly EcosystemItem[] = ECOSYSTEM_ITEMS): string {
  return `${ECOSYSTEM_MATRIX_START}\n${generateEcosystemMatrix(items)}\n${ECOSYSTEM_MATRIX_END}`;
}
