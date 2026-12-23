/**
 * 交互式组件文档资产与 AI 上下文卡片生成器（`@svadmin/ui/doc-catalog`）。
 *
 * 将 `componentRegistry`（属性、枚举变体、插槽与状态机）、`GENERATED_COMPONENT_CATALOG`（构建期全量 Svelte 5 AST 索引）、
 * `COMPONENT_TOKEN_REGISTRY`（组件级 `--svadmin-*` 设计变量）与 `SemanticSlotMapRegistry`（`classNames`/`styles` 语义解剖槽位）
 * 汇聚为统一的交互式文档载荷：
 * 1. 自动推导 Playground 控件规格（布尔开关、枚举下拉、文本/数值输入）；
 * 2. 生成零内联魔法色值、遵循 Svelte 5 Runes 规范的最小可运行代码片段；
 * 3. 输出可直接一键复制给编码智能体的 AI Context Prompt 卡片。
 */
import {
  componentRegistry,
  type ComponentPropMetadata,
  type ComponentRegistryDescriptor,
  type ComponentSlotMetadata,
} from './component-registry.js';
import {
  COMPONENT_TOKEN_REGISTRY,
  type ComponentTokenGroup,
  type ComponentTokenSpec,
} from './component-tokens.js';
import {
  GENERATED_COMPONENT_CATALOG,
  type GeneratedCatalogComponentEntry,
} from './generated-component-catalog.js';
import type { SemanticComponentName, SemanticSlotsFor } from './semantic-anatomy.js';

export const SEMANTIC_ANATOMY_SLOT_CATALOG: {
  readonly [K in SemanticComponentName]: readonly SemanticSlotsFor<K>[];
} = Object.freeze({
  Button: ['root', 'icon', 'restriction'],
  Badge: ['root', 'dot'],
  Input: ['wrapper', 'input', 'prefix', 'suffix', 'addonBefore', 'addonAfter', 'count'],
  Textarea: ['root', 'textarea', 'count'],
  Select: ['root', 'trigger', 'dropdown', 'listbox', 'option', 'tag', 'header', 'footer'],
  Table: ['root', 'header', 'headerCell', 'viewport', 'body', 'row', 'cell', 'footer'],
  Form: ['root', 'body', 'footer'],
  FormItem: ['root', 'label', 'control', 'help', 'error'],
  Card: ['root', 'cover', 'header', 'title', 'action', 'body', 'loading'],
  Tabs: ['root', 'bar', 'list', 'trigger', 'content'],
  Menu: ['root', 'list', 'item', 'icon', 'label', 'submenu'],
  Modal: ['overlay', 'content', 'header', 'body', 'footer', 'loading', 'fullscreen', 'close'],
  Drawer: ['overlay', 'panel', 'header', 'content', 'footer', 'resizeHandle', 'loading', 'close'],
  Alert: ['root', 'icon', 'title', 'description', 'action'],
  Tag: ['root', 'icon', 'close'],
  Pagination: ['root', 'item', 'prev', 'next', 'jumper', 'summary'],
  DatePicker: ['root', 'trigger', 'panel', 'cell', 'footer'],
  Cascader: ['root', 'trigger', 'display', 'tag', 'panel', 'option'],
  Tree: ['root', 'row', 'indent', 'switcher', 'item', 'label', 'empty'],
  Transfer: ['root', 'panel', 'header', 'search', 'list', 'item', 'operations'],
  Steps: ['root', 'item', 'action', 'indicator', 'title', 'description', 'connector'],
  Collapse: ['root', 'item', 'header', 'trigger', 'icon', 'content', 'body'],
  Timeline: ['root', 'item', 'dot', 'content', 'time', 'title', 'description'],
  Trigger: ['root', 'trigger', 'popup', 'arrow'],
  Tooltip: ['trigger', 'content', 'arrow'],
  Popover: ['trigger', 'content', 'header', 'body', 'arrow'],
  Dropdown: ['trigger', 'content', 'item', 'separator'],
  Upload: ['root', 'dropzone', 'list', 'item', 'preview'],
  Descriptions: ['root', 'header', 'title', 'extra', 'table', 'row', 'label', 'content'],
  Watermark: ['root', 'content', 'overlay'],
  Tour: ['mask', 'spotlight', 'popover', 'header', 'body', 'footer', 'indicators'],
  Splitter: ['root', 'panel', 'bar', 'collapseTrigger'],
  QRCode: ['root', 'canvas', 'overlay', 'status'],
  Checkbox: ['root', 'indicator', 'label'],
  Radio: ['root', 'item', 'indicator', 'label'],
  Switch: ['root', 'thumb', 'text'],
  Slider: ['root', 'track', 'range', 'thumb', 'mark'],
  Rate: ['root', 'item', 'icon'],
  ColorPicker: ['root', 'trigger', 'swatch', 'panel', 'gradientBar', 'presets'],
  AutoComplete: ['root', 'input', 'dropdown', 'option', 'empty'],
  TreeSelect: ['root', 'trigger', 'tag', 'dropdown', 'tree', 'node'],
  Mentions: ['root', 'textarea', 'dropdown', 'option'],
  OtpInput: ['root', 'cell', 'separator'],
  TagsInput: ['root', 'tag', 'tagRemove', 'overflow', 'input'],
  NumberInput: ['root', 'input', 'stepper', 'increment', 'decrement'],
  TimePicker: ['root', 'trigger', 'panel', 'column', 'cell', 'footer'],
  SegmentedControl: ['root', 'thumb', 'item', 'icon', 'label'],
  SpaceCompact: ['root', 'item'],
  Avatar: ['root', 'image', 'fallback', 'group'],
  Empty: ['root', 'image', 'title', 'description', 'footer'],
  Result: ['root', 'icon', 'title', 'subtitle', 'extra', 'content'],
  Skeleton: ['root', 'image', 'text', 'line'],
  Progress: ['root', 'track', 'indicator', 'label'],
  Spin: ['root', 'indicator', 'tip', 'content'],
  Statistic: ['root', 'title', 'value', 'prefix', 'suffix'],
  Image: ['root', 'img', 'placeholder', 'overlay'],
  ImagePreview: ['trigger', 'stage', 'img', 'toolbar', 'thumbs', 'close'],
  Masonry: ['root', 'column', 'item'],
  FloatButton: ['anchor', 'root', 'icon', 'text', 'badge'],
  ResizeBox: ['root', 'content', 'edge', 'handle'],
  Breadcrumb: ['root', 'list', 'item', 'link', 'separator'],
  Anchor: ['root', 'ink', 'link', 'title'],
  Affix: ['root', 'placeholder', 'fixed'],
  BackTop: ['root', 'icon'],
  PageHeader: ['root', 'heading', 'title', 'subtitle', 'extra', 'content', 'footer'],
  AppShell: ['root', 'header', 'sidebar', 'main', 'footer'],
  Sidebar: ['root', 'header', 'nav', 'item', 'footer', 'rail'],
  MultiTab: ['root', 'list', 'tab', 'close', 'extra'],
  Command: ['root', 'input', 'list', 'group', 'item', 'empty', 'shortcut'],
  ContextMenu: ['trigger', 'content', 'item', 'separator', 'subTrigger'],
  AlertDialog: ['overlay', 'content', 'header', 'title', 'description', 'footer'],
  HoverCard: ['trigger', 'content', 'arrow'],
  ScrollArea: ['root', 'viewport', 'scrollbar', 'thumb'],
  Separator: ['root', 'label'],
  Calendar: ['root', 'header', 'grid', 'row', 'cell', 'day'],
  Carousel: ['root', 'viewport', 'container', 'slide', 'prev', 'next', 'dots'],
  Typography: ['root', 'content', 'expand', 'copy', 'edit'],
  Notification: ['root', 'icon', 'title', 'description', 'actions', 'progress', 'close'],
  Toast: ['root', 'icon', 'title', 'description', 'action', 'close'],
  Popconfirm: ['trigger', 'content', 'icon', 'title', 'description', 'actions'],
  EditableTable: ['root', 'header', 'row', 'cell', 'editor', 'creator'],
  ProList: ['root', 'toolbar', 'search', 'alert', 'list', 'item', 'avatar', 'header', 'title', 'description', 'content', 'actions', 'footer'],
  QueryFilter: ['root', 'fields', 'item', 'actions', 'collapseTrigger'],
  StepsForm: ['root', 'steps', 'step', 'body', 'submitter'],
  CopilotPanel: ['root', 'header', 'contextBar', 'thread', 'composer'],
  ThoughtChain: ['root', 'item', 'icon', 'header', 'content', 'footer'],
  PromptInput: ['root', 'header', 'textarea', 'toolbar', 'submit'],
  Bubble: ['root', 'avatar', 'header', 'content', 'footer', 'extra'],
  SplitGroup: ['root', 'pane', 'resizer', 'handle'],
  TreeTable: ['root', 'toolbar', 'header', 'row', 'cell', 'indent', 'switcher', 'empty'],
  CheckCard: ['root', 'header', 'avatar', 'title', 'description', 'extra', 'indicator'],
  LightFilter: ['root', 'item', 'trigger', 'clear', 'dropdown', 'footer'],
  KpiCard: ['root', 'header', 'title', 'value', 'trend', 'sparkline', 'footer'],
  Divider: ['root', 'line', 'text'],
  Countdown: ['root', 'label', 'value', 'separator', 'suffix'],
  TooltipSingleton: ['root', 'floater', 'content', 'arrow'],
});

const REGISTRY_ID_TO_PASCAL: Readonly<Record<string, string>> = {
  'page-pattern': 'PagePattern',
  'content-page-shell': 'ContentPageShell',
  'content-page-header': 'ContentPageHeader',
  'metric-block': 'MetricBlock',
  'settings-field-row': 'SettingsFieldRow',
  'settings-group': 'SettingsGroup',
  'workspace-layout': 'WorkspaceLayout',
  button: 'Button',
  badge: 'Badge',
  textarea: 'Textarea',
  'section-header': 'SectionHeader',
  'page-toolbar': 'PageToolbar',
  'status-badge': 'StatusBadge',
  card: 'Card',
  alert: 'Alert',
  tabs: 'Tabs',
  dialog: 'Modal',
  sheet: 'Drawer',
  input: 'Input',
  select: 'Select',
  steps: 'Steps',
  collapse: 'Collapse',
  timeline: 'Timeline',
  tree: 'Tree',
  'date-picker': 'DatePicker',
  cascader: 'Cascader',
};

export type PlaygroundControlWidget = 'switch' | 'select' | 'text' | 'number' | 'readonly';

export interface PlaygroundControlSpec {
  readonly prop: string;
  readonly widget: PlaygroundControlWidget;
  readonly required: boolean;
  readonly options?: readonly string[];
  readonly defaultValue?: string | number | boolean;
  readonly description?: string;
}

export interface InteractiveComponentDocPayload {
  readonly id: string;
  readonly displayName: string;
  readonly importPath: string;
  readonly componentSourcePath: string;
  readonly states: readonly string[];
  readonly semanticSlots: readonly string[];
  readonly componentTokens: readonly ComponentTokenSpec[];
  readonly playgroundControls: readonly PlaygroundControlSpec[];
  readonly slots: Readonly<Record<string, ComponentSlotMetadata>>;
  readonly svelte5Snippet: string;
  readonly aiContextPrompt: string;
}

export interface InteractiveDocCatalogManifest {
  readonly version: 'svadmin/interactive-doc-catalog-v1';
  readonly totalComponents: number;
  readonly totalComponentTokens: number;
  readonly items: readonly InteractiveComponentDocPayload[];
}

function toPascalCase(kebabOrName: string): string {
  const mapped = REGISTRY_ID_TO_PASCAL[kebabOrName];
  if (mapped) return mapped;
  return kebabOrName
    .split(/[-_]/u)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function toKebabCase(input: string): string {
  return input
    .trim()
    .replace(/([a-z0-9])([A-Z])/gu, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/gu, '$1-$2')
    .toLowerCase();
}

function mapPropToPlaygroundControl(
  propName: string,
  meta: ComponentPropMetadata,
): PlaygroundControlSpec {
  let widget: PlaygroundControlWidget = 'text';
  if (meta.kind === 'boolean') {
    widget = 'switch';
  } else if (meta.kind === 'enum' && meta.values && meta.values.length > 0) {
    widget = 'select';
  } else if (meta.kind === 'number') {
    widget = 'number';
  } else if (meta.kind === 'callback' || meta.kind === 'string[]') {
    widget = 'readonly';
  }

  return {
    prop: propName,
    widget,
    required: Boolean(meta.required),
    ...(meta.values && meta.values.length > 0 ? { options: [...meta.values] } : {}),
    ...(meta.default !== undefined ? { defaultValue: meta.default } : {}),
    ...(meta.description ? { description: meta.description } : {}),
  };
}

function formatSnippetAttribute(name: string, meta: ComponentPropMetadata): string | null {
  if (name === 'class' || name === 'style' || name === 'classNames' || name === 'styles') return null;
  if (meta.default !== undefined) {
    if (typeof meta.default === 'string') return `${name}="${meta.default}"`;
    return `${name}={${String(meta.default)}}`;
  }
  if (!meta.required) return null;
  if (meta.kind === 'enum' && meta.values?.[0]) return `${name}="${meta.values[0]}"`;
  if (meta.kind === 'number' || meta.kind === 'string | number') return `${name}={128}`;
  if (meta.kind === 'boolean') return `${name}={true}`;
  return `${name}="Sample ${name}"`;
}

function buildSvelte5StarterSnippet(
  displayName: string,
  importPath: string,
  props: Readonly<Record<string, ComponentPropMetadata>>,
  slots: Readonly<Record<string, ComponentSlotMetadata>>,
  semanticSlots: readonly string[],
): string {
  const attrs: string[] = [];
  for (const [propName, meta] of Object.entries(props)) {
    const formatted = formatSnippetAttribute(propName, meta);
    if (formatted) attrs.push(formatted);
    if (attrs.length >= 4) break;
  }
  if (semanticSlots.includes('root')) {
    attrs.push('classNames={{ root: "svadmin-doc-preview" }}');
  }
  const attrSuffix = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
  const hasChildren = 'children' in slots || Object.keys(slots).length > 0;
  const body = hasChildren
    ? `<${displayName}${attrSuffix}>\n  <span>Interactive ${displayName}</span>\n</${displayName}>`
    : `<${displayName}${attrSuffix} />`;

  return `<script lang="ts">\n  import { ${displayName} } from '${importPath}';\n</script>\n\n${body}`;
}

function buildAiContextPrompt(options: {
  readonly displayName: string;
  readonly id: string;
  readonly importPath: string;
  readonly controls: readonly PlaygroundControlSpec[];
  readonly semanticSlots: readonly string[];
  readonly tokens: readonly ComponentTokenSpec[];
  readonly snippet: string;
}): string {
  const propSummary = options.controls
    .filter((c) => c.prop !== 'class')
    .map((c) => {
      const enumPart = c.options ? ` (${c.options.join(' | ')})` : '';
      const defPart = c.defaultValue !== undefined ? ` = ${JSON.stringify(c.defaultValue)}` : '';
      return `- \`${c.prop}\`${c.required ? ' [required]' : ''}${enumPart}${defPart}`;
    })
    .join('\n');

  const slotLine =
    options.semanticSlots.length > 0
      ? `Semantic slots (\`classNames\` / \`styles\`): ${options.semanticSlots.map((s) => `\`${s}\``).join(', ')}`
      : 'Semantic slots: standard `class` prop';

  const tokenLines =
    options.tokens.length > 0
      ? options.tokens.map((t) => `- \`${t.token}\` -> \`${t.cssVar}\` (fallback: \`${t.fallback}\`)`).join('\n')
      : '- Inherits global `--svadmin-*` semantic surface tokens';

  return [
    `### SVAdmin Component Context: ${options.displayName} (\`${options.id}\`)`,
    `Import: \`import { ${options.displayName} } from '${options.importPath}';\``,
    'Rules: Use Svelte 5 Runes (`$props`, `$state`, `$derived`) and snippets (`{#snippet ...}`). Customize visuals via `classNames`/`styles` semantic slots or `--svadmin-*` CSS custom properties — avoid raw hex colors.',
    '',
    'Props:',
    propSummary || '- Native HTML attributes forwarded',
    '',
    slotLine,
    '',
    'Component Tokens:',
    tokenLines,
    '',
    'Starter Snippet:',
    '```svelte',
    options.snippet,
    '```',
  ].join('\n');
}

function assemblePayloadFromDescriptor(
  entry: ComponentRegistryDescriptor,
): InteractiveComponentDocPayload {
  const displayName = toPascalCase(entry.id);
  const semanticSlots =
    displayName in SEMANTIC_ANATOMY_SLOT_CATALOG
      ? SEMANTIC_ANATOMY_SLOT_CATALOG[displayName as SemanticComponentName]
      : [];
  const componentTokens = COMPONENT_TOKEN_REGISTRY.filter(
    (spec) => spec.component.toLowerCase() === displayName.toLowerCase(),
  );
  const playgroundControls = Object.entries(entry.props).map(([propName, meta]) =>
    mapPropToPlaygroundControl(propName, meta),
  );
  const importPath = '@svadmin/ui';
  const svelte5Snippet = buildSvelte5StarterSnippet(
    displayName,
    importPath,
    entry.props,
    entry.slots,
    semanticSlots,
  );
  const aiContextPrompt = buildAiContextPrompt({
    displayName,
    id: entry.id,
    importPath,
    controls: playgroundControls,
    semanticSlots,
    tokens: componentTokens,
    snippet: svelte5Snippet,
  });

  return {
    id: entry.id,
    displayName,
    importPath,
    componentSourcePath: entry.component,
    states: [...entry.states],
    semanticSlots: [...semanticSlots],
    componentTokens,
    playgroundControls,
    slots: { ...entry.slots },
    svelte5Snippet,
    aiContextPrompt,
  };
}

function snippetsToSlotsMap(
  snippetNames: readonly string[],
): Readonly<Record<string, ComponentSlotMetadata>> {
  const out: Record<string, ComponentSlotMetadata> = {};
  for (const name of snippetNames) {
    out[name] = { kind: 'snippet' };
  }
  return out;
}

function assembleGeneratedPayload(
  gen: GeneratedCatalogComponentEntry,
): InteractiveComponentDocPayload {
  const displayName = gen.displayName;
  const semanticSlots =
    displayName in SEMANTIC_ANATOMY_SLOT_CATALOG
      ? SEMANTIC_ANATOMY_SLOT_CATALOG[displayName as SemanticComponentName]
      : gen.anatomySlots;
  const componentTokens = COMPONENT_TOKEN_REGISTRY.filter(
    (spec) => spec.component.toLowerCase() === displayName.toLowerCase(),
  );
  const playgroundControls = Object.entries(gen.props).map(([propName, meta]) =>
    mapPropToPlaygroundControl(propName, meta),
  );
  const slots = snippetsToSlotsMap(gen.snippets);
  const svelte5Snippet = buildSvelte5StarterSnippet(
    displayName,
    gen.importPath,
    gen.props,
    slots,
    semanticSlots,
  );
  const aiContextPrompt = buildAiContextPrompt({
    displayName,
    id: gen.id,
    importPath: gen.importPath,
    controls: playgroundControls,
    semanticSlots,
    tokens: componentTokens,
    snippet: svelte5Snippet,
  });

  return {
    id: gen.id,
    displayName,
    importPath: gen.importPath,
    componentSourcePath: gen.sourcePath,
    states: ['default'],
    semanticSlots: [...semanticSlots],
    componentTokens,
    playgroundControls,
    slots,
    svelte5Snippet,
    aiContextPrompt,
  };
}

function assembleTokenOnlyPayload(
  group: ComponentTokenGroup,
  astMatch?: GeneratedCatalogComponentEntry,
): InteractiveComponentDocPayload {
  if (astMatch) {
    return assembleGeneratedPayload(astMatch);
  }
  const id = toKebabCase(group);
  const semanticSlots =
    group in SEMANTIC_ANATOMY_SLOT_CATALOG
      ? SEMANTIC_ANATOMY_SLOT_CATALOG[group as SemanticComponentName]
      : [];
  const componentTokens = COMPONENT_TOKEN_REGISTRY.filter((spec) => spec.component === group);
  const importPath = '@svadmin/ui';
  const svelte5Snippet = buildSvelte5StarterSnippet(group, importPath, {}, {}, semanticSlots);
  const aiContextPrompt = buildAiContextPrompt({
    displayName: group,
    id,
    importPath,
    controls: [],
    semanticSlots,
    tokens: componentTokens,
    snippet: svelte5Snippet,
  });

  return {
    id,
    displayName: group,
    importPath,
    componentSourcePath: `@svadmin/ui/components/${group}.svelte`,
    states: ['default'],
    semanticSlots: [...semanticSlots],
    componentTokens,
    playgroundControls: [],
    slots: {},
    svelte5Snippet,
    aiContextPrompt,
  };
}

let cachedPayloads: readonly InteractiveComponentDocPayload[] | null = null;

export function listInteractiveComponentDocPayloads(): readonly InteractiveComponentDocPayload[] {
  if (cachedPayloads) return cachedPayloads;
  const payloads: InteractiveComponentDocPayload[] = [];
  const coveredGroups = new Set<string>();
  const generatedByLower = new Map<string, GeneratedCatalogComponentEntry>();
  for (const gen of GENERATED_COMPONENT_CATALOG) {
    generatedByLower.set(gen.displayName.toLowerCase(), gen);
  }

  for (const entry of componentRegistry) {
    const payload = assemblePayloadFromDescriptor(entry);
    payloads.push(payload);
    coveredGroups.add(payload.displayName.toLowerCase());
  }

  const tokenGroups = new Set<ComponentTokenGroup>(
    COMPONENT_TOKEN_REGISTRY.map((spec) => spec.component),
  );
  for (const group of tokenGroups) {
    if (!coveredGroups.has(group.toLowerCase())) {
      payloads.push(assembleTokenOnlyPayload(group, generatedByLower.get(group.toLowerCase())));
      coveredGroups.add(group.toLowerCase());
    }
  }

  for (const gen of GENERATED_COMPONENT_CATALOG) {
    const key = gen.displayName.toLowerCase();
    if (!coveredGroups.has(key)) {
      payloads.push(assembleGeneratedPayload(gen));
      coveredGroups.add(key);
    }
  }

  cachedPayloads = payloads;
  return payloads;
}

export function buildInteractiveComponentDocPayload(
  componentIdOrName: string,
): InteractiveComponentDocPayload | null {
  const query = componentIdOrName.trim().toLowerCase();
  if (!query) return null;
  const queryKebab = toKebabCase(componentIdOrName);
  const all = listInteractiveComponentDocPayloads();
  return (
    all.find(
      (item) =>
        item.id.toLowerCase() === query ||
        item.id.toLowerCase() === queryKebab ||
        item.displayName.toLowerCase() === query,
    ) ?? null
  );
}

export function createInteractiveDocCatalogManifest(): InteractiveDocCatalogManifest {
  const items = listInteractiveComponentDocPayloads();
  return {
    version: 'svadmin/interactive-doc-catalog-v1',
    totalComponents: items.length,
    totalComponentTokens: COMPONENT_TOKEN_REGISTRY.length,
    items,
  };
}
