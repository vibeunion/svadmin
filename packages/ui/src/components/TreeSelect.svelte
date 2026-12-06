<script lang="ts">
  import { SvelteMap, SvelteSet } from 'svelte/reactivity';
  import { onDestroy, tick, untrack } from 'svelte';
  import { ChevronRight, ChevronDown, Check, X, Search, ChevronsUpDown, Loader2, Minus, RotateCw } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import * as Popover from './ui/popover/index.js';
  import { Input } from './ui/input/index.js';
  import { Badge } from './ui/badge/index.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { useComponentConfig, type ControlVariant } from './ConfigProvider.svelte';
  import { splitHighlightSegments } from './text-highlight.js';
  import { filterTreeNodes, expandSelectedTreeLeaves, resolveTreeCheckedValue, remapTreeFieldNames, type CheckedStrategy, type TreeFieldNames } from './tree-utils.js';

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

  const i18n = useTranslation();

  interface Props {
    id?: string | undefined;
    ariaLabel?: string | undefined;
    describedby?: string | undefined;
    invalid?: boolean | undefined;
    options?: TreeSelectOption[] | undefined;
    treeData?: TreeSelectOption[] | undefined;
    data?: TreeSelectOption[] | undefined;
    value?: string | number | (string | number)[] | undefined;
    multiple?: boolean | undefined;
    maxTagCount?: number | undefined;
    checkStrictly?: boolean | undefined;
    onSearch?: ((query: string) => void) | undefined;
    placeholder?: string | undefined;
    searchable?: boolean | undefined;
    showSearch?: boolean | undefined;
    onlyLeafSelectable?: boolean | undefined;
    disabled?: boolean | undefined;
    showCheckedStrategy?: CheckedStrategy | undefined;
    allowClear?: boolean | undefined;
    loadChildren?: ((node: TreeSelectOption) => Promise<TreeSelectOption[]>) | undefined;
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

  let {
    id,
    ariaLabel,
    describedby,
    invalid = false,
    options = $bindable([]),
    treeData,
    data,
    value = $bindable(undefined),
    defaultValue,
    multiple = false,
    maxTagCount,
    checkStrictly = false,
    showCheckedStrategy = 'child',
    onSearch,
    placeholder,
    searchable = true,
    showSearch,
    onlyLeafSelectable = false,
    disabled = false,
    size = 'default',
    variant: variantProp,
    fieldNames,
    allowClear = true,
    loadChildren,
    virtualized = true,
    itemHeight = 36,
    viewportHeight = 280,
    class: className,
    onchange,
    onChange,
  }: Props = $props();

  let initialTreeSelectSync = false;
  $effect.pre(() => {
    if (!initialTreeSelectSync) {
      initialTreeSelectSync = true;
      if (defaultValue !== undefined && value === undefined) {
        value = defaultValue;
      }
    }
  });

  const config = useComponentConfig();
  const variant = $derived(variantProp ?? config.variant ?? 'outlined');
  const effectiveSearchable = $derived(showSearch ?? searchable);

  /** 归一化后 value / label 一定存在，渲染层按这个类型收窄。 */
  type NormalizedTreeSelectOption = TreeSelectOption & {
    value: string | number;
    label: string;
    children?: NormalizedTreeSelectOption[] | undefined;
  };

  /** 归一化后的键：宿主可以用 value 或 key，缺省退化为空串。 */
  function optionKey(option: TreeSelectOption): string | number {
    return option.value ?? option.key ?? '';
  }

  function normalizeTreeNodes(nodes: TreeSelectOption[]): NormalizedTreeSelectOption[] {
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

  const rawInputOptions = $derived(remapTreeFieldNames((treeData ?? data ?? options) as Record<string, unknown>[], fieldNames) as TreeSelectOption[]);
  const effectiveOptions = $derived(normalizeTreeNodes(rawInputOptions));

  const instanceId = $props.id();
  const triggerId = $derived(id ?? `${instanceId}-trigger`);
  const panelId = $derived(`${triggerId}-panel`);
  const treeId = `${instanceId}-tree`;
  let open = $state(false);
  let searchQuery = $state('');
  let loadingValues = new SvelteSet<string | number>();
  interface ChildLoad {
    node: TreeSelectOption;
    loader: NonNullable<Props['loadChildren']>;
    treeEpoch: number;
    selection: SelectionAttempt | undefined;
    promise: Promise<boolean>;
    retrying: boolean;
  }
  let loadErrors = new SvelteMap<string | number, ChildLoad>();
  let expandedOverrides = new SvelteMap<string | number, boolean>();
  let mounted = true;
  let treeRoot: HTMLElement | undefined = $state();
  let panelElement: HTMLDivElement | undefined = $state();
  let triggerElement: HTMLButtonElement | undefined = $state();
  let controlElement: HTMLDivElement | undefined = $state();
  let searchElement: HTMLInputElement | null = $state(null);
  let closedByOutsideInteraction = false;
  let outsideFocusTarget: HTMLElement | undefined;
  let activeTreeValue = $state<string | number>();
  let treeScrollTop = $state(0);
  let treeRevision = $state(0);
  const loads = new Map<string | number, ChildLoad>();
  let observedOptions = untrack(() => effectiveOptions);
  let observedLoader = untrack(() => loadChildren);
  interface SelectionAttempt {
    key: string | number;
    epoch: number;
    loader: Props['loadChildren'];
    value: Props['value'];
  }
  let selectionAttempt = $state.raw<SelectionAttempt>();
  const selectionErrors = new SvelteSet<string | number>();
  const capabilityErrors = new SvelteSet<string | number>();
  let treeEpoch = 0;
  onDestroy(() => { mounted = false; loads.clear(); });

  // Map to quickly look up option info by value
  const optionMap = $derived.by(() => {
    const map = new Map<string | number, TreeSelectOption>();
    function traverse(nodes: TreeSelectOption[]) {
      for (const node of nodes) {
        map.set(optionKey(node) ?? node.key ?? '', node);
        if (node.children) traverse(node.children);
      }
    }
    traverse(effectiveOptions);
    return map;
  });

  // 禁用状态沿完整数据树传播，搜索裁剪不能重新启用后代。
  const disabledValues = $derived.by(() => {
    const keys = new Set<string | number>();
    function visit(nodes: TreeSelectOption[], inherited: boolean): void {
      for (const node of nodes) {
        const unavailable = inherited || node.disabled === true;
        if (unavailable) keys.add(optionKey(node));
        if (node.children) visit(node.children, unavailable);
      }
    }
    visit(effectiveOptions, false);
    return keys;
  });

  // Selected values array normalized
  const selectedValues = $derived.by< (string | number)[]>(() => {
    if (value === undefined || value === null || value === '') return [];
    return Array.isArray(value) ? value : [value];
  });

  const selectedLabels = $derived.by(() => {
    return selectedValues.map((v) => optionMap.get(v)?.label ?? String(v));
  });

  $effect.pre(() => {
    // 外部替换根数组开启新数据版本；内部补充子节点保留当前版本。
    void disabledValues;
    if (effectiveOptions !== observedOptions) {
      observedOptions = effectiveOptions;
      treeEpoch += 1;
      treeRevision += 1;
      expandedOverrides.clear();
      selectionAttempt = undefined;
      selectionErrors.clear();
      capabilityErrors.clear();
    }
    const loader = loadChildren;
    const unavailable = disabled;
    if (loader !== observedLoader || unavailable) {
      observedLoader = loader;
      selectionAttempt = undefined;
      selectionErrors.clear();
      capabilityErrors.clear();
    }
    if (!multiple || onlyLeafSelectable || selectionAttempt?.value !== value
      || selectionAttempt && disabledValues.has(selectionAttempt.key)) selectionAttempt = undefined;
    for (const [key, request] of loads) {
      if (unavailable || disabledValues.has(key)
        || request.treeEpoch !== treeEpoch || loader !== request.loader) {
        if (request.selection === selectionAttempt) selectionAttempt = undefined;
        loads.delete(key);
        loadingValues.delete(key);
        loadErrors.delete(key);
      }
    }
    for (const [key, request] of loadErrors) {
      if (unavailable || disabledValues.has(key)
        || request.treeEpoch !== treeEpoch || loader !== request.loader) loadErrors.delete(key);
    }
    for (const key of [...capabilityErrors]) {
      const current = optionMap.get(key);
      if (unavailable || disabledValues.has(key) || !current
        || !subtreeLacksLoadCapability(current)) {
        capabilityErrors.delete(key);
      }
    }
  });

  function toggleExpand(nodeValue: string | number, event?: MouseEvent) {
    event?.stopPropagation();
    const node = optionMap.get(nodeValue);
    if (!mounted || !node || disabled || disabledValues.has(nodeValue) || searchQuery.trim()) return;
    expandedOverrides.set(nodeValue, !isNodeExpanded(node));
  }

  function hasChildren(node: TreeSelectOption): boolean {
    return Boolean(node.hasChildren ?? (node.children && node.children.length > 0));
  }

  function lacksLoadCapability(node: TreeSelectOption): boolean {
    const current = optionMap.get(optionKey(node)) ?? node;
    return hasChildren(current) && !current.children && !loadChildren;
  }

  // 祖先反馈只有在整个可交互子树仍存在缺失加载能力的分支时保留。
  function subtreeLacksLoadCapability(node: TreeSelectOption, depth = 0): boolean {
    const current = optionMap.get(optionKey(node)) ?? node;
    if (current.disabled || depth > 64) return false;
    if (hasChildren(current) && !current.children) return !loadChildren;
    return (current.children ?? []).some(child => subtreeLacksLoadCapability(child, depth + 1));
  }

  function isNodeExpanded(node: TreeSelectOption): boolean {
    if (searchQuery.trim()) return true; // Auto expand all on search
    return expandedOverrides.has(optionKey(node))
      ? expandedOverrides.get(optionKey(node)) === true
      : !!node.expanded;
  }

  function selectableLeaves(node: TreeSelectOption): TreeSelectOption[] {
    if (node.disabled) return [];
    if (!hasChildren(node)) return [node];
    if (!node.children) return [];
    return (node.children ?? []).flatMap(selectableLeaves);
  }

  const selectedLeafSet = $derived(
    !multiple || checkStrictly
      ? new Set<string | number>(selectedValues)
      : expandSelectedTreeLeaves(selectedValues, optionMap, hasChildren, selectableLeaves, optionKey),
  );

  function isSelected(val: string | number): boolean {
    return multiple && !checkStrictly ? selectedLeafSet.has(val) : selectedValues.includes(val);
  }

  function isNodeSelected(node: TreeSelectOption): boolean {
    node = optionMap.get(optionKey(node)) ?? node;
    if (checkStrictly || !multiple || !hasChildren(node)) return isSelected(optionKey(node));
    const leaves = selectableLeaves(node);
    return leaves.length > 0 && !hasUnloadedDescendants(node) && leaves.every((leaf) => isSelected(optionKey(leaf)));
  }

  function hasUnloadedDescendants(node: TreeSelectOption): boolean {
    if (node.disabled || !hasChildren(node)) return false;
    if (!node.children) return true;
    return node.children.some(hasUnloadedDescendants);
  }

  function isPartiallySelected(node: TreeSelectOption): boolean {
    node = optionMap.get(optionKey(node)) ?? node;
    if (checkStrictly || !multiple || !hasChildren(node)) return false;
    const leaves = selectableLeaves(node);
    const count = leaves.filter((leaf) => isSelected(optionKey(leaf))).length;
    return count > 0 && (count < leaves.length || hasUnloadedDescendants(node));
  }

  function updateOptionsChildren(nodes: TreeSelectOption[], target: string | number, children: TreeSelectOption[]): TreeSelectOption[] {
    let changed = false;
    const next = nodes.map((node) => {
      if (optionKey(node) === target) {
        changed = true;
        return { ...node, children, hasChildren: children.length > 0 };
      }
      if (!node.children) return node;
      const updated = updateOptionsChildren(node.children, target, children);
      if (updated === node.children) return node;
      changed = true;
      return { ...node, children: updated };
    });
    return (changed ? next : nodes) as NormalizedTreeSelectOption[];
  }

  async function ensureChildren(node: TreeSelectOption, selection?: SelectionAttempt): Promise<boolean> {
    if (!mounted || disabled || disabledValues.has(optionKey(node))) return false;
    const existing = loads.get(optionKey(node));
    if (existing) {
      if (selection) existing.selection = selection;
      return existing.promise;
    }
    if (loadingValues.has(optionKey(node))) return false;
    if (!node.hasChildren || node.children) return true;
    const currentNode = optionMap.get(optionKey(node));
    if (!loadChildren || !currentNode) return false;
    const request: ChildLoad = {
      node: currentNode,
      loader: loadChildren,
      treeEpoch,
      selection,
      promise: Promise.resolve(false),
      retrying: false,
    };
    loads.set(optionKey(node), request);
    const current = () => mounted && !disabled && loads.get(optionKey(node)) === request
      && options === observedOptions && treeEpoch === request.treeEpoch
      && optionMap.has(optionKey(node)) && !disabledValues.has(optionKey(node)) && loadChildren === request.loader;
    loadingValues.add(optionKey(node));
    loadErrors.delete(optionKey(node));
    // 展开和级联选择共享包含归属校验、写入与清理的完整请求结果。
    request.promise = (async () => {
      try {
        const children = await request.loader(request.node);
        if (!current()) return false;
        options = updateOptionsChildren(options, optionKey(node), children);
        observedOptions = options as NormalizedTreeSelectOption[];
        return true;
      } catch {
        if (current()) loadErrors.set(optionKey(node), request);
        return false;
      } finally {
        if (mounted && loads.get(optionKey(node)) === request) {
          loads.delete(optionKey(node));
          loadingValues.delete(optionKey(node));
        }
      }
    })();
    return request.promise;
  }

  async function toggleExpandAsync(node: TreeSelectOption, event?: MouseEvent): Promise<void> {
    event?.stopPropagation();
    if (!mounted || disabled || disabledValues.has(optionKey(node))) return;
    if (loadingValues.has(optionKey(node))) return;
    if (lacksLoadCapability(node)) {
      capabilityErrors.add(optionKey(node));
      return;
    }
    capabilityErrors.delete(optionKey(node));
    if (!await ensureChildren(node)) return;
    if (!mounted || disabled) return;
    toggleExpand(optionKey(node));
  }

  function ownerTreeItem(event: Event): HTMLElement | null {
    return event.currentTarget instanceof HTMLElement
      ? event.currentTarget.closest<HTMLElement>('[role="treeitem"]')
      : null;
  }

  function retryChildren(node: TreeSelectOption, event: Event): void {
    event.stopPropagation();
    const owner = ownerTreeItem(event);
    owner?.focus();
    if (selectionErrors.has(optionKey(node))) void handleSelect(node);
    else void toggleExpandAsync(node);
    const request = loads.get(optionKey(node));
    if (request) request.retrying = true;
  }

  function emitMultipleNext(next: (string | number)[]): void {
    value = next;
    onchange?.(next);
    onChange?.(next);
  }

  function toggleMultipleKeys(keys: (string | number)[], forceRemove?: boolean): void {
    if (checkStrictly) {
      const target = new Set(keys);
      const shouldRemove = forceRemove ?? keys.every((k) => selectedValues.includes(k));
      emitMultipleNext(shouldRemove ? selectedValues.filter((v) => !target.has(v)) : [...selectedValues, ...keys.filter((k) => !selectedValues.includes(k))]);
      return;
    }
    const nextLeaves = new Set(selectedLeafSet);
    const shouldRemove = forceRemove ?? (keys.length > 0 && keys.every((k) => isSelected(k)));
    for (const k of keys) { if (shouldRemove) nextLeaves.delete(k); else nextLeaves.add(k); }
    emitMultipleNext(resolveTreeCheckedValue(
      nextLeaves, selectedValues, effectiveOptions, optionMap, hasChildren, optionKey,
      (n) => n.children, (n) => disabledValues.has(optionKey(n)), hasUnloadedDescendants, showCheckedStrategy,
    ));
  }

  function setMultipleSelection(node: TreeSelectOption): void {
    const leaves = selectableLeaves(node).map(optionKey);
    if (leaves.length > 0) toggleMultipleKeys(leaves);
  }

  function isCurrentSelection(attempt: SelectionAttempt): boolean {
    return mounted && !disabled && multiple && !onlyLeafSelectable
      && selectionAttempt === attempt && attempt.epoch === treeEpoch
      && !disabledValues.has(attempt.key)
      && options === observedOptions && attempt.loader === loadChildren && attempt.value === value;
  }

  async function selectSubtree(node: TreeSelectOption): Promise<void> {
    if (selectionAttempt?.key === optionKey(node) && isCurrentSelection(selectionAttempt)) return;
    const attempt: SelectionAttempt = { key: optionKey(node), epoch: treeEpoch, loader: loadChildren, value };
    selectionAttempt = attempt;
    selectionErrors.delete(optionKey(node));
    capabilityErrors.delete(optionKey(node));
    let visited = 0;
    let requests = 0;
    let missingCapability = false;
    // 级联加载有界且只在全部成功后写入选择；搜索裁剪不改变选择范围。
    async function loadSubtree(key: string | number, depth: number): Promise<boolean> {
      if (!isCurrentSelection(attempt)) return false;
      const currentNode = optionMap.get(key);
      if (!currentNode || ++visited > 10000 || depth > 64) return false;
      if (currentNode.disabled) return true;
      if (currentNode.hasChildren && !currentNode.children) {
        if (lacksLoadCapability(currentNode)) {
          missingCapability = true;
          return false;
        }
        if (++requests > 100 || !await ensureChildren(currentNode, attempt)) return false;
      }
      if (!isCurrentSelection(attempt)) return false;
      const loaded = optionMap.get(key);
      if (!loaded) return false;
      for (const child of loaded.children ?? []) {
        if (!await loadSubtree(optionKey(child), depth + 1)) return false;
      }
      return true;
    }
    try {
      if (!await loadSubtree(optionKey(node), 0)) {
        if (isCurrentSelection(attempt)) {
          if (missingCapability) capabilityErrors.add(optionKey(node));
          else selectionErrors.add(optionKey(node));
        }
        return;
      }
      if (isCurrentSelection(attempt)) {
        const loaded = optionMap.get(optionKey(node));
        if (loaded) setMultipleSelection(loaded);
      }
    } finally {
      if (selectionAttempt === attempt) selectionAttempt = undefined;
    }
  }

  async function handleSelect(node: TreeSelectOption): Promise<void> {
    node = optionMap.get(optionKey(node)) ?? node;
    if (disabled || disabledValues.has(optionKey(node))) return;
    if (selectionAttempt?.key === optionKey(node) && isCurrentSelection(selectionAttempt)) return;
    const nodeHasChildren = hasChildren(node);
    if (onlyLeafSelectable && nodeHasChildren) {
      await toggleExpandAsync(node);
      return;
    }

    if (multiple) {
      if (nodeHasChildren && !checkStrictly) {
        if (hasUnloadedDescendants(node)) await selectSubtree(node);
        else {
          selectionAttempt = undefined;
          selectionErrors.delete(optionKey(node));
          setMultipleSelection(node);
        }
      }
      else {
        selectionAttempt = undefined;
        toggleMultipleKeys([optionKey(node)]);
      }
    } else {
      const next = optionKey(node);
      value = next;
      onchange?.(next);
      onChange?.(next);
      open = false;
    }
  }

  function findParent(nodes: TreeSelectOption[], target: string | number, parent?: TreeSelectOption): TreeSelectOption | undefined {
    for (const node of nodes) {
      if (optionKey(node) === target) return parent;
      const match = node.children ? findParent(node.children, target, node) : undefined;
      if (match) return match;
    }
    return undefined;
  }

  function treeKey(value: string | number): string {
    return `${typeof value}:${String(value)}`;
  }

  function nodeId(value: string | number): string {
    return `${instanceId}-node-${treeKey(value).split('').map(unit => unit.charCodeAt(0).toString(16)).join('-')}`;
  }

  async function focusTreeNode(valueToFocus: string | number): Promise<void> {
    const index = flatVisibleNodes.findIndex(entry => optionKey(entry.node) === valueToFocus);
    if (index < 0) return;
    if (shouldVirtualize && treeRoot) {
      const top = index * rowHeight;
      if (top < treeScrollTop || top + rowHeight > treeScrollTop + windowHeight) {
        treeScrollTop = Math.max(0, Math.min(top, totalHeight - windowHeight));
        treeRoot.scrollTop = treeScrollTop;
        await tick();
      }
    }
    if (!mounted || !open) return;
    const element = treeRoot?.querySelector<HTMLElement>(`[data-tree-key="${CSS.escape(treeKey(valueToFocus))}"]`);
    element?.focus();
  }

  function focusSibling(nodeValue: string | number, offset: number): void {
    const index = flatVisibleNodes.findIndex(entry => optionKey(entry.node) === nodeValue);
    const target = flatVisibleNodes[index + offset];
    if (target) void focusTreeNode(optionKey(target.node));
  }

  async function handleOpenAutoFocus(event: Event): Promise<void> {
    event.preventDefault();
    closedByOutsideInteraction = false;
    outsideFocusTarget = undefined;
    await tick();
    const panel = panelElement;
    if (!mounted || !open || !panel || !panel.isConnected || panel.contains(document.activeElement)) return;
    if (effectiveSearchable && searchElement) {
      searchElement.focus();
      return;
    }
    const first = flatVisibleNodes[0];
    if (first) await focusTreeNode(optionKey(first.node));
    if (!mounted || !open || panelElement !== panel || !panel.isConnected) return;
    if (!panel.contains(document.activeElement)) panel.focus();
  }

  async function handleCloseAutoFocus(event: Event): Promise<void> {
    event.preventDefault();
    const preserveOutsideFocus = closedByOutsideInteraction;
    const focusTarget = outsideFocusTarget;
    await tick();
    if (!mounted || open) return;
    if (preserveOutsideFocus) {
      const active = document.activeElement;
      if (focusTarget?.isConnected
        && (active === document.body || controlElement?.contains(active) || panelElement?.contains(active))) {
        focusTarget.focus();
      }
      return;
    }
    triggerElement?.focus();
  }

  function handleInteractOutside(event: Event): void {
    // 控制区内的触发/清空仍回焦本实例，真正的外部操作保留新焦点。
    if (event.target instanceof Node && !controlElement?.contains(event.target)) {
      closedByOutsideInteraction = true;
      outsideFocusTarget = event.target instanceof HTMLElement ? event.target : undefined;
    }
  }

  function handleWindowFocusIn(event: FocusEvent): void {
    if (!open || !(event.target instanceof HTMLElement)) return;
    if (panelElement?.contains(event.target) || controlElement?.contains(event.target)) return;
    closedByOutsideInteraction = true;
    outsideFocusTarget = event.target;
    open = false;
  }

  function handleSearchKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const first = flatVisibleNodes[0];
    if (!first) return;
    event.preventDefault();
    void focusTreeNode(optionKey(first.node));
  }

  function handleTreeKeydown(event: KeyboardEvent, node: TreeSelectOption, expanded: boolean): void {
    if (event.target !== event.currentTarget || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const sourceNode = optionMap.get(optionKey(node)) ?? node;
    const nodeHasChildren = hasChildren(sourceNode);
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (loads.get(optionKey(node))?.retrying) return;
      if (loadErrors.has(optionKey(node)) || selectionErrors.has(optionKey(node))) retryChildren(sourceNode, event);
      else void handleSelect(node);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusSibling(optionKey(node), 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusSibling(optionKey(node), -1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      const first = flatVisibleNodes[0];
      if (first) void focusTreeNode(optionKey(first.node));
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = flatVisibleNodes[flatVisibleNodes.length - 1];
      if (last) void focusTreeNode(optionKey(last.node));
    } else if (event.key === 'ArrowRight' && nodeHasChildren) {
      event.preventDefault();
      if (disabled || disabledValues.has(optionKey(sourceNode))) return;
      if (searchQuery.trim() && !sourceNode.children) {
        if (lacksLoadCapability(sourceNode)) capabilityErrors.add(optionKey(sourceNode));
        else void ensureChildren(sourceNode);
      }
      else if (!expanded) void toggleExpandAsync(sourceNode);
      else {
        const index = flatVisibleNodes.findIndex(entry => optionKey(entry.node) === optionKey(node));
        const current = flatVisibleNodes[index];
        const next = flatVisibleNodes[index + 1];
        if (current && next && next.level > current.level) void focusTreeNode(optionKey(next.node));
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (nodeHasChildren && expanded) toggleExpand(optionKey(node));
      else {
        const parent = findParent(options, optionKey(node));
        if (parent) void focusTreeNode(optionKey(parent));
      }
    }
  }

  function clearAll(event?: MouseEvent | KeyboardEvent) {
    event?.stopPropagation();
    if (disabled) return;
    selectionAttempt = undefined;
    open = false;
    const next = multiple ? [] : undefined;
    value = next;
    onchange?.(next);
    onChange?.(next);
    triggerElement?.focus();
  }

  function removeSingle(val: string | number, event?: MouseEvent | KeyboardEvent) {
    event?.stopPropagation();
    if (disabled) return;
    selectionAttempt = undefined;
    open = false;
    if (multiple) {
      const target = optionMap.get(val);
      const keys = !checkStrictly && target && hasChildren(target) ? selectableLeaves(target).map(optionKey) : [val];
      toggleMultipleKeys(keys, true);
    }
    triggerElement?.focus();
  }

  const visibleOptions = $derived(
    onSearch ? effectiveOptions : filterTreeNodes(effectiveOptions, searchQuery),
  );

  interface VisibleNode {
    node: NormalizedTreeSelectOption;
    level: number;
    position: number;
    size: number;
  }
  const flatVisibleNodes = $derived.by(() => {
    const result: VisibleNode[] = [];
    function visit(nodes: NormalizedTreeSelectOption[], level: number): void {
      nodes.forEach((node, index) => {
        result.push({ node, level, position: index + 1, size: nodes.length });
        if (hasChildren(node) && isNodeExpanded(node) && node.children) visit(node.children, level + 1);
      });
    }
    visit(visibleOptions, 0);
    return result;
  });
  const rowHeight = $derived(Number.isSafeInteger(itemHeight) && itemHeight >= 32 && itemHeight <= 100 ? itemHeight : 36);
  const windowHeight = $derived(Number.isSafeInteger(viewportHeight) && viewportHeight >= 120 && viewportHeight <= 800 ? viewportHeight : 280);
  const shouldVirtualize = $derived(virtualized && flatVisibleNodes.length >= 200);
  const totalHeight = $derived(flatVisibleNodes.length * rowHeight);
  const clampedScrollTop = $derived(Math.max(0, Math.min(treeScrollTop, totalHeight - windowHeight)));
  const virtualStart = $derived(Math.max(0, Math.floor(clampedScrollTop / rowHeight) - 5));
  const virtualEnd = $derived(Math.min(flatVisibleNodes.length, Math.ceil((clampedScrollTop + windowHeight) / rowHeight) + 5));
  const renderedNodes = $derived(shouldVirtualize
    ? flatVisibleNodes.slice(virtualStart, virtualEnd)
    : flatVisibleNodes);
  // 当前节点被过滤、折叠或滚出渲染窗口时，仍保留一个有效的 Tab 入口。
  const tabStopValue = $derived(renderedNodes.some(entry => optionKey(entry.node) === activeTreeValue)
    ? activeTreeValue
    : renderedNodes[0]?.node === undefined ? undefined : optionKey(renderedNodes[0].node));

  $effect(() => {
    // 搜索和外部数据替换从顶部开始；折叠或数据缩短只钳制窗口。
    void searchQuery;
    void treeRevision;
    treeScrollTop = 0;
    if (treeRoot) treeRoot.scrollTop = 0;
  });
  $effect(() => {
    if (treeScrollTop !== clampedScrollTop) {
      treeScrollTop = clampedScrollTop;
      if (treeRoot) treeRoot.scrollTop = clampedScrollTop;
    }
  });
</script>

{#snippet treeNode(node: NormalizedTreeSelectOption, level: number, position: number, size: number, recursive = true)}
  {@const nodeHasChildren = hasChildren(optionMap.get(node.value) ?? node)}
  {@const expanded = isNodeExpanded(node)}
  {@const selected = isNodeSelected(node)}
  {@const partial = isPartiallySelected(node)}
  {@const busy = selectionAttempt?.key === node.value || loadingValues.has(node.value)}
  {@const unavailable = disabled || disabledValues.has(node.value)}
  {@const currentNodeId = nodeId(node.value)}
  {@const hasRenderedGroup = recursive && nodeHasChildren && expanded && !!node.children?.length}

  <div class="flex flex-col">
    <div
      role="treeitem"
      id={currentNodeId}
      tabindex={tabStopValue === node.value ? 0 : -1}
      aria-label={node.label}
      aria-owns={hasRenderedGroup ? `${currentNodeId}-group` : undefined}
      aria-describedby={loadErrors.has(node.value) || selectionErrors.has(node.value) || capabilityErrors.has(node.value) ? `${currentNodeId}-error` : undefined}
      aria-selected={selected}
      aria-checked={multiple ? (partial ? 'mixed' : selected) : undefined}
      aria-disabled={unavailable ? 'true' : undefined}
      aria-busy={busy}
      aria-level={level + 1}
      aria-posinset={position}
      aria-setsize={size}
      aria-expanded={nodeHasChildren ? expanded : undefined}
      data-tree-value={String(node.value)}
      data-tree-key={treeKey(node.value)}
      class={cn(
        'group flex items-center justify-between gap-1.5 rounded-md px-2 py-1.5 text-xs transition-colors cursor-pointer select-none',
        selected ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted/60 text-foreground',
        unavailable && 'opacity-50 cursor-not-allowed pointer-events-none'
      )}
      style={`padding-left:${level * 16 + 8}px;${recursive ? '' : `height:${rowHeight}px;min-height:${rowHeight}px;box-sizing:border-box;overflow:hidden;`}`}
      onclick={() => void handleSelect(node)}
      onfocus={() => { activeTreeValue = node.value; }}
      onkeydown={(e) => handleTreeKeydown(e, node, expanded)}
    >
      <div class="flex min-w-0 items-center gap-1.5">
        {#if nodeHasChildren}
          <button
            type="button"
            tabindex="-1"
            disabled={unavailable}
            aria-label={`${node.label}: ${i18n.t('tree.toggleChildren')}`}
            aria-busy={busy}
            class="flex h-4 w-4 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted"
            onclick={(e) => {
              ownerTreeItem(e)?.focus();
              void toggleExpandAsync(node, e);
            }}
          >
            {#if busy}
              <Loader2 class="h-3.5 w-3.5 animate-spin" />
            {:else if expanded}
              <ChevronDown class="h-3.5 w-3.5" />
            {:else}
              <ChevronRight class="h-3.5 w-3.5" />
            {/if}
          </button>
        {:else}
          <span class="inline-block h-4 w-4 shrink-0"></span>
        {/if}

        <span class="truncate">
          {#if searchQuery.trim()}
            {#each splitHighlightSegments(node.label, searchQuery) as seg, sIdx (sIdx)}
              {#if seg.match}<mark class="svadmin-highlight-mark bg-primary/15 text-primary rounded-xs">{seg.text}</mark>{:else}{seg.text}{/if}
            {/each}
          {:else}
            {node.label}
          {/if}
        </span>
      </div>

      {#if loadErrors.has(node.value) || selectionErrors.has(node.value) || capabilityErrors.has(node.value)}
        <span id={`${currentNodeId}-error`} role="alert" class="text-muted-foreground">{i18n.t(capabilityErrors.has(node.value) ? 'tree.childrenUnavailable' : selectionErrors.has(node.value) ? 'tree.selectionFailed' : 'tree.loadFailed')}</span>
        {#if !capabilityErrors.has(node.value)}
          <button type="button" aria-label={`${node.label}: ${i18n.t('common.retry')}`}
            tabindex="-1"
            disabled={unavailable}
            title={i18n.t('common.retry')} onclick={(e) => retryChildren(node, e)}>
            <RotateCw class="h-3.5 w-3.5" />
          </button>
        {/if}
      {/if}

      {#if partial}
        <Minus class="h-3.5 w-3.5 shrink-0 text-primary" />
      {:else if selected}
        <Check class="h-3.5 w-3.5 shrink-0 text-primary" />
      {/if}
    </div>

    {#if recursive && nodeHasChildren && expanded && node.children}
      <div id={`${currentNodeId}-group`} role="group" class="flex flex-col">
        {#each node.children as child, index (treeKey(child.value ?? child.key ?? ''))}
          {@render treeNode(child, level + 1, index + 1, node.children.length)}
        {/each}
      </div>
    {/if}
  </div>
{/snippet}

<svelte:window onfocusin={handleWindowFocusIn} />

<div class={cn('relative w-full', className)} data-size={size} data-testid="tree-select">
  <Popover.Root bind:open>
    <Popover.Trigger id={triggerId} {disabled} class="w-full">
      {#snippet child({ props })}
        <div bind:this={controlElement}
          data-disabled={disabled || undefined}
          data-invalid={invalid || undefined}
          data-variant={variant}
          class={cn(
            'tree-select-control',
            'svadmin-tree-select-trigger',
            'flex min-h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-1.5 text-xs ring-offset-background placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-left',
            size === 'mini' && 'min-h-6 h-6 px-2 text-[11px]',
            size === 'small' && 'min-h-7 h-7 px-2.5 text-xs',
            size === 'large' && 'min-h-10 h-10 px-3.5 text-sm',
            open && 'ring-2 ring-ring ring-offset-2'
          )}
        >
          <button
            {...props}
            type="button"
            bind:this={triggerElement}
            aria-label={ariaLabel?.trim() ? ariaLabel : undefined}
            aria-controls={open ? panelId : undefined}
            aria-describedby={describedby}
            data-invalid={invalid || undefined}
            {disabled}
            class="tree-select-trigger"
          >
            <span class="sr-only">
              {selectedLabels.length ? selectedLabels.join(', ') : placeholder ?? i18n.t('field.selectPlaceholder')}
            </span>
          </button>
          <div
            class="tree-select-display flex flex-wrap items-center gap-1 min-w-0 flex-1"
          >
            {#if selectedValues.length === 0}
              <span class="text-muted-foreground">
                {placeholder ?? (i18n.t('field.selectPlaceholder', undefined) ?? '请选择…')}
              </span>
            {:else if multiple}
              {#each (maxTagCount !== undefined ? selectedValues.slice(0, maxTagCount) : selectedValues) as val (val)}
                {@const opt = optionMap.get(val)}
                <Badge variant="secondary" class="h-5 px-1.5 py-0 text-[11px] gap-1 shrink-0">
                  <span>{opt?.label ?? val}</span>
                  {#if !disabled}
                    <button type="button" tabindex="0"
                      aria-label={i18n.t('tree.removeSelection', { label: opt?.label ?? String(val) })}
                      title={i18n.t('tree.removeSelection', { label: opt?.label ?? String(val) })}
                      class="tree-select-action hover:text-destructive cursor-pointer"
                      onclick={(e) => removeSingle(val, e)}
                    >
                      <X class="h-3 w-3" />
                    </button>
                  {/if}
                </Badge>
              {/each}
              {#if maxTagCount !== undefined && selectedValues.length > maxTagCount}
                <Badge variant="outline" class="h-5 px-1.5 py-0 text-[11px] shrink-0">
                  +{selectedValues.length - maxTagCount}
                </Badge>
              {/if}
            {:else}
              <span class="truncate text-foreground font-normal">
                {selectedLabels[0] ?? ''}
              </span>
            {/if}
          </div>

          <div
            class="tree-select-display flex items-center gap-1 shrink-0 ml-1 text-muted-foreground"
          >
            {#if allowClear && selectedValues.length > 0 && !disabled}
              <button type="button" tabindex="0"
                aria-label={i18n.t('common.clearSelection')}
                title={i18n.t('common.clearSelection')}
                class="tree-select-action hover:text-foreground cursor-pointer p-0.5"
                onclick={clearAll}
              >
                <X class="h-3.5 w-3.5" />
              </button>
            {/if}
            <ChevronsUpDown class="h-3.5 w-3.5 opacity-50" />
          </div>
        </div>
      {/snippet}
    </Popover.Trigger>

    <Popover.Content id={panelId} role="dialog" aria-labelledby={triggerId}
      onOpenAutoFocus={handleOpenAutoFocus} onCloseAutoFocus={handleCloseAutoFocus}
      onInteractOutside={handleInteractOutside}
      class="w-(--bits-popover-anchor-width) min-w-[220px] max-w-[400px] p-2" align="start">
      {#snippet child({ props, wrapperProps })}
      <div {...wrapperProps}>
      <div {...props} id={panelId} bind:this={panelElement}>
      {#if effectiveSearchable}
        <div class="relative mb-2">
          <Search class="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="text"
            bind:ref={searchElement}
            bind:value={searchQuery}
            aria-label={i18n.t('common.search')}
            aria-controls={treeId}
            oninput={(e) => onSearch?.((e.currentTarget as HTMLInputElement).value)}
            onkeydown={handleSearchKeydown}
            placeholder={i18n.t('common.search', undefined) ?? '搜索…'}
            class="h-8 pl-8 pr-2 text-xs"
          />
        </div>
      {/if}

      <div
        bind:this={treeRoot}
        id={treeId}
        role="tree"
        tabindex="-1"
        aria-label={ariaLabel ?? placeholder ?? i18n.t('field.selectPlaceholder')}
        aria-multiselectable={multiple ? 'true' : undefined}
        class="max-h-60 overflow-y-auto space-y-0.5 pr-1"
        style={shouldVirtualize ? `height:${windowHeight}px;max-height:${windowHeight}px;overflow-y:auto;padding:0;` : undefined}
        onscroll={(event) => { treeScrollTop = event.currentTarget.scrollTop; }}
      >
        {#if shouldVirtualize}
          <div style={`height:${totalHeight}px;position:relative;`}>
            <div style={`position:absolute;top:${virtualStart * rowHeight}px;left:0;right:0;`}>
              {#each renderedNodes as entry (treeKey(optionKey(entry.node)))}
                {@render treeNode(entry.node, entry.level, entry.position, entry.size, false)}
              {/each}
            </div>
          </div>
        {:else if visibleOptions.length > 0}
          {#each visibleOptions as rootNode, index (treeKey(optionKey(rootNode)))}
            {@render treeNode(rootNode, 0, index + 1, visibleOptions.length)}
          {/each}
        {:else}
          <div class="py-6 text-center text-xs text-muted-foreground">
            {i18n.t('common.noData', undefined) ?? '无匹配选项'}
          </div>
        {/if}
      </div>
      </div>
      </div>
      {/snippet}
    </Popover.Content>
  </Popover.Root>
</div>

<style>
  .tree-select-control { position: relative; isolation: isolate; min-inline-size: 0; }
  .tree-select-trigger {
    position: absolute; inset: 0; z-index: 0; width: 100%; height: 100%;
    border: 0; border-radius: inherit; background: transparent; cursor: pointer;
  }
  .tree-select-trigger:focus-visible,
  .tree-select-action:focus-visible { outline: var(--svadmin-focus-width) solid var(--ring); outline-offset: var(--svadmin-focus-offset); }
  .tree-select-control[data-disabled] { opacity: 0.5; }
  .tree-select-trigger:disabled { cursor: not-allowed; }
  .tree-select-display { position: relative; z-index: 1; pointer-events: none; min-inline-size: 0; }
  .tree-select-action {
    pointer-events: auto; display: inline-flex; align-items: center; justify-content: center;
    padding: 0; border: 0; background: transparent; color: inherit; cursor: pointer;
  }
</style>
