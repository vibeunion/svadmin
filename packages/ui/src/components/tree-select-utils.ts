import type { ControlVariant } from './component-config.js';
import { isRtlDirection } from './component-config.js';
import {
  remapTreeFieldNames,
  resolveTreeCheckedValue,
  type CheckedStrategy,
  type TreeDataSimpleMode,
  type TreeFieldNames,
} from './tree-utils.js';

export interface TreeSelectOption {
  value?: string | number;
  key?: string | number;
  label?: string;
  title?: string;
  children?: TreeSelectOption[];
  hasChildren?: boolean;
  disabled?: boolean;
  expanded?: boolean;
  [key: string]: unknown;
}

export interface TreeSelectProps {
  id?: string | undefined;
  ariaLabel?: string | undefined;
  describedby?: string | undefined;
  invalid?: boolean | undefined;
  options?: TreeSelectOption[] | undefined;
  fallbackLabels?: Readonly<Record<string, string>> | undefined;
  resolveMissingLabels?: ((missingValues: readonly string[]) => Promise<Readonly<Record<string, string>>> | Readonly<Record<string, string>>) | undefined;
  treeData?: TreeSelectOption[] | undefined;
  data?: TreeSelectOption[] | undefined;
  treeDataSimpleMode?: TreeDataSimpleMode | undefined;
  value?: string | number | (string | number)[] | undefined;
  multiple?: boolean | undefined;
  treeCheckable?: boolean | undefined;
  maxTagCount?: number | 'responsive' | undefined;
  maxCount?: number | undefined;
  onMaxCountExceed?: ((attemptedKeys: (string | number)[], maxCount: number) => void) | undefined;
  checkStrictly?: boolean | undefined;
  treeCheckStrictly?: boolean | undefined;
  onSearch?: ((query: string) => void | Promise<void>) | undefined;
  searchDebounceMs?: number | undefined;
  placeholder?: string | undefined;
  searchable?: boolean | undefined;
  showSearch?: boolean | undefined;
  onlyLeafSelectable?: boolean | undefined;
  disabled?: boolean | undefined;
  showCheckedStrategy?: CheckedStrategy | undefined;
  checkedStrategy?: CheckedStrategy | undefined;
  allowClear?: boolean | undefined;
  loadChildren?: ((node: TreeSelectOption) => Promise<TreeSelectOption[]>) | undefined;
  loadMore?: ((node: TreeSelectOption) => Promise<TreeSelectOption[]>) | undefined;
  virtualized?: boolean | undefined;
  itemHeight?: number | undefined;
  viewportHeight?: number | undefined;
  size?: 'mini' | 'small' | 'default' | 'large' | undefined;
  variant?: ControlVariant | undefined;
  fieldNames?: TreeFieldNames | undefined;
  class?: string | undefined;
  defaultValue?: string | number | (string | number)[] | undefined;
  onchange?: (value: string | number | (string | number)[] | undefined) => void;
  onChange?: (value: string | number | (string | number)[] | undefined) => void;
}

/** 归一化后 value / label 一定存在，渲染层按这个类型收窄。 */
export type NormalizedTreeSelectOption = TreeSelectOption & {
  value: string | number;
  label: string;
  children?: NormalizedTreeSelectOption[] | undefined;
};

export interface VisibleTreeSelectNode {
  node: NormalizedTreeSelectOption;
  level: number;
  position: number;
  size: number;
}

/** 归一化后的键：宿主可以用 value 或 key，缺省退化为空串。 */
export function optionKey(option: TreeSelectOption): string | number {
  return option.value ?? option.key ?? '';
}

export function normalizeTreeNodes(nodes: TreeSelectOption[]): NormalizedTreeSelectOption[] {
  let changed = false;
  const next = nodes.map((node) => {
    const needsVal = node.value === undefined && node.key !== undefined;
    const needsLab = node.label === undefined && node.title !== undefined;
    const children = node.children ? normalizeTreeNodes(node.children) : undefined;
    if (needsVal || needsLab || (children !== undefined && children !== node.children)) {
      changed = true;
      const nextChildren = children ?? node.children;
      return {
        ...node,
        value: node.value ?? node.key ?? '',
        label: node.label ?? node.title ?? String(optionKey(node) ?? node.key ?? ''),
        ...(nextChildren === undefined ? {} : { children: nextChildren }),
      };
    }
    return node as NormalizedTreeSelectOption;
  });
  return (changed ? next : nodes) as NormalizedTreeSelectOption[];
}

export function buildTreeOptionMap(nodes: readonly TreeSelectOption[]): Map<string | number, TreeSelectOption> {
  const map = new Map<string | number, TreeSelectOption>();
  function traverse(items: readonly TreeSelectOption[]) {
    for (const node of items) {
      map.set(optionKey(node) ?? node.key ?? '', node);
      if (node.children) traverse(node.children);
    }
  }
  traverse(nodes);
  return map;
}

/** 禁用状态沿完整数据树传播，搜索裁剪不能重新启用后代。 */
export function collectDisabledTreeValues(nodes: readonly TreeSelectOption[]): Set<string | number> {
  const keys = new Set<string | number>();
  function visit(items: readonly TreeSelectOption[], inherited: boolean): void {
    for (const node of items) {
      const unavailable = inherited || node.disabled === true;
      if (unavailable) keys.add(optionKey(node));
      if (node.children) visit(node.children, unavailable);
    }
  }
  visit(nodes, false);
  return keys;
}

export function hasTreeChildren(node: TreeSelectOption): boolean {
  return Boolean(node.hasChildren ?? (node.children && node.children.length > 0));
}

export function selectableTreeLeaves(node: TreeSelectOption): TreeSelectOption[] {
  if (node.disabled) return [];
  if (!hasTreeChildren(node)) return [node];
  if (!node.children) return [];
  return (node.children ?? []).flatMap(selectableTreeLeaves);
}

export function hasUnloadedTreeDescendants(node: TreeSelectOption): boolean {
  if (node.disabled || !hasTreeChildren(node)) return false;
  if (!node.children) return true;
  return node.children.some(hasUnloadedTreeDescendants);
}

export function updateTreeOptionsChildren(
  nodes: TreeSelectOption[],
  target: string | number,
  children: TreeSelectOption[],
): NormalizedTreeSelectOption[] {
  let changed = false;
  const next = nodes.map((node) => {
    if (optionKey(node) === target) {
      changed = true;
      return { ...node, children, hasChildren: children.length > 0 };
    }
    if (!node.children) return node;
    const updated = updateTreeOptionsChildren(node.children, target, children);
    if (updated === node.children) return node;
    changed = true;
    return { ...node, children: updated };
  });
  return (changed ? next : nodes) as NormalizedTreeSelectOption[];
}

export function findTreeParent(
  nodes: readonly TreeSelectOption[],
  target: string | number,
  parent?: TreeSelectOption,
): TreeSelectOption | undefined {
  for (const node of nodes) {
    if (optionKey(node) === target) return parent;
    const match = node.children ? findTreeParent(node.children, target, node) : undefined;
    if (match) return match;
  }
  return undefined;
}

export function treeSelectKey(value: string | number): string {
  return `${typeof value}:${String(value)}`;
}

export function treeSelectNodeId(instanceId: string, value: string | number): string {
  return `${instanceId}-node-${treeSelectKey(value).split('').map((unit) => unit.charCodeAt(0).toString(16)).join('-')}`;
}

export function flattenVisibleTreeNodes(
  visibleOptions: readonly NormalizedTreeSelectOption[],
  isExpanded: (node: TreeSelectOption) => boolean,
): VisibleTreeSelectNode[] {
  const result: VisibleTreeSelectNode[] = [];
  function visit(nodes: readonly NormalizedTreeSelectOption[], level: number): void {
    nodes.forEach((node, index) => {
      result.push({ node, level, position: index + 1, size: nodes.length });
      if (hasTreeChildren(node) && isExpanded(node) && node.children) {
        visit(node.children, level + 1);
      }
    });
  }
  visit(visibleOptions, 0);
  return result;
}

export function subtreeLacksTreeLoadCapability(
  node: TreeSelectOption,
  optionMap: ReadonlyMap<string | number, TreeSelectOption>,
  hasLoader: boolean,
  depth = 0,
): boolean {
  const current = optionMap.get(optionKey(node)) ?? node;
  if (current.disabled || depth > 64) return false;
  if (hasTreeChildren(current) && !current.children) return !hasLoader;
  return (current.children ?? []).some((child) =>
    subtreeLacksTreeLoadCapability(child, optionMap, hasLoader, depth + 1),
  );
}

export function isTreeNodeSelectedHelper(options: {
  node: TreeSelectOption;
  optionMap: ReadonlyMap<string | number, TreeSelectOption>;
  checkStrictly: boolean;
  multiple: boolean;
  isSelected: (key: string | number) => boolean;
}): boolean {
  const resolved = options.optionMap.get(optionKey(options.node)) ?? options.node;
  if (options.checkStrictly || !options.multiple || !hasTreeChildren(resolved)) {
    return options.isSelected(optionKey(resolved));
  }
  const leaves = selectableTreeLeaves(resolved);
  return leaves.length > 0 && !hasUnloadedTreeDescendants(resolved) && leaves.every((leaf) => options.isSelected(optionKey(leaf)));
}

export function isTreeNodePartiallySelectedHelper(options: {
  node: TreeSelectOption;
  optionMap: ReadonlyMap<string | number, TreeSelectOption>;
  checkStrictly: boolean;
  multiple: boolean;
  isSelected: (key: string | number) => boolean;
}): boolean {
  const resolved = options.optionMap.get(optionKey(options.node)) ?? options.node;
  if (options.checkStrictly || !options.multiple || !hasTreeChildren(resolved)) return false;
  const leaves = selectableTreeLeaves(resolved);
  const count = leaves.filter((leaf) => options.isSelected(optionKey(leaf))).length;
  return count > 0 && (count < leaves.length || hasUnloadedTreeDescendants(resolved));
}

export interface TreeKeydownContext {
  event: KeyboardEvent;
  node: TreeSelectOption;
  expanded: boolean;
  optionMap: ReadonlyMap<string | number, TreeSelectOption>;
  flatVisibleNodes: readonly VisibleTreeSelectNode[];
  disabled: boolean;
  disabledValues: ReadonlySet<string | number>;
  searchQuery: string;
  optionsRoot: readonly TreeSelectOption[];
  isRetrying: (key: string | number) => boolean;
  hasError: (key: string | number) => boolean;
  lacksCapability: (node: TreeSelectOption) => boolean;
  onAddCapabilityError: (key: string | number) => void;
  onRetry: (sourceNode: TreeSelectOption, event: Event) => void;
  onSelect: (node: TreeSelectOption) => void;
  onFocusNode: (key: string | number) => void;
  onEnsureChildren: (node: TreeSelectOption) => void;
  onToggleExpandAsync: (node: TreeSelectOption) => void;
  onToggleExpand: (key: string | number) => void;
}

export function routeTreeSelectKeydown(ctx: TreeKeydownContext): void {
  const { event, node, expanded } = ctx;
  if (event.target !== event.currentTarget || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return;
  }
  const key = optionKey(node);
  const sourceNode = ctx.optionMap.get(key) ?? node;
  const nodeHasChildren = hasTreeChildren(sourceNode);

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (ctx.isRetrying(key)) return;
    if (ctx.hasError(key)) ctx.onRetry(sourceNode, event);
    else ctx.onSelect(node);
    return;
  }

  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const index = ctx.flatVisibleNodes.findIndex((entry) => optionKey(entry.node) === key);
    const offset = event.key === 'ArrowDown' ? 1 : -1;
    const target = ctx.flatVisibleNodes[index + offset];
    if (target) ctx.onFocusNode(optionKey(target.node));
    return;
  }

  if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    const target = event.key === 'Home'
      ? ctx.flatVisibleNodes[0]
      : ctx.flatVisibleNodes[ctx.flatVisibleNodes.length - 1];
    if (target) ctx.onFocusNode(optionKey(target.node));
    return;
  }

  const isRtl = isRtlDirection(event.currentTarget as Element | null);
  const openKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
  const closeKey = isRtl ? 'ArrowRight' : 'ArrowLeft';

  if (event.key === openKey && nodeHasChildren) {
    event.preventDefault();
    const sourceKey = optionKey(sourceNode);
    if (ctx.disabled || ctx.disabledValues.has(sourceKey)) return;
    if (ctx.searchQuery.trim() && !sourceNode.children) {
      if (ctx.lacksCapability(sourceNode)) ctx.onAddCapabilityError(sourceKey);
      else ctx.onEnsureChildren(sourceNode);
    } else if (!expanded) {
      ctx.onToggleExpandAsync(sourceNode);
    } else {
      const index = ctx.flatVisibleNodes.findIndex((entry) => optionKey(entry.node) === key);
      const current = ctx.flatVisibleNodes[index];
      const next = ctx.flatVisibleNodes[index + 1];
      if (current && next && next.level > current.level) ctx.onFocusNode(optionKey(next.node));
    }
    return;
  }

  if (event.key === closeKey) {
    event.preventDefault();
    if (nodeHasChildren && expanded) ctx.onToggleExpand(key);
    else {
      const parent = findTreeParent(ctx.optionsRoot, key);
      if (parent) ctx.onFocusNode(optionKey(parent));
    }
  }
}

export function computeTreeVirtualWindow<T>(options: {
  flatVisibleNodes: readonly T[];
  itemHeight: number;
  viewportHeight: number;
  virtualized: boolean;
  treeScrollTop: number;
}): {
  rowHeight: number;
  windowHeight: number;
  shouldVirtualize: boolean;
  totalHeight: number;
  clampedScrollTop: number;
  virtualStart: number;
  virtualEnd: number;
  renderedNodes: readonly T[];
} {
  const rowHeight = Number.isSafeInteger(options.itemHeight) && options.itemHeight >= 32 && options.itemHeight <= 100
    ? options.itemHeight
    : 36;
  const windowHeight = Number.isSafeInteger(options.viewportHeight) && options.viewportHeight >= 120 && options.viewportHeight <= 800
    ? options.viewportHeight
    : 280;
  const shouldVirtualize = options.virtualized && options.flatVisibleNodes.length >= 200;
  const totalHeight = options.flatVisibleNodes.length * rowHeight;
  const clampedScrollTop = Math.max(0, Math.min(options.treeScrollTop, totalHeight - windowHeight));
  const virtualStart = Math.max(0, Math.floor(clampedScrollTop / rowHeight) - 5);
  const virtualEnd = Math.min(
    options.flatVisibleNodes.length,
    Math.ceil((clampedScrollTop + windowHeight) / rowHeight) + 5,
  );
  const renderedNodes = shouldVirtualize
    ? options.flatVisibleNodes.slice(virtualStart, virtualEnd)
    : options.flatVisibleNodes;
  return {
    rowHeight,
    windowHeight,
    shouldVirtualize,
    totalHeight,
    clampedScrollTop,
    virtualStart,
    virtualEnd,
    renderedNodes,
  };
}

export async function focusTreeSelectElement(options: {
  valueToFocus: string | number;
  flatVisibleNodes: readonly VisibleTreeSelectNode[];
  shouldVirtualize: boolean;
  treeRoot: HTMLElement | undefined;
  rowHeight: number;
  windowHeight: number;
  totalHeight: number;
  getScrollTop: () => number;
  setScrollTop: (next: number) => void;
  tickFn: () => Promise<void>;
  isStillOpen: () => boolean;
}): Promise<void> {
  const index = options.flatVisibleNodes.findIndex((entry) => optionKey(entry.node) === options.valueToFocus);
  if (index < 0) return;
  if (options.shouldVirtualize && options.treeRoot) {
    const top = index * options.rowHeight;
    const currentTop = options.getScrollTop();
    if (top < currentTop || top + options.rowHeight > currentTop + options.windowHeight) {
      const nextTop = Math.max(0, Math.min(top, options.totalHeight - options.windowHeight));
      options.setScrollTop(nextTop);
      options.treeRoot.scrollTop = nextTop;
      await options.tickFn();
    }
  }
  if (!options.isStillOpen()) return;
  const element = options.treeRoot?.querySelector<HTMLElement>(
    `[data-tree-key="${CSS.escape(treeSelectKey(options.valueToFocus))}"]`,
  );
  element?.focus();
}

export async function runTreeSubtreeSelectionLoad<TAttempt>(options: {
  rootKey: string | number;
  attempt: TAttempt;
  getOptionMap: () => ReadonlyMap<string | number, TreeSelectOption>;
  isCurrent: (attempt: TAttempt) => boolean;
  lacksCapability: (node: TreeSelectOption) => boolean;
  ensureChildren: (node: TreeSelectOption, attempt: TAttempt) => Promise<boolean>;
  onMissingCapability: (rootKey: string | number) => void;
  onSelectionError: (rootKey: string | number) => void;
  onCommitLoaded: (loaded: TreeSelectOption) => void;
  onFinally: () => void;
}): Promise<void> {
  let visited = 0;
  let requests = 0;
  let missingCapability = false;

  // 级联加载有界且只在全部成功后写入选择；搜索裁剪不改变选择范围。
  async function loadSubtree(key: string | number, depth: number): Promise<boolean> {
    if (!options.isCurrent(options.attempt)) return false;
    const currentNode = options.getOptionMap().get(key);
    if (!currentNode || ++visited > 10000 || depth > 64) return false;
    if (currentNode.disabled) return true;
    if (currentNode.hasChildren && !currentNode.children) {
      if (options.lacksCapability(currentNode)) {
        missingCapability = true;
        return false;
      }
      if (++requests > 100 || !(await options.ensureChildren(currentNode, options.attempt))) {
        return false;
      }
    }
    if (!options.isCurrent(options.attempt)) return false;
    const loaded = options.getOptionMap().get(key);
    if (!loaded) return false;
    for (const child of loaded.children ?? []) {
      if (!(await loadSubtree(optionKey(child), depth + 1))) return false;
    }
    return true;
  }

  try {
    if (!(await loadSubtree(options.rootKey, 0))) {
      if (options.isCurrent(options.attempt)) {
        if (missingCapability) options.onMissingCapability(options.rootKey);
        else options.onSelectionError(options.rootKey);
      }
      return;
    }
    if (options.isCurrent(options.attempt)) {
      const loaded = options.getOptionMap().get(options.rootKey);
      if (loaded) options.onCommitLoaded(loaded);
    }
  } finally {
    options.onFinally();
  }
}

export function ownerTreeItemElement(event: Event): HTMLElement | null {
  if (!(event.currentTarget instanceof HTMLElement)) return null;
  return event.currentTarget.closest<HTMLElement>('[role="treeitem"]')
    ?? event.currentTarget.closest<HTMLElement>('[data-tree-row]')?.querySelector<HTMLElement>('[role="treeitem"]')
    ?? null;
}

export function computeTreeMultipleSelectionNext(options: {
  keys: (string | number)[];
  forceRemove?: boolean | undefined;
  checkStrictly: boolean;
  selectedValues: (string | number)[];
  selectedLeafSet: ReadonlySet<string | number>;
  isSelected: (key: string | number) => boolean;
  effectiveOptions: NormalizedTreeSelectOption[];
  optionMap: ReadonlyMap<string | number, TreeSelectOption>;
  disabledValues: ReadonlySet<string | number>;
  showCheckedStrategy: CheckedStrategy;
}): (string | number)[] {
  const { keys, forceRemove, checkStrictly, selectedValues } = options;
  if (checkStrictly) {
    const target = new Set(keys);
    const selectedSet = new Set(selectedValues);
    const shouldRemove = forceRemove ?? keys.every((k) => selectedSet.has(k));
    return shouldRemove
      ? selectedValues.filter((v) => !target.has(v))
      : [...selectedValues, ...keys.filter((k) => !selectedSet.has(k))];
  }
  const nextLeaves = new Set(options.selectedLeafSet);
  const shouldRemove = forceRemove ?? (keys.length > 0 && keys.every((k) => options.isSelected(k)));
  for (const k of keys) {
    if (shouldRemove) nextLeaves.delete(k);
    else nextLeaves.add(k);
  }
  return resolveTreeCheckedValue(
    nextLeaves,
    selectedValues,
    options.effectiveOptions,
    options.optionMap,
    hasTreeChildren,
    optionKey,
    (n) => n.children,
    (n) => options.disabledValues.has(optionKey(n)),
    hasUnloadedTreeDescendants,
    options.showCheckedStrategy,
  );
}

export function pruneStaleTreeLoads<
  TRequest extends { treeEpoch: number; loader: TreeSelectProps['loadChildren']; selection: unknown },
>(options: {
  unavailable: boolean;
  treeEpoch: number;
  loader: TreeSelectProps['loadChildren'];
  disabledValues: ReadonlySet<string | number>;
  optionMap: ReadonlyMap<string | number, TreeSelectOption>;
  loads: Map<string | number, TRequest>;
  loadingValues: Set<string | number>;
  loadErrors: Map<string | number, TRequest>;
  capabilityErrors: Set<string | number>;
  selectionAttempt: unknown;
  clearSelectionAttempt: () => void;
  subtreeLacksCapability: (node: TreeSelectOption) => boolean;
}): void {
  const { unavailable, treeEpoch, loader, disabledValues, optionMap } = options;
  for (const [key, request] of options.loads) {
    if (unavailable || disabledValues.has(key) || request.treeEpoch !== treeEpoch || loader !== request.loader) {
      if (request.selection === options.selectionAttempt) options.clearSelectionAttempt();
      options.loads.delete(key);
      options.loadingValues.delete(key);
      options.loadErrors.delete(key);
    }
  }
  for (const [key, request] of options.loadErrors) {
    if (unavailable || disabledValues.has(key) || request.treeEpoch !== treeEpoch || loader !== request.loader) {
      options.loadErrors.delete(key);
    }
  }
    for (const key of [...options.capabilityErrors]) {
    const current = optionMap.get(key);
    if (unavailable || disabledValues.has(key) || !current || !options.subtreeLacksCapability(current)) {
      options.capabilityErrors.delete(key);
    }
  }
}

export interface TreeSelectionAttempt {
  key: string | number;
  epoch: number;
  loader: TreeSelectProps['loadChildren'];
  value: TreeSelectProps['value'];
}

export interface TreeChildLoad {
  node: TreeSelectOption;
  loader: NonNullable<TreeSelectProps['loadChildren']>;
  treeEpoch: number;
  selection: TreeSelectionAttempt | undefined;
  promise: Promise<boolean>;
  retrying: boolean;
}

export async function runEnsureTreeChildren(options: {
  node: TreeSelectOption;
  selection: TreeSelectionAttempt | undefined;
  isMounted: () => boolean;
  isDisabled: () => boolean;
  getDisabledValues: () => ReadonlySet<string | number>;
  getOptionMap: () => ReadonlyMap<string | number, TreeSelectOption>;
  getTreeEpoch: () => number;
  getLoader: () => TreeSelectProps['loadChildren'];
  isSameOptionsReference: () => boolean;
  loads: Map<string | number, TreeChildLoad>;
  loadingValues: Set<string | number>;
  loadErrors: Map<string | number, TreeChildLoad>;
  onApplyChildren: (key: string | number, children: TreeSelectOption[]) => void;
}): Promise<boolean> {
  const key = optionKey(options.node);
  if (!options.isMounted() || options.isDisabled() || options.getDisabledValues().has(key)) return false;
  const existing = options.loads.get(key);
  if (existing) {
    if (options.selection) existing.selection = options.selection;
    return existing.promise;
  }
  if (options.loadingValues.has(key)) return false;
  if (!options.node.hasChildren || options.node.children) return true;
  const currentNode = options.getOptionMap().get(key);
  const loader = options.getLoader();
  if (!loader || !currentNode) return false;
  const request: TreeChildLoad = {
    node: currentNode,
    loader,
    treeEpoch: options.getTreeEpoch(),
    selection: options.selection,
    promise: Promise.resolve(false),
    retrying: false,
  };
  options.loads.set(key, request);
  const current = () =>
    options.isMounted() &&
    !options.isDisabled() &&
    options.loads.get(key) === request &&
    options.isSameOptionsReference() &&
    options.getTreeEpoch() === request.treeEpoch &&
    options.getOptionMap().has(key) &&
    !options.getDisabledValues().has(key) &&
    options.getLoader() === request.loader;

  options.loadingValues.add(key);
  options.loadErrors.delete(key);
  request.promise = (async () => {
    try {
      const children = await request.loader(request.node);
      if (!current()) return false;
      options.onApplyChildren(key, children);
      return true;
    } catch {
      if (current()) options.loadErrors.set(key, request);
      return false;
    } finally {
      if (options.isMounted() && options.loads.get(key) === request) {
        options.loads.delete(key);
        options.loadingValues.delete(key);
      }
    }
  })();
  return request.promise;
}

export interface TreeSelectLabeledValue {
  value: string | number;
  label?: string;
}

export type TreeSelectEmitValue =
  | string
  | number
  | TreeSelectLabeledValue
  | (string | number | TreeSelectLabeledValue)[]
  | undefined;

export function unwrapTreeSelectValue(item: string | number | TreeSelectLabeledValue): string | number {
  return typeof item === 'object' && item !== null ? item.value : item;
}

export function buildTreeLabeledCache(value: TreeSelectEmitValue): Map<string | number, string> {
  const map = new Map<string | number, string>();
  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === 'object' && item !== null && item.label !== undefined) {
        map.set(item.value, item.label);
      }
    }
  } else if (typeof value === 'object' && value !== null && value.label !== undefined) {
    map.set(value.value, value.label);
  }
  return map;
}

export function resolveTreeSelectedValues(value: TreeSelectEmitValue): (string | number)[] {
  if (value === undefined || value === null || value === '') return [];
  if (Array.isArray(value)) return value.map(unwrapTreeSelectValue);
  return [unwrapTreeSelectValue(value)];
}

export function applyLoadedTreeOverrides(
  nodes: NormalizedTreeSelectOption[],
  loadedChildrenOverrides: Record<string, TreeSelectOption[]>,
  fieldNames?: TreeFieldNames,
): NormalizedTreeSelectOption[] {
  if (Object.keys(loadedChildrenOverrides).length === 0) return nodes;
  return nodes.map((node) => {
    const k = treeSelectKey(node.value);
    const override = loadedChildrenOverrides[k];
    const baseChildren = override
      ? normalizeTreeNodes(remapTreeFieldNames(override as Record<string, unknown>[], fieldNames) as TreeSelectOption[])
      : node.children;
    const mergedChildren = baseChildren
      ? applyLoadedTreeOverrides(baseChildren, loadedChildrenOverrides, fieldNames)
      : undefined;
    if (mergedChildren !== node.children) {
      return {
        ...node,
        ...(mergedChildren !== undefined ? { children: mergedChildren } : {}),
        hasChildren: (mergedChildren?.length ?? 0) > 0,
      };
    }
    return node;
  });
}

export function formatTreeSelectEmitItem(
  val: string | number,
  labelInValue: boolean,
  optionMap: ReadonlyMap<string | number, TreeSelectOption>,
  labeledCache: ReadonlyMap<string | number, string>,
): string | number | TreeSelectLabeledValue {
  if (!labelInValue) return val;
  return { value: val, label: optionMap.get(val)?.label ?? labeledCache.get(val) ?? String(val) };
}
