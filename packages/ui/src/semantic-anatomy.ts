import { cn } from './utils.js';

/**
 * 全组件统一语义化 DOM 槽位定制契约（`classNames` 与 `styles`）。
 *
 * 同时支持：
 * 1. 组件局部传入静态对象或基于实时 `props` 的动态函数 `({ props }) => ({ root, ... })`；
 * 2. `<ConfigProvider semanticClassNames={...} semanticStyles={...}>` 全局或嵌套子树级统一注入；
 * 3. 多层嵌套 `ConfigProvider` 与组件局部覆盖按“祖先 -> 子树 -> 组件显式属性”顺序确定性合并。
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
  readonly Tooltip: 'trigger' | 'content' | 'arrow';
  readonly Popover: 'trigger' | 'content' | 'header' | 'body' | 'arrow';
  readonly Dropdown: 'trigger' | 'content' | 'item' | 'separator';
  readonly Upload: 'root' | 'dropzone' | 'list' | 'item' | 'preview';
  readonly Descriptions: 'root' | 'header' | 'title' | 'extra' | 'table' | 'row' | 'label' | 'content';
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
        const combined = cn(pMap[slot], cMap[slot]);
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
    classes[slotKey] = cn(options.baseClasses?.[k], gClasses?.[k], lClasses?.[k]);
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
