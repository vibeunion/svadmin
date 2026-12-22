/**
 * Horizon-13 & Horizon-14 design-system catalog extensions, OpenUI grammar guides,
 * AI workbench recipes, and semantic guidance for `@svadmin/mcp`.
 */

export interface HorizonDesignSpec {
  readonly name: string;
  readonly packageName: '@svadmin/ui' | '@svadmin/ui-enterprise' | '@svadmin/surface' | '@svadmin/ai-elements' | '@svadmin/charts';
  readonly importPath: string;
  readonly styleEntry: string;
  readonly category:
    | 'shell-layout'
    | 'data-table'
    | 'form-input'
    | 'pro-crud'
    | 'overlay-feedback'
    | 'data-display'
    | 'generative-surface'
    | 'ai-workspace';
  readonly summary: string;
  readonly keyProps: readonly string[];
  readonly bindableProps: readonly string[];
  readonly snippets: readonly string[];
  readonly anatomySlots: readonly string[];
  readonly tokenPrefix: string;
  readonly pitfalls: readonly string[];
}

function spec(
  name: string,
  packageName: HorizonDesignSpec['packageName'],
  importPath: string,
  styleEntry: string,
  category: HorizonDesignSpec['category'],
  summary: string,
  keyProps: readonly string[],
  bindableProps: readonly string[],
  snippets: readonly string[],
  anatomySlots: readonly string[],
  tokenPrefix: string,
  pitfalls: readonly string[],
): HorizonDesignSpec {
  return { name, packageName, importPath, styleEntry, category, summary, keyProps, bindableProps, snippets, anatomySlots, tokenPrefix, pitfalls };
}

const UI_STYLE = '@svadmin/ui/tailwind.css';
const SURFACE_STYLE = '@svadmin/surface/tailwind.css';
const AI_STYLE = '@svadmin/ai-elements/tailwind.css';

export const HORIZON_COMPONENT_CATALOG: readonly HorizonDesignSpec[] = [
  spec('Trigger', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'overlay-feedback',
    'Unified top-layer popup engine with `alignPoint` cursor anchoring and nested popup guard so child overlays never dismiss parents.',
    ['placement', 'trigger', 'alignPoint', 'nestedPopupGuard', 'flipFallbacks', 'popoverType'],
    ['open'], ['children', 'content'], ['trigger', 'popup'], '--svadmin-popover-',
    ['Set `margin: 0` on anchored `[popover]` nodes and use `alignPoint` for context-menu coordinates instead of manual transforms.']),
  spec('ImageCropModal', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'form-input',
    'Top-layer image crop dialog with aspect presets, pan/zoom, rotation, and deterministic Blob/File output for FileUpload pipelines.',
    ['src', 'aspectRatio', 'aspectPresets', 'outputType', 'onCrop'],
    ['open', 'crop'], ['trigger', 'footer'], ['root', 'canvas', 'toolbar'], '--svadmin-crop-',
    ['Revoke object URLs created for cropped previews to avoid retained memory in long sessions.']),
  spec('FileUpload', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'form-input',
    'Drag-drop uploader with paste capture, list virtualization, and integrated `crop` pipeline backed by ImageCropModal.',
    ['accept', 'multiple', 'maxSize', 'crop', 'cropAspectRatio', 'beforeUpload'],
    ['fileList'], ['trigger', 'empty', 'item'], ['root', 'list', 'item', 'progress'], '--svadmin-upload-',
    ['When `crop` is enabled, return the cropped File from `beforeUpload` so downstream DataProvider uploads only the final asset.']),
  spec('TagsInput', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'form-input',
    'Token/tag editor with inline tag editing (`editableTags`) and pointer/keyboard tag reordering (`draggableTags`).',
    ['value', 'editableTags', 'draggableTags', 'maxTags', 'delimiters', 'allowDuplicate'],
    ['value'], ['tag', 'suggestion'], ['root', 'input', 'tag', 'list'], '--svadmin-tags-',
    ['Normalize pasted delimiters before dedupe when `allowDuplicate` is false.']),
  spec('RichSelect', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'form-input',
    'Virtualized async select supporting `fallbackLabels` and `resolveMissingLabels` so deferred/off-page values render stable labels.',
    ['options', 'multiple', 'searchable', 'virtual', 'fallbackLabels', 'resolveMissingLabels', 'maxTagCount'],
    ['value', 'open'], ['option', 'tag', 'footer'], ['root', 'trigger', 'listbox', 'option'], '--svadmin-select-',
    ['Return cached labels synchronously from `fallbackLabels` during first paint, then hydrate via `resolveMissingLabels`.']),
  spec('TreeSelect', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'form-input',
    'Hierarchical tree selector with tri-state checking, virtualized nodes, and `fallbackLabels` / `resolveMissingLabels` support.',
    ['treeData', 'multiple', 'checkable', 'virtual', 'fallbackLabels', 'resolveMissingLabels'],
    ['value', 'expandedKeys'], ['title'], ['root', 'trigger', 'dropdown', 'node'], '--svadmin-tree-select-',
    ['Keep stable keys across lazy-loaded levels so missing-label resolution can match selected ids deterministically.']),
  spec('NumberInput', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'form-input',
    'Precision numeric input supporting `mode="embed"` inline steppers for toolbars and `mode="button"` explicit +/- side buttons.',
    ['value', 'min', 'max', 'step', 'precision', 'mode', 'formatter', 'parser'],
    ['value'], ['prefix', 'suffix', 'addonBefore'], ['root', 'input', 'controls'], '--svadmin-number-',
    ['Use `precision` + string-safe parser for currency/decimal fields to avoid binary float drift.']),
  spec('ModalForm', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'pro-crud',
    'Dialog form with `tableActionRef` integration for row actions and declarative `fields` schema binding alongside dirty-close guard.',
    ['title', 'width', 'fields', 'tableActionRef', 'onFinish', 'initialValues', 'destroyOnClose'],
    ['open'], ['trigger', 'children', 'footer'], ['root', 'header', 'body', 'footer'], '--svadmin-modal-',
    ['Bind `tableActionRef` for edit/create scopes so submit triggers the owning AutoTable refresh without manual routers.']),
  spec('DrawerForm', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'pro-crud',
    'Side-sheet form sharing ModalForm field schema and `tableActionRef` coordination for context-preserving edits.',
    ['title', 'width', 'placement', 'fields', 'tableActionRef', 'onFinish', 'destroyOnClose'],
    ['open'], ['trigger', 'children', 'footer'], ['root', 'header', 'body', 'footer'], '--svadmin-drawer-',
    ['Prefer DrawerForm over ModalForm for deep linked-entity editing where the parent table must remain visible.']),
  spec('FormEditableTableField', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'pro-crud',
    'AutoForm field adapter for `type: "editable-table"` arrays with cell validation, row append/remove, and structured error mapping.',
    ['name', 'columns', 'minRows', 'maxRows', 'defaultRow', 'validateRow'],
    ['value'], ['actions', 'cell'], ['root', 'table', 'row'], '--svadmin-form-',
    ['Declare `AutoForm` field as `{ type: "editable-table", columns, ... }` rather than nesting a standalone table beside the form.']),
  spec('TableSavedViewsBar', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'data-table',
    'Saved-view switcher for AutoTable supporting named filter/column/density snapshots, persistence, and default-view reset.',
    ['views', 'activeViewId', 'onSelectView', 'onSaveView', 'onDeleteView', 'persistenceKey'],
    ['activeViewId'], ['extra'], ['root', 'view', 'actions'], '--svadmin-table-',
    ['Persist view snapshots with schema versioning so column additions do not invalidate saved filters.']),
  spec('TableDualSummaryFooter', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'data-table',
    'Dual client/server summary footer for AutoTable consuming `serverSummaryRow` for authoritative aggregates alongside page subtotals.',
    ['columns', 'data', 'serverSummaryRow', 'summaryRow', 'loading', 'formatter'],
    [], [], ['root', 'row', 'cell'], '--svadmin-table-',
    ['Render `serverSummaryRow` as the source of truth when pagination/filtering is server-side.']),
  spec('DescriptionList', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'data-display',
    'Key-value detail list with inline `editable` cells, dirty tracking, save/cancel affordances, and semantic label/value slots.',
    ['items', 'columns', 'editable', 'onSave', 'onEditStart', 'bordered', 'size'],
    ['editingKey'], ['label', 'value', 'editor'], ['root', 'item', 'label', 'value'], '--svadmin-descriptions-',
    ['Commit inline edits through DataProvider mutations; show optimistic state only while `onSave` resolves.']),
  spec('EditableTable', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'data-table',
    'Spreadsheet-style editable table with matrix paste from TSV/clipboard, range selection, and batched row commits.',
    ['columns', 'data', 'matrixPaste', 'editable', 'onChange', 'validateCell'],
    ['data'], ['cell', 'toolbar'], ['root', 'table', 'cell'], '--svadmin-grid-',
    ['Sanitize pasted dimensions to visible column count and validate before emitting batched row updates.']),
  spec('Watermark', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'overlay-feedback',
    'Tamper-proof repeating watermark overlay using MutationObserver re-assertion and canvas/SVG fallback against style stripping.',
    ['content', 'font', 'gap', 'rotate', 'opacity', 'tamperProof'],
    [], ['children'], ['root', 'layer'], '--svadmin-watermark-',
    ['Keep `tamperProof` enabled for sensitive exports/screenshots; overlay uses pointer-events: none.']),
  spec('Tour', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'overlay-feedback',
    'Guided product tour with async `beforeStepChange` gating, dynamic target resolution, and resumable progress persistence.',
    ['steps', 'open', 'current', 'beforeStepChange', 'onFinish', 'persistenceKey'],
    ['open', 'current'], ['content', 'actions'], ['root', 'spotlight', 'popover'], '--svadmin-tour-',
    ['Await `beforeStepChange` navigation/prefetch so each target exists before measuring spotlight bounds.']),
  spec('convertExternalDsmThemeToConfig', '@svadmin/ui', '@svadmin/ui/theme-algorithm', UI_STYLE, 'shell-layout',
    'Theme migration converter translating external design-system token maps into SVAdmin `ThemeConfig` seeds and algorithm options.',
    ['tokens', 'mode', 'density', 'colorPrimary', 'borderRadiusPx'],
    [], [], ['root'], '--svadmin-seed-',
    ['Convert external tokens at build/setup time into `ThemeConfig`; never inject arbitrary external token CSS at runtime.']),
  spec('SemanticSlotContract', '@svadmin/ui', '@svadmin/ui', UI_STYLE, 'shell-layout',
    'Unified 77/77 classNames/styles semantic slot contract with `data-svadmin-component` and `data-slot` selectors across components.',
    ['classNames', 'styles', 'data-slot', 'data-svadmin-component'],
    [], [], ['root'], '--svadmin-',
    ['Customize component internals through `classNames` / `styles` semantic slots instead of global descendant selectors.']),
  spec('SurfaceRootProgram', '@svadmin/surface', '@svadmin/surface/openui', SURFACE_STYLE, 'generative-surface',
    'OpenUI 1.0/1.1 arbitrary `root = Widget(...)` program support with positional arguments, local `$var` reactivity, and fail-closed catalog binding.',
    ['program', 'root', 'catalog', 'policy', 'context', 'streaming'],
    [], [], ['surface', 'widget'], '--svadmin-surface-',
    ['Always declare `root = Widget(...)`; arbitrary widget roots are valid as long as catalog/policy whitelists them.']),
  spec('OpenUIEach', '@svadmin/surface', '@svadmin/surface/openui', SURFACE_STYLE, 'generative-surface',
    'Dynamic OpenUI `@Each(rows, "item", Widget(...))` subtree expansion with lexical item scope and keyed reconciliation.',
    ['rows', 'itemName', 'widget', 'key', 'emptyFallback'],
    [], [], ['surface', 'widget'], '--svadmin-surface-',
    ['Use `@Each(rows, "item", Widget(...))` instead of unrolling repeated widgets in model output to keep DSL compact.']),
  spec('OpenUIValidationAst', '@svadmin/surface', '@svadmin/surface/openui', SURFACE_STYLE, 'generative-surface',
    'Recursive zero-eval boolean/arithmetic AST with 9 declarative form validation rules and `context` hydration (no Function/eval).',
    ['ast', 'expression', 'validationRules', 'context', 'hydrateContext', 'rules'],
    [], [], ['surface', 'form'], '--svadmin-surface-',
    ['Only use the declarative AST for expressions; never pass model output into `eval` or `new Function`.']),
  spec('OpenUISurfaceElement', '@svadmin/surface', '@svadmin/surface/openui', SURFACE_STYLE, 'generative-surface',
    'Framework-agnostic `<svadmin-openui-surface>` Web Component registered via `registerOpenUISurfaceCustomElement` with attributes/events.',
    ['spec', 'program', 'catalog', 'registerOpenUISurfaceCustomElement', 'context'],
    [], [], ['surface'], '--svadmin-surface-',
    ['Call `registerOpenUISurfaceCustomElement()` once at app boot and guard against duplicate registration.']),
  spec('OpenUIStatefulCallbacks', '@svadmin/surface', '@svadmin/surface/openui', SURFACE_STYLE, 'generative-surface',
    'Stateful `in_place` interaction callbacks for Lark, DingTalk, WeCom, Slack, and Teams card/bot adapters.',
    ['channel', 'in_place', 'callbackBridge', 'stateKey', 'onCallback'],
    [], [], ['surface', 'card'], '--svadmin-surface-',
    ['Persist card callback state by stateKey before acknowledging in_place updates to keep channel retries idempotent.']),
  spec('OpenUIEmailCompiler', '@svadmin/surface', '@svadmin/surface/openui', SURFACE_STYLE, 'generative-surface',
    'Compiles validated OpenUI programs into table/inline-CSS-safe Email HTML with stripped scripts and bounded image URLs.',
    ['program', 'spec', 'inlineCss', 'sanitizeUrls', 'subject'],
    [], [], ['email'], '--svadmin-surface-',
    ['Compile only through the policy-validated catalog; email output must not include interactive scripts.']),
  spec('A2UIBridge', '@svadmin/surface', '@svadmin/surface/openui', SURFACE_STYLE, 'generative-surface',
    'A2UI v1.0 protocol bridge converting OpenUI surface specs/events to A2UI messages and back with action allowlisting.',
    ['version', 'createA2UIBridge', 'spec', 'onAction', 'encode', 'decode'],
    [], [], ['bridge'], '--svadmin-surface-',
    ['Pin the protocol version explicitly and route all inbound A2UI actions through the surface policy allowlist.']),
  spec('OpenUIQualityTelemetry', '@svadmin/surface', '@svadmin/surface/openui', SURFACE_STYLE, 'generative-surface',
    'Runtime quality telemetry via `createOpenUIQualityTelemetry` tracking parse failures, repair loops, fallbacks, and action outcomes.',
    ['createOpenUIQualityTelemetry', 'onEvent', 'repairCount', 'fallbackRate', 'latencyMs'],
    [], [], ['telemetry'], '--svadmin-surface-',
    ['Emit anonymized structural events; never ship raw user data into telemetry payloads.']),
  spec('Bubble', '@svadmin/ai-elements', '@svadmin/ai-elements', AI_STYLE, 'ai-workspace',
    'Chat message bubble supporting inline `editable` user messages and branching navigation `< 1/N >` across regenerated variants.',
    ['editable', 'branchIndex', 'branchCount', 'onEditSubmit', 'onBranchChange', 'variant'],
    ['editable', 'branchIndex'], ['actions', 'attachments'], ['bubble-root', 'bubble-content', 'bubble-branch'], '--svadmin-ai-',
    ['Pair editing/regeneration with `createConversationBranchTree` so branches retain stable ids and parent links.']),
  spec('BubbleSystem', '@svadmin/ai-elements', '@svadmin/ai-elements', AI_STYLE, 'ai-workspace',
    'Centered system notice bubble for thread boundaries, context resets, and non-conversational status messages.',
    ['content', 'icon', 'tone'], [], ['children'], ['bubble-system'], '--svadmin-ai-',
    ['Keep system notices non-interactive and outside branch navigation semantics.']),
  spec('BubbleDivider', '@svadmin/ai-elements', '@svadmin/ai-elements', AI_STYLE, 'ai-workspace',
    'Thread divider bubble for unread markers, date separators, and retry boundaries inside Conversation.',
    ['label', 'timestamp', 'tone'], [], ['children'], ['bubble-divider'], '--svadmin-ai-',
    ['Use `BubbleDivider` rather than ad-hoc `<hr>` nodes so thread spacing tokens stay consistent.']),
  spec('ConversationBranchTree', '@svadmin/ai-elements', '@svadmin/ai-elements', AI_STYLE, 'ai-workspace',
    'Branch tree utility `createConversationBranchTree` managing edit/regenerate variants, active path selection, and `< 1/N >` traversal.',
    ['createConversationBranchTree', 'messages', 'activeBranchId', 'addBranch', 'selectBranch', 'path'],
    [], [], ['branch-tree'], '--svadmin-ai-',
    ['Treat branches as immutable history; switching branches must not mutate sibling variants.']),
  spec('StreamingMathTables', '@svadmin/ai-elements', '@svadmin/ai-elements', AI_STYLE, 'ai-workspace',
    'Stabilizer `stabilizeStreamingMathAndTables` preventing partial LaTeX and Markdown tables from flickering or collapsing mid-stream.',
    ['stabilizeStreamingMathAndTables', 'content', 'streaming', 'pendingPlaceholder'],
    [], [], ['response'], '--svadmin-ai-',
    ['Run stabilization before rendering streamed markdown so unfinished math delimiters and table pipes keep stable layout.']),
  spec('Sources', '@svadmin/ai-elements', '@svadmin/ai-elements', AI_STYLE, 'ai-workspace',
    'Citation drawer with bidirectional `activeKey` state so inline citation hover/click and source list stay highlighted in sync.',
    ['sources', 'activeKey', 'open', 'title', 'onActiveKeyChange', 'onOpenChange'],
    ['activeKey', 'open'], ['trigger', 'content'], ['sources', 'sources-content', 'source'], '--svadmin-ai-',
    ['Drive citation highlight from a single `activeKey` source of truth to keep inline cards and drawer synced.']),
  spec('ArtifactWorkspace', '@svadmin/ai-elements', '@svadmin/ai-elements', AI_STYLE, 'ai-workspace',
    'Side-by-side artifact workspace with version revisions, diff/rollback, preview tabs, and resizable code/document panes.',
    ['artifacts', 'activeArtifactId', 'activeVersion', 'onRollback', 'onDownload', 'tabs'],
    ['activeArtifactId', 'activeVersion'], ['toolbar', 'preview', 'actions'], ['root', 'header', 'content', 'preview'], '--svadmin-ai-',
    ['Keep artifact revisions append-only and rollback by pointer update so history remains auditable.']),
  spec('VendorChatStream', '@svadmin/ai-elements', '@svadmin/ai-elements', AI_STYLE, 'ai-workspace',
    'Vendor SSE normalizer `adaptVendorChatStream` translating 5 vendor chat stream protocols into one unified delta/event stream.',
    ['adaptVendorChatStream', 'vendor', 'sse', 'onDelta', 'onToolCall', 'onDone', 'signal'],
    [], [], ['stream'], '--svadmin-ai-',
    ['Pass an AbortSignal into `adaptVendorChatStream` and normalize vendor-specific error frames before UI state updates.']),
  spec('InferenceMetricsBar', '@svadmin/ai-elements', '@svadmin/ai-elements', AI_STYLE, 'ai-workspace',
    'Compact inference telemetry bar showing latency, token throughput, cache hits, model id, and estimated cost with locale formatting.',
    ['latencyMs', 'tokensPerSecond', 'inputTokens', 'outputTokens', 'modelId', 'cost'],
    [], ['extra'], ['root', 'metric'], '--svadmin-ai-',
    ['Format cost/throughput with locale-aware helpers and hide unavailable vendor metrics instead of showing zero placeholders.']),
  spec('resolveProgressiveDataPalette', '@svadmin/charts', '@svadmin/charts', UI_STYLE, 'data-display',
    '20-color progressive odd/even categorical data palette resolver (`--color-data-1..20`) with live CSS variable overrides, dark-mode auto-detection, and MutationObserver updates.',
    ['seriesCount', 'mode', 'cssVariables', 'rootElement', 'LIGHT_DATA_PALETTE_20', 'DARK_DATA_PALETTE_20', 'buildDataPaletteCssVariables', 'observeDataPaletteThemeChanges'],
    [], [], ['chart'], '--color-data-',
    ['Use `resolveProgressiveDataPalette(seriesCount)` instead of slicing fixed 8-color arrays so 10+ series keep distinct odd/even contrast.']),
];

export const HORIZON_SEMANTIC_GUIDANCE: readonly string[] = [
  '7. **Horizon-13/14 Component Capabilities**: Use `Trigger alignPoint` + nested popup guard, `FileUpload crop` / `ImageCropModal`, `TagsInput editableTags draggableTags`, `RichSelect`/`TreeSelect` `fallbackLabels` + `resolveMissingLabels`, `NumberInput mode="embed"|"button"`, `ModalForm`/`DrawerForm` `tableActionRef` + `fields`, `FormEditableTableField` (`AutoForm` `"editable-table"`), `TableSavedViewsBar`, `TableDualSummaryFooter serverSummaryRow`, inline-editable `DescriptionList`, matrix-paste `EditableTable`, tamper-proof `Watermark`, async `Tour beforeStepChange`, and `convertExternalDsmThemeToConfig`; all components honor the 77/77 `classNames`/`styles` semantic slot contract.',
  '8. **OpenUI 1.0/1.1 Grammar & Generative Surface**: Arbitrary `root = Widget(...)` programs are valid; expand repeated widgets via `@Each(rows, "item", Widget(...))`; evaluate expressions through the recursive zero-eval boolean/arithmetic AST with 9 declarative form validation rules and `context` hydration; embed via `<svadmin-openui-surface>` (`registerOpenUISurfaceCustomElement`); bridge stateful `in_place` callbacks for Lark/DingTalk/WeCom/Slack/Teams; compile safe Email HTML; bridge A2UI v1.0; and instrument with `createOpenUIQualityTelemetry`.',
  '9. **AI Workbench & Progressive Charts**: Use `Bubble` (`editable`, branching `< 1/N >`) with `BubbleSystem`/`BubbleDivider` and `createConversationBranchTree`; stabilize streaming output with `stabilizeStreamingMathAndTables`; sync citations through bidirectional `Sources activeKey`; open `ArtifactWorkspace`; normalize 5 vendor SSE protocols through `adaptVendorChatStream`; display `InferenceMetricsBar`; and color charts with `resolveProgressiveDataPalette` (`--color-data-1..20`, odd high-contrast steps for <=10 series).',
];

export const HORIZON_DEMO_TEMPLATES: Readonly<Record<string, string>> = {
  'openui-each': `import { SurfaceRenderer } from '@svadmin/surface/svelte';
import { compileOpenUIProgram } from '@svadmin/surface/openui';

const program = [
  '$region = Param("enum", "all", "Region", ["all", "east", "west"])',
  'rows = Query({"resource":"orders","pageSize":20})',
  'root = Widget("Table", {"columns":["code","region","amount"],"rows":rows})',
  'cards = Widget("Grid", {"columns":2}, [@Each(rows, "item", Widget("KpiCard", {"title":item.code,"value":item.amount}))])',
].join('\\n');`,
  'ai-artifact': `import { ArtifactWorkspace, Bubble, Sources, adaptVendorChatStream, stabilizeStreamingMathAndTables } from '@svadmin/ai-elements';

const stream = adaptVendorChatStream(responseBody, { vendor: 'openai-compatible' });
const safeText = stabilizeStreamingMathAndTables(buffer, { streaming: true });

<Bubble editable branchIndex={1} branchCount={3} content={safeText} />
<Sources sources={citations} bind:activeKey />
<ArtifactWorkspace artifacts={artifacts} bind:activeArtifactId />`,
};
