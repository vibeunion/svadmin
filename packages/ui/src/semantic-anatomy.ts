/**
 * 全组件统一语义化 DOM 槽位定制契约（`classNames` 与 `styles`）。
 *
 * 保持纯无头零外部重依赖（不引入 `tailwind-merge`），确保 `@svadmin/ui/semantic-anatomy`
 * 子路径 Gzip 体积严格保持在轻量无头预算内；如需冲突工具类消解可通过 `mergeClassNames` 注入。
 */

export interface SemanticSlotMapRegistry {
  readonly Button: 'root' | 'icon' | 'restriction';
  readonly Badge: 'root' | 'dot';
  readonly Input: 'wrapper' | 'input' | 'prefix' | 'suffix' | 'addonBefore' | 'addonAfter' | 'count';
  readonly Textarea: 'root' | 'textarea' | 'count';
  readonly Select: 'root' | 'trigger' | 'dropdown' | 'listbox' | 'option' | 'tag' | 'header' | 'footer';
  readonly Table: 'root' | 'header' | 'headerCell' | 'viewport' | 'body' | 'row' | 'cell' | 'footer';
  readonly Form: 'root' | 'body' | 'footer';
  readonly FormItem: 'root' | 'label' | 'control' | 'help' | 'error';
  readonly Card: 'root' | 'cover' | 'header' | 'title' | 'action' | 'body' | 'loading';
  readonly Tabs: 'root' | 'bar' | 'list' | 'trigger' | 'content';
  readonly Menu: 'root' | 'list' | 'item' | 'icon' | 'label' | 'submenu';
  readonly Modal: 'overlay' | 'content' | 'header' | 'body' | 'footer' | 'loading' | 'fullscreen' | 'close';
  readonly Drawer: 'overlay' | 'panel' | 'header' | 'content' | 'footer' | 'resizeHandle' | 'loading' | 'close';
  readonly Alert: 'root' | 'icon' | 'title' | 'description' | 'action';
  readonly Tag: 'root' | 'icon' | 'close';
  readonly Pagination: 'root' | 'item' | 'prev' | 'next' | 'jumper' | 'summary';
  readonly DatePicker: 'root' | 'trigger' | 'panel' | 'cell' | 'footer';
  readonly Cascader: 'root' | 'trigger' | 'display' | 'tag' | 'panel' | 'option';
  readonly Tree: 'root' | 'row' | 'indent' | 'switcher' | 'item' | 'label' | 'empty';
  readonly Transfer: 'root' | 'panel' | 'header' | 'search' | 'list' | 'item' | 'operations';
  readonly Steps: 'root' | 'item' | 'action' | 'indicator' | 'title' | 'description' | 'connector';
  readonly Collapse: 'root' | 'item' | 'header' | 'trigger' | 'icon' | 'content' | 'body';
  readonly Timeline: 'root' | 'item' | 'dot' | 'content' | 'time' | 'title' | 'description';
  readonly Trigger: 'root' | 'trigger' | 'popup' | 'arrow';
  readonly Tooltip: 'trigger' | 'content' | 'arrow';
  readonly Popover: 'trigger' | 'content' | 'header' | 'body' | 'arrow';
  readonly Dropdown: 'trigger' | 'content' | 'item' | 'separator';
  readonly Upload: 'root' | 'dropzone' | 'list' | 'item' | 'preview';
  readonly Descriptions: 'root' | 'header' | 'title' | 'extra' | 'table' | 'row' | 'label' | 'content';
  readonly Watermark: 'root' | 'content' | 'overlay';
  readonly Tour: 'mask' | 'spotlight' | 'popover' | 'header' | 'body' | 'footer' | 'indicators';
  readonly Splitter: 'root' | 'panel' | 'bar' | 'collapseTrigger';
  readonly QRCode: 'root' | 'canvas' | 'overlay' | 'status';
  readonly Checkbox: 'root' | 'indicator' | 'label';
  readonly Radio: 'root' | 'item' | 'indicator' | 'label';
  readonly Switch: 'root' | 'thumb' | 'text';
  readonly Slider: 'root' | 'track' | 'range' | 'thumb' | 'mark';
  readonly Rate: 'root' | 'item' | 'icon';
  readonly ColorPicker: 'root' | 'trigger' | 'swatch' | 'panel' | 'gradientBar' | 'presets';
  readonly AutoComplete: 'root' | 'input' | 'dropdown' | 'option' | 'empty';
  readonly TreeSelect: 'root' | 'trigger' | 'tag' | 'dropdown' | 'tree' | 'node';
  readonly Mentions: 'root' | 'textarea' | 'dropdown' | 'option';
  readonly OtpInput: 'root' | 'cell' | 'separator';
  readonly TagsInput: 'root' | 'tag' | 'tagRemove' | 'overflow' | 'input';
  readonly NumberInput: 'root' | 'input' | 'stepper' | 'increment' | 'decrement';
  readonly TimePicker: 'root' | 'trigger' | 'panel' | 'column' | 'cell' | 'footer';
  readonly SegmentedControl: 'root' | 'thumb' | 'item' | 'icon' | 'label';
  readonly SpaceCompact: 'root' | 'item';
  readonly Avatar: 'root' | 'image' | 'fallback' | 'group';
  readonly Empty: 'root' | 'image' | 'title' | 'description' | 'footer';
  readonly Result: 'root' | 'icon' | 'title' | 'subtitle' | 'extra' | 'content';
  readonly Skeleton: 'root' | 'image' | 'text' | 'line';
  readonly Progress: 'root' | 'track' | 'indicator' | 'label';
  readonly Spin: 'root' | 'indicator' | 'tip' | 'content';
  readonly Statistic: 'root' | 'title' | 'value' | 'prefix' | 'suffix';
  readonly Image: 'root' | 'img' | 'placeholder' | 'overlay';
  readonly ImagePreview: 'trigger' | 'stage' | 'img' | 'toolbar' | 'thumbs' | 'close';
  readonly Masonry: 'root' | 'column' | 'item';
  readonly FloatButton: 'anchor' | 'root' | 'icon' | 'text' | 'badge';
  readonly ResizeBox: 'root' | 'content' | 'edge' | 'handle';
  readonly Breadcrumb: 'root' | 'list' | 'item' | 'link' | 'separator';
  readonly Anchor: 'root' | 'ink' | 'link' | 'title';
  readonly Affix: 'root' | 'placeholder' | 'fixed';
  readonly BackTop: 'root' | 'icon';
  readonly PageHeader: 'root' | 'heading' | 'title' | 'subtitle' | 'extra' | 'content' | 'footer';
  readonly AppShell: 'root' | 'header' | 'sidebar' | 'main' | 'footer';
  readonly Sidebar: 'root' | 'header' | 'nav' | 'item' | 'footer' | 'rail';
  readonly MultiTab: 'root' | 'list' | 'tab' | 'close' | 'extra';
  readonly Command: 'root' | 'input' | 'list' | 'group' | 'item' | 'empty' | 'shortcut';
  readonly ContextMenu: 'trigger' | 'content' | 'item' | 'separator' | 'subTrigger';
  readonly AlertDialog: 'overlay' | 'content' | 'header' | 'title' | 'description' | 'footer';
  readonly HoverCard: 'trigger' | 'content' | 'arrow';
  readonly ScrollArea: 'root' | 'viewport' | 'scrollbar' | 'thumb';
  readonly Separator: 'root' | 'label';
  readonly Calendar: 'root' | 'header' | 'grid' | 'row' | 'cell' | 'day';
  readonly Carousel: 'root' | 'viewport' | 'container' | 'slide' | 'prev' | 'next' | 'dots';
  readonly Typography: 'root' | 'content' | 'expand' | 'copy' | 'edit';
  readonly Notification: 'root' | 'icon' | 'title' | 'description' | 'actions' | 'progress' | 'close';
  readonly Toast: 'root' | 'icon' | 'title' | 'description' | 'action' | 'close';
  readonly Popconfirm: 'trigger' | 'content' | 'icon' | 'title' | 'description' | 'actions';
  readonly EditableTable: 'root' | 'header' | 'row' | 'cell' | 'editor' | 'creator';
  readonly ProList: 'root' | 'toolbar' | 'search' | 'alert' | 'list' | 'item' | 'avatar' | 'header' | 'title' | 'description' | 'content' | 'actions' | 'footer';
  readonly QueryFilter: 'root' | 'fields' | 'item' | 'actions' | 'collapseTrigger';
  readonly StepsForm: 'root' | 'steps' | 'step' | 'body' | 'submitter';
  readonly CopilotPanel: 'root' | 'header' | 'contextBar' | 'thread' | 'composer';
  readonly ThoughtChain: 'root' | 'item' | 'icon' | 'header' | 'content' | 'footer';
  readonly PromptInput: 'root' | 'header' | 'textarea' | 'toolbar' | 'submit';
  readonly Bubble: 'root' | 'avatar' | 'header' | 'content' | 'footer' | 'extra';
  readonly SplitGroup: 'root' | 'pane' | 'resizer' | 'handle';
  readonly TreeTable: 'root' | 'toolbar' | 'header' | 'row' | 'cell' | 'indent' | 'switcher' | 'empty';
  readonly CheckCard: 'root' | 'header' | 'avatar' | 'title' | 'description' | 'extra' | 'indicator';
  readonly LightFilter: 'root' | 'item' | 'trigger' | 'clear' | 'dropdown' | 'footer';
  readonly KpiCard: 'root' | 'header' | 'title' | 'value' | 'trend' | 'sparkline' | 'footer';
  readonly Divider: 'root' | 'line' | 'text';
  readonly Countdown: 'root' | 'label' | 'value' | 'separator' | 'suffix';
  readonly TooltipSingleton: 'root' | 'floater' | 'content' | 'arrow';
}

export const MINI_DENSITY_METRICS = Object.freeze({
  controlHeightPx: 24,
  fontSizePx: 12,
  horizontalPaddingPx: 6,
  tableCellVerticalPaddingPx: 2,
  tableCellHorizontalPaddingPx: 8,
} as const);

export function resolveMiniDensityStyleVars(enabled = true): string | undefined {
  if (!enabled) return undefined;
  return '--svadmin-control-height-mini:24px;--svadmin-font-size-mini:12px;--svadmin-control-px-mini:6px;--svadmin-table-cell-py-mini:2px;--svadmin-table-cell-px-mini:8px;';
}

export type SemanticComponentName = keyof SemanticSlotMapRegistry;
export type SemanticSlotsFor<TName extends SemanticComponentName> = SemanticSlotMapRegistry[TName];

export type SemanticSlotValues<TSlot extends string = string> = Partial<
  Readonly<Record<TSlot, string | undefined>>
>;

export type SemanticSlotResolver<
  TSlot extends string = string,
  TProps extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>,
> =
  | SemanticSlotValues<TSlot>
  | ((context: { readonly props: TProps }) => SemanticSlotValues<TSlot> | undefined);

export type SemanticClassNamesConfig = {
  readonly [K in SemanticComponentName]?: SemanticSlotResolver<SemanticSlotsFor<K>>;
};

export type SemanticStylesConfig = {
  readonly [K in SemanticComponentName]?: SemanticSlotResolver<SemanticSlotsFor<K>>;
};

export type SemanticClassMerger = (...parts: readonly (string | undefined)[]) => string;

export function joinSemanticClasses(...parts: readonly (string | undefined)[]): string {
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const part of parts) {
    if (typeof part !== 'string') continue;
    const trimmed = part.trim();
    if (!trimmed) continue;
    for (const tok of trimmed.split(/\s+/u)) {
      if (!tok) continue;
      if (seen.has(tok)) {
        const idx = tokens.indexOf(tok);
        if (idx >= 0) tokens.splice(idx, 1);
      } else {
        seen.add(tok);
      }
      tokens.push(tok);
    }
  }
  return tokens.join(' ');
}

function evaluateSlotResolver<
  TSlot extends string,
  TProps extends Readonly<Record<string, unknown>>,
>(
  resolver: SemanticSlotResolver<TSlot, TProps> | undefined,
  props: TProps,
): SemanticSlotValues<TSlot> | undefined {
  if (!resolver) return undefined;
  if (typeof resolver === 'function') {
    return resolver({ props });
  }
  return resolver;
}

export function joinInlineStyles(...parts: readonly (string | undefined)[]): string | undefined {
  const cleaned = parts
    .map((part) => (typeof part === 'string' ? part.trim().replace(/;+\s*$/u, '') : ''))
    .filter((part) => part.length > 0);
  if (cleaned.length === 0) return undefined;
  return `${cleaned.join('; ')};`;
}

export function mergeSemanticClassNamesConfig(
  parentConfig: SemanticClassNamesConfig | undefined,
  childConfig: SemanticClassNamesConfig | undefined,
  mergeClassNames: SemanticClassMerger = joinSemanticClasses,
): SemanticClassNamesConfig {
  if (!parentConfig) return childConfig ?? {};
  if (!childConfig) return parentConfig;
  const keys = new Set<SemanticComponentName>([
    ...(Object.keys(parentConfig) as SemanticComponentName[]),
    ...(Object.keys(childConfig) as SemanticComponentName[]),
  ]);
  const merged: Partial<Record<SemanticComponentName, SemanticSlotResolver>> = {};
  for (const key of keys) {
    const parentEntry = parentConfig[key] as SemanticSlotResolver | undefined;
    const childEntry = childConfig[key] as SemanticSlotResolver | undefined;
    if (!parentEntry) {
      if (childEntry !== undefined) merged[key] = childEntry;
      continue;
    }
    if (!childEntry) {
      merged[key] = parentEntry;
      continue;
    }
    merged[key] = ({ props }) => {
      const pMap = evaluateSlotResolver(parentEntry, props) ?? {};
      const cMap = evaluateSlotResolver(childEntry, props) ?? {};
      const slots = new Set([...Object.keys(pMap), ...Object.keys(cMap)]);
      const out: Record<string, string | undefined> = {};
      for (const slot of slots) {
        const combined = mergeClassNames(pMap[slot], cMap[slot]);
        if (combined) out[slot] = combined;
      }
      return out;
    };
  }
  return merged as SemanticClassNamesConfig;
}

export function mergeSemanticStylesConfig(
  parentConfig: SemanticStylesConfig | undefined,
  childConfig: SemanticStylesConfig | undefined,
): SemanticStylesConfig {
  if (!parentConfig) return childConfig ?? {};
  if (!childConfig) return parentConfig;
  const keys = new Set<SemanticComponentName>([
    ...(Object.keys(parentConfig) as SemanticComponentName[]),
    ...(Object.keys(childConfig) as SemanticComponentName[]),
  ]);
  const merged: Partial<Record<SemanticComponentName, SemanticSlotResolver>> = {};
  for (const key of keys) {
    const parentEntry = parentConfig[key] as SemanticSlotResolver | undefined;
    const childEntry = childConfig[key] as SemanticSlotResolver | undefined;
    if (!parentEntry) {
      if (childEntry !== undefined) merged[key] = childEntry;
      continue;
    }
    if (!childEntry) {
      merged[key] = parentEntry;
      continue;
    }
    merged[key] = ({ props }) => {
      const pMap = evaluateSlotResolver(parentEntry, props) ?? {};
      const cMap = evaluateSlotResolver(childEntry, props) ?? {};
      const slots = new Set([...Object.keys(pMap), ...Object.keys(cMap)]);
      const out: Record<string, string | undefined> = {};
      for (const slot of slots) {
        const combined = joinInlineStyles(pMap[slot], cMap[slot]);
        if (combined) out[slot] = combined;
      }
      return out;
    };
  }
  return merged as SemanticStylesConfig;
}

export interface ResolveSemanticAnatomyOptions<
  TName extends SemanticComponentName,
  TProps extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>,
> {
  readonly component: TName;
  readonly props?: TProps;
  readonly baseClasses?: Partial<Readonly<Record<SemanticSlotsFor<TName>, string | undefined>>>;
  readonly baseStyles?: Partial<Readonly<Record<SemanticSlotsFor<TName>, string | undefined>>>;
  readonly configClassNames?: SemanticClassNamesConfig | undefined;
  readonly configStyles?: SemanticStylesConfig | undefined;
  readonly classNames?: SemanticSlotResolver<SemanticSlotsFor<TName>, TProps> | undefined;
  readonly styles?: SemanticSlotResolver<SemanticSlotsFor<TName>, TProps> | undefined;
  readonly mergeClassNames?: SemanticClassMerger | undefined;
}

export interface ResolvedSemanticAnatomy<TSlot extends string> {
  readonly classes: Readonly<Record<TSlot, string>>;
  readonly styles: Readonly<Record<TSlot, string | undefined>>;
}

export function resolveSemanticAnatomy<
  TName extends SemanticComponentName,
  TProps extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>,
>(
  options: ResolveSemanticAnatomyOptions<TName, TProps>,
): ResolvedSemanticAnatomy<SemanticSlotsFor<TName>> {
  type Slot = SemanticSlotsFor<TName>;
  const merger = options.mergeClassNames ?? joinSemanticClasses;
  const safeProps = (options.props ?? {}) as TProps;
  const globalClassResolver = options.configClassNames?.[options.component] as
    | SemanticSlotResolver<Slot, TProps>
    | undefined;
  const globalStyleResolver = options.configStyles?.[options.component] as
    | SemanticSlotResolver<Slot, TProps>
    | undefined;

  const gClasses = evaluateSlotResolver(globalClassResolver, safeProps);
  const lClasses = evaluateSlotResolver(options.classNames, safeProps);
  const gStyles = evaluateSlotResolver(globalStyleResolver, safeProps);
  const lStyles = evaluateSlotResolver(options.styles, safeProps);

  const allSlots = new Set<string>([
    ...Object.keys(options.baseClasses ?? {}),
    ...Object.keys(options.baseStyles ?? {}),
    ...Object.keys(gClasses ?? {}),
    ...Object.keys(lClasses ?? {}),
    ...Object.keys(gStyles ?? {}),
    ...Object.keys(lStyles ?? {}),
  ]);

  const classes: Record<string, string> = {};
  const styles: Record<string, string | undefined> = {};

  for (const slotKey of allSlots) {
    const k = slotKey as Slot;
    classes[slotKey] = merger(options.baseClasses?.[k], gClasses?.[k], lClasses?.[k]);
    styles[slotKey] = joinInlineStyles(options.baseStyles?.[k], gStyles?.[k], lStyles?.[k]);
  }

  const classesProxy = new Proxy(classes, {
    get(target, prop) {
      if (typeof prop === 'string' && !(prop in target)) return '';
      return Reflect.get(target, prop);
    },
  }) as Readonly<Record<Slot, string>>;

  return {
    classes: classesProxy,
    styles: styles as Readonly<Record<Slot, string | undefined>>,
  };
}
