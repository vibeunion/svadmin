# Horizon-13, Horizon-14 & Horizon-15 Capability Reference

Load this reference when using the newest `@svadmin/ui`, `@svadmin/surface`, `@svadmin/ai-elements`, or `@svadmin/charts` APIs, including Horizon-15 provider, headless SDK, composer, and widget upgrades.

## 1. UI & Pro B2B (`@svadmin/ui`)

| Capability | Component / Helper | Key Props & Idioms |
| --- | --- | --- |
| Cursor / nested popup anchoring | `Trigger` | `alignPoint` anchors at pointer coordinates; nested popup guard keeps child overlays from dismissing parents; keep `margin: 0` on anchored `[popover]`. |
| Image crop pipeline | `ImageCropModal`, `FileUpload` | Pass `crop` + `cropAspectRatio` on `FileUpload`; return the cropped `File` from `beforeUpload`; revoke preview object URLs. |
| Editable / reorderable tags | `TagsInput` | `editableTags`, `draggableTags`, `maxTags`, `delimiters`, `allowDuplicate`. |
| Deferred label hydration | `RichSelect`, `TreeSelect` | `fallbackLabels` for synchronous first paint; `resolveMissingLabels` for async label lookup of off-page selected ids. |
| Dense numeric input | `NumberInput` | `mode="embed"` inline steppers for toolbars; `mode="button"` side +/- buttons; use `precision` + safe parser. |
| Schema / table-action forms | `ModalForm`, `DrawerForm` | `fields` declarative schema + `tableActionRef` for row action scoping; prefer `DrawerForm` for context-preserving edits. |
| Array editing inside AutoForm | `FormEditableTableField` | Declare AutoForm field `{ type: "editable-table", columns, minRows, maxRows }`. |
| Saved table views | `TableSavedViewsBar` | `views`, `activeViewId`, `onSaveView`, `persistenceKey`; version snapshots. |
| Dual summary footer | `TableDualSummaryFooter` | `serverSummaryRow` is authoritative for server-paginated summaries alongside page subtotals. |
| Inline details editing | `DescriptionList` | `editable`, `onSave`, `editingKey` bindable; commit through DataProvider mutations. |
| Matrix paste grid | `EditableTable` | `matrixPaste`, range selection, TSV clipboard paste, batched row commits + `validateCell`. |
| Tamper-proof overlay | `Watermark` | `tamperProof` re-asserts styles via MutationObserver; `pointer-events: none`. |
| Async guarded tour | `Tour` | Await `beforeStepChange` to load/prefetch before measuring target; `persistenceKey` for resume. |
| External theme migration | `convertExternalDsmThemeToConfig` | Convert external token maps at build/setup time into `ThemeConfig` seeds. |
| Semantic slot contract | `classNames` / `styles` | Unified 77/77 semantic slot contract with `data-svadmin-component` and `data-slot`; never use brittle deep `:global()` selectors. |

## 2. Generative UI / OpenUI 1.0 & 1.1 (`@svadmin/surface`)

- **Arbitrary root programs**: `root = Widget(...)` is valid for any whitelisted catalog widget, not only `Surface(...)`.
- **Dynamic subtrees**: use `@Each(rows, "item", Widget(...))` to expand repeated widgets with lexical item scope instead of unrolling statements.
- **Safe expressions**: recursive zero-eval boolean/arithmetic AST + 9 declarative form validation rules + `context` hydration; never pass model text to `eval` / `new Function`.
- **Web Component embedding**: `<svadmin-openui-surface>` registered once via `registerOpenUISurfaceCustomElement()` with attributes/events for host frameworks.
- **Stateful channel callbacks**: `in_place` interaction callbacks for Lark, DingTalk, WeCom, Slack, and Teams adapters; persist callback state by `stateKey` for idempotent retries.
- **Email HTML compiler**: compile validated programs to table/inline-CSS email HTML with scripts stripped and URLs bounded.
- **A2UI protocol bridge**: bridge OpenUI specs/events to A2UI v1.0 messages with action allowlisting.
- **Quality telemetry**: instrument parse failures, repair loops, fallbacks, and action outcomes via `createOpenUIQualityTelemetry`.

## 3. AI Workbench (`@svadmin/ai-elements`) & Progressive Charts (`@svadmin/charts`)

- **Branching editable bubbles**: `Bubble` supports `editable` user messages and `< 1/N >` branch traversal; pair with `BubbleSystem`, `BubbleDivider`, and `createConversationBranchTree` (append-only variants).
- **Streaming markdown stability**: call `stabilizeStreamingMathAndTables(content, { streaming })` before rendering partial math/tables.
- **Bidirectional citations**: `Sources` exposes `activeKey` so inline citations and the source drawer highlight in sync from one source of truth.
- **Artifact workspace**: `ArtifactWorkspace` provides versions, preview tabs, download, and pointer-based rollback (`activeArtifactId` / `activeVersion` bindable).
- **Vendor stream normalization**: `adaptVendorChatStream` normalizes 5 vendor SSE chat protocols into one delta/tool/done stream; pass an `AbortSignal`.
- **Inference telemetry**: `InferenceMetricsBar` renders latency, tokens/sec, cache, model id, and locale-formatted cost.
- **Progressive data palette**: `resolveProgressiveDataPalette(seriesCount, options)` from `@svadmin/charts` returns `--color-data-1..20` tokens. `<= 10` series use odd high-contrast steps (`1,3,...,19`); `11..20` expand across the full ramp; `> 20` cycle cleanly. Supports live CSS overrides, dark-mode auto-detection (`class="dark"`, `data-theme="dark"`, `data-color-scheme="dark"`), `buildDataPaletteCssVariables`, and SSR-safe `observeDataPaletteThemeChanges`.


## 4. Horizon-15 Provider Container, Headless SDK & Composer (`@svadmin/ai-elements`)

| Capability | Component / Helper | Key Props & Idioms |
| --- | --- | --- |
| Global AI provider container | `AIProvider` | `locale` (`zh-CN` / `en-US`) with built-in `AI_PROVIDER_MESSAGES` and `messages` override, semantic `classNames` / `styles` for `Bubble`, `Sender`, `ThoughtChain`, `Conversations`, `Sources`, `FileCard`, `ArtifactWorkspace`, `InferenceMetricsBar`; `shortcuts.submit: 'enter' | 'mod+enter'`, `defaultVendor`, `pricingConfig`, `dir`. |
| Conversation drawer closure | `CopilotConversationsDrawer` | Optional `onTogglePinSession`, `onRenameSession`, `onExportSession`; pin/unpin badge and pinned-first sorting; inline rename commits on `Enter`/blur and cancels on `Escape`; Markdown/JSON export. Pure helpers: `togglePinCopilotSession`, `renameCopilotSession`, `exportCopilotSession`. |
| Headless chat store | `createAIChatStore` | Accepts `ChatProvider` or raw multi-vendor SSE `stream`/`fetch` (`vendor`, `pricingConfig`, `initialTurns`); reactive `turns`, `streaming`, `error`, `telemetry`, `artifacts`, `activeTurnCount`; methods `send`, `editAndBranch`, `switchBranch`, `regenerate`, `abort`, `reset`. |
| Headless conversations store | `createAIConversationsStore` | Reactive `sessions`, `activeSessionId`, `activeSession`, `groups`; `createSession`, `selectSession`, `deleteSession`, `togglePin`, `renameSession`, `exportSession`; optional `scopeKey` localStorage persistence. |
| 4-slot composer | `Sender` | Bindable `value` / `headerOpen`; snippets `header` (collapsible context drawer), `prefix`, `suffix`, `footer`; reads `AIProvider` locale and `shortcuts.submit`; `loading`, `disabled`, `onSubmit`, `onCancel`, `onPasteFiles`; semantic `classNames` / `styles` merged with provider context. |
| Compact mode switch | `SenderSwitch` | Bindable `checked`, `icon`, `checkedChildren`, `unCheckedChildren`, `disabled`, `onChange`; place in `Sender` `footer`/`prefix` for Deep Think / Web Search / OpenUI switches. |
| Drag-drop attachment overlay | `AttachmentsDropZone` | Full-container or custom `getDropContainer`; dragenter depth counter, translucent dashed mask, optional `accept` / `maxCount` / `maxSizeBytes` filtering, `onDropFiles(files)`. |

## 5. Horizon-15 UI, Surface & Golden Suite Upgrades

- **UI**: `RadioGroup` micro-pixel indicator and 32px button track; `Input`/`Textarea` `Intl.Segmenter` `count` and `maxLength.errorOnly`; `Alert` `showIcon`/`closable`; `AutoTable` `resizableColumns`/`reorderableColumns`; `Watermark` fullscreen `ImagePreview` inheritance; `SearchHighlightLabel`; `BetaSchemaForm` 6-layout polymorphic `layoutType` with `FormItem` `asyncValidator`/`validateDebounceMs`.
- **Surface**: `SurfaceFormWidget` 9-rule OpenUI validation and live `formValues` sync; positional/chart `OpenUIStreamingHydration` partial hydration; new generative widgets `Carousel`, `CodeBlock`, `MarkdownBlock`, `ImageGallery`; deterministic `evaluateOpenUIGoldenSuite` regression runner.
- **MCP parity**: Horizon-15 entries (`AIProvider`, `Sender`, `Carousel`, `CodeBlock`, `BetaSchemaForm`, `evaluateOpenUIGoldenSuite`, and related helpers) are registered in the offline MCP catalog and searchable via `svadmin_design_list` / `svadmin_design_info`; demo recipe `ai-sdk-sender` is available through `svadmin_design_demo`.

## 6. Horizon-16 & Horizon-17 Tailwind-First Controls, OpenUI 1.3 & AI Primitives

- **Tailwind-first `@svadmin/ui` controls**: Single-border `fill-2 -> bg-card` focus/open triggers (`data-state="open"` / `:focus-within`) and flat borderless `danger-light-1` / `warning-light-1` status fills across `Input`, `Textarea`, `RichSelect`, `Cascader`, `TreeSelect`, `TagsInput`, `TimePicker`, and `DateRangePicker`; pure-Tailwind `NumericInput` (`mode="embed"` right-stacked `22px` stepper with `420ms`+`75ms` press-and-hold auto-repeat, flush `mode="button"`, `formatter`/`parser`, `hideControl`); `bg-card` white internal multi-select tag chips switching to `fill-2` when trigger focuses white, fixed `size-4` zero-jump hover clear button, and `36px` (`h-9`) full-bleed dropdown option rows with neutral `fill-2 font-medium` selection; `TimePickerPanel` `fill-2 font-medium` active cells and `TimeRangePicker` cross-side disabled-time linkage (`order`); pure-Tailwind `ListPagination` (`fill-2` page-size/jumper + hover double-chevron ellipsis); `Tree` `draggable`/`moveTreeNode`, `DatePicker` lazy function `presets` with hover calendar preview, and `Transfer` `targetSortable`.
- **Enterprise `<ProList>` & `EditableTable` Undo/Redo (`@svadmin/ui`)**: Declarative `<ProList>` (`metas`: `title`, `subTitle`, `typeTag`, `avatar`, `description`, `content`, `actions`, `extra`) supporting `list` / `grid` (`1..4` columns) switching, static `dataSource` or async `request` (`reload()`), built-in search, `rowSelection` batch alert bar, `expandable` rows, inline meta `editable` (`onSave`/`onCancel`), and `ListPagination`. `EditableTable` supports `history` (`createEditableTableHistory`, `undo()`, `redo()`, `canUndo()`, `canRedo()`, `Mod+Z` / `Mod+Shift+Z` / `Mod+Y`, and `350ms` keystroke coalescing across cell edits, clipboard paste, row add/delete, and drag reorder).
- **OpenUI 1.3 Runtime & 8-Platform Channels (`@svadmin/surface`)**: Arbitrary root programs now support explicit `rootName` or implicit top-level unreferenced widget/container inference when `root = ...` is omitted; `@Run(...)` and `Query(...)` accept native MCP Client instances (`{ callTool({ name, arguments }) }`) directly as `ToolProvider` alongside `extractOpenUIToolResult` and `generateOpenUIAgentGuide({ tools })`; `<LiveOpenUISurfaceBridge>` provides composable `queryLoading` / `queryError` snippets, `retryAllQueries()`, `useSurfaceQueryState()`, and Stale-While-Revalidate retention during polling/retry; `@svadmin/surface/channels` adds `compileSurfaceToDiscordComponentsV2`, `compileSurfaceToTelegramMessage` (`<=64B` `callback_data`), and `compileSurfaceToWhatsAppInteractive` (button/list auto-switch) with unified 8-platform `parseSurfaceChannelCallback` / `applyStatefulChannelCallback`.
- **Structured AI Primitives (`@svadmin/ai-elements`)**: Pure-Tailwind `<Sender>` adds structured `slotConfig` (`text` | `input` | `select` | `tag` | `content` fill-in-the-blank templates with `ArrowLeft`/`ArrowRight` cross-slot navigation and `onSubmit(prompt, slotValues)`), leading removable `skill` capsule (`onSkillRemove`), and `allowSpeech` dictation toggle (`injectSpeechTranscript`); new pure-Tailwind `<Welcome>` (`filled` / `borderless`) and `<Prompts>` (`wrap` / `vertical` / nested `children` groups) inherit `AIProvider` locale/dir/classNames; `createAINotification` provides SSR-safe Web Notification lifecycle management (`tag` deduplication, `durationMs`, `requireHiddenDocument`, `closeAll`); `ThinkBlock` + `splitStreamingThinkSegments` extract streaming `<think>` blocks inline.

## 7. Horizon-18 Pure-Tailwind Control Completion, Generative Executive Widgets & AI Workbench Closure

- **Zero-`<style>` Pure-Tailwind Form & Layout Controls (`@svadmin/ui`)**: Flat `fill-2 -> hover:fill-3 -> focus/open:bg-card + border-ring` single-border surface (`2px` radius, `danger-light-1` / `warning-light-1` status fills) completed across `AutoComplete`, `MentionsInput` (`4px` popup with `h-9` full-bleed rows), `InputSearch` (inline icon or flush `enterButton`), `PasswordInput` (inline visibility toggle, real-time keyboard `CapsLock` badge, 4-bar strength meter), and `OtpInput`; zero-`<style>` borderless `SegmentedControl` (`fill-2` track + GPU-translated `bg-card` thumb); zero-`<style>` `Tag` defaulting to borderless light fill (`bordered={false}`) across 14 preset palettes + `checkable` toggle; enhanced `Splitter` with double-click divider `resetSizes()`, drag-past-min `snapCollapse`, `onCollapse`, and `collapsible={{ showCollapsibleIcon: 'auto' }}`.
- **Generative Executive Summary Widgets & Zero-Eval Stdlib (`@svadmin/surface`)**: Pure-Tailwind `DescriptionList` (multi-column key-value grid, tone badges, copyable fields), `StatGroup` (1..4 KPI strip with deltas & directional arrows), `ConversionFunnel` (`computeFunnelStageMetrics` proportional stage bars & step conversion rates), and `ProgressList` (quota/SLA progress bars) registered in Rich & OpenUI Chat catalogs with lossless Svelte 5 codegen and 8-platform channel summaries. Built-in OpenUI expression stdlib adds `@FormatNumber`, `@FormatCurrency`, `@FormatPercent`, `@FormatCompact`, `@Coalesce`, `@If`, and `@Truncate` (`BUILTIN_STDLIB_FUNCTIONS`).
- **Declarative AI Workbench Closure (`@svadmin/ai-elements`)**: Pure-Tailwind `BubbleList` (`items` covering `user`/`assistant`/`system`/`divider`, per-role `roles` defaults, streaming loading dots, stick-to-bottom `autoScroll`, `scrollToKey`), cascading `Suggestion` (`/` & `@` triggers, nested `children` submenus, keyboard traversal), `FeedbackActions` (copy, retry, WebSpeech read-aloud toggle, mutually-exclusive `up`/`down` rating, `AIProvider` telemetry), and `AIFileTree` (`nodes` or flat POSIX `paths` via `buildAIFileTreeFromPaths`, `+additions/-deletions`, `A`/`M`/`D` status pills, WAI-ARIA tree navigation).

## 8. Horizon-19 Zero-`<style>` Data/Navigation Controls, In-Canvas OpenUI Filters & 4-Stage AI Closure

- **Zero-`<style>` Pure-Tailwind Display, Navigation & Action Controls (`@svadmin/ui`)**: Hollow micro-pixel `10px` ring-dot `Timeline` & `TimelineItem` (`dotType="hollow" | "solid"`, `solid`/`dashed`/`dotted` connectors, `vertical`/`right`/`alternate`/`horizontal`, `labelPosition="relative"`), sliding-ink `Anchor` & `AnchorLink` (`2px` vertical rail + GPU-translated `bg-primary` indicator pill, `fill-2` hover pills, `horizontal` underline mode), `Statistic` & `Countdown` (`SSS` millisecond format token + `onChange` tick callback), RTL-aware `Rate` (`allowHalf` split overlay, `hover:scale-110`, 3-tier `grading`), flat `fill-2` `InputGroup` (`compact` arbitrary-variant `-ms-px` border merge + `focus-within:z-10`), and pure-Tailwind `FloatButton` & `FloatButtonGroup`.
- **In-Canvas OpenUI Filters, Leaderboards & Date/Collection Stdlib (`@svadmin/surface`)**: Zero-round-trip `$param`-bound `SegmentedFilter` and `FilterPills`, top-N `RankedList` (`computeRankedListMetrics` proportional bars, medal rank badges, optional click-to-filter `$param`), and hollow-dot `StatusTimeline` across Rich/Chat catalogs, Svelte 5 codegen, and 8-platform channel compilers. Default OpenUI expression stdlib adds `@FormatDate`, `@RelativeTime`, `@Upper`, `@Lower`, `@Join`, `@Slice`, `@Unique`, and `@Contains` (`BUILTIN_COLLECTION_DATE_STDLIB_FUNCTIONS`).
- **4-Stage AI Workbench Completion (`@svadmin/ai-elements`)**: Zero-`<style>` pure-Tailwind `Bubble` (`typing={{ step, interval, suffix }}` streaming reveal & `placement="start" | "end"`), `BubbleSystem`, `BubbleDivider`, and `SenderSwitch`; standalone `Attachments` (`overflow="scrollX" | "scrollY" | "wrap"`, upload progress bars, `+` trigger for `Sender.header`); and human-in-the-loop `ConfirmationCard` (`low | medium | high` risk badge, parameter preview table, optional approval note, `Approve`/`Reject` actions, and `AIProvider` telemetry).

