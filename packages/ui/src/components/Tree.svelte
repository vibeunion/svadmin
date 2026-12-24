<script module lang="ts">
  import type {
    TreeDragInfo as _TreeDragInfo,
    TreeDraggableConfig as _TreeDraggableConfig,
    TreeDropPositionNumber as _TreeDropPositionNumber,
  } from './tree-dnd.js';
  export type TreeDragInfo = _TreeDragInfo;
  export type TreeDraggableConfig = _TreeDraggableConfig;
  export type TreeDropPositionNumber = _TreeDropPositionNumber;
</script>

<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte';
  import { ChevronRight, GripVertical, Loader2 } from '@lucide/svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { componentLocaleFallbackText, componentText, resolveComponentLocale } from './component-messages.js';
  import { hasComponentConfig, isRtlDirection, resolveSizeToken, useComponentConfig, useRenderEmpty } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { treeRecipe } from '../recipes.js';
  import { cn } from '../utils.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import SearchHighlightLabel from './SearchHighlightLabel.svelte';
  import { buildVisibleTreeRows, collectTreeNodeIds, filterTreeNodes, isDescendantKey, normalizeTreeNodes, remapTreeFieldNames, type NormalizedTreeNode, type TreeFieldNames, type VisibleTreeRow } from './tree-utils.js';
  import { computeTreeDropPosition, createTreeHoverExpandController, isTreeNodeDraggable, isTreeDragHandleVisible, toTreeDropPositionNumber } from './tree-dnd.js';

  export type TreeNode = {
    id?: string | undefined;
    key?: string | undefined;
    title?: string | undefined;
    label?: string | undefined;
    children?: TreeNode[] | undefined;
    disabled?: boolean | undefined;
    isLeaf?: boolean | undefined;
    hasChildren?: boolean | undefined;
  };

  export interface TreeCheckInfo {
    checkedKeys: string[];
    halfCheckedKeys: string[];
  }

  interface Props {
    nodes?: TreeNode[];
    data?: TreeNode[];
    treeData?: TreeNode[];
    size?: 'mini' | 'small' | 'default' | 'large';
    blockNode?: boolean;
    /** Controlled expansion; omit for uncontrolled behavior. */
    expandedKeys?: string[] | undefined;
    defaultExpandedKeys?: string[] | undefined;
    selectedKeys?: string[];
    defaultSelectedKeys?: string[];
    checkedKeys?: string[];
    defaultCheckedKeys?: string[];
    checkable?: boolean;
    /** 严格模式：复选框不再父子级联或产生半选状态 */
    checkStrictly?: boolean;
    checkedStrategy?: 'all' | 'parent' | 'child';
    selectable?: boolean;
    actionOnClick?: 'expand' | 'check' | undefined;
    expandOnDoubleClick?: boolean;
    multiple?: boolean;
    defaultExpandAll?: boolean;
    showLine?: boolean;
    draggable?: TreeDraggableConfig | undefined;
    allowDrop?: (info: TreeDragInfo) => boolean;
    disabled?: boolean;
    searchValue?: string;
    filterTreeNode?: (node: TreeNode, query: string) => boolean;
    highlightSearch?: boolean;
    /** 启用树节点虚拟滚动（`virtualized` 的简写别名；显式设为 `true` 时无视阈值立即启用虚拟视口）。 */
    virtual?: boolean | undefined;
    virtualHeight?: number | undefined;
    virtualized?: boolean;
    virtualThreshold?: number;
    itemHeight?: number;
    viewportHeight?: number;
    fieldNames?: TreeFieldNames | undefined;
    loadChildren?: (node: TreeNode) => Promise<TreeNode[]>;
    loadMore?: (node: TreeNode) => Promise<TreeNode[]>;
    icon?: Snippet<[{ node: TreeNode; expanded: boolean }]>;
    titleRender?: Snippet<[TreeNode]>;
    extra?: Snippet<[TreeNode]>;
    emptyText?: string;
    class?: string;
    style?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Tree'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Tree'>> | undefined;
    onexpand?: (keys: string[]) => void;
    onExpand?: (keys: string[]) => void;
    onselect?: (keys: string[], nodes: TreeNode[]) => void;
    onSelect?: (keys: string[], nodes: TreeNode[]) => void;
    oncheck?: (keys: string[], info: TreeCheckInfo) => void;
    onCheck?: (keys: string[], info: TreeCheckInfo) => void;
    onload?: (id: string, children: TreeNode[]) => void;
    onLoad?: (id: string, children: TreeNode[]) => void;
    ondragend?: (info: TreeDragInfo) => void;
    ondrop?: (info: TreeDragInfo) => void;
    onDrop?: ((info: TreeDragInfo) => void) | undefined;
    onDragStart?: ((node: TreeNode) => void) | undefined;
    onDragEnd?: ((info?: TreeDragInfo) => void) | undefined;
    ondoubleclick?: ((node: TreeNode) => void) | undefined;
  }

  let {
    nodes = $bindable([]), data, treeData, size: sizeProp, blockNode = false,
    expandedKeys = $bindable(undefined), defaultExpandedKeys,
    selectedKeys = $bindable([]), defaultSelectedKeys,
    checkedKeys = $bindable([]), defaultCheckedKeys,
    checkable = false, checkStrictly = false, checkedStrategy = 'all', selectable = true,
    actionOnClick, expandOnDoubleClick = false, multiple = false, defaultExpandAll = false,
    showLine = false, draggable = false, allowDrop, disabled: disabledProp,
    searchValue = '', filterTreeNode, highlightSearch = true,
    virtual: virtualAlias, virtualHeight, virtualized = false, virtualThreshold = 50, itemHeight = 32, viewportHeight: viewportHeightProp = 320,
    fieldNames, loadChildren, loadMore, icon: nodeIcon, titleRender, extra: extraRender,
    emptyText: emptyTextProp, class: className = '', style: styleProp, classNames, styles: slotStyles,
    onexpand,
    onExpand,
    onselect,
    onSelect,
    oncheck,
    onCheck,
    onload,
    onLoad,
    ondragend,
    ondrop,
    onDrop,
    onDragStart,
    onDragEnd,
    ondoubleclick,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const hasConfig = hasComponentConfig();
  const renderEmpty = useRenderEmpty();
  const formCtx = useOptionalDeclarativeFormContext();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: hasConfig ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const size = $derived(resolveSizeToken(sizeProp, config, formCtx?.size()));
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const emptyText = $derived(emptyTextProp ?? componentText(i18n, activeLocale, 'common.noData', config.localeMessages));
  const loadFailedText = $derived(componentLocaleFallbackText(i18n, activeLocale, 'tree.loadFailed', '加载失败', 'Load failed'));
  const selectLabelPrefix = $derived(componentLocaleFallbackText(i18n, activeLocale, 'common.select', '选择', 'Select'));

  const uid = $props.id();
  const nodeDomId = (id: string) => `svadmin-tree-${uid}-node-${id}`;
  let treeEl = $state<HTMLElement | null>(null);
  const rawInputNodes = $derived(remapTreeFieldNames(data ?? treeData ?? nodes, fieldNames));
  const normalizedNodes = $derived(normalizeTreeNodes(rawInputNodes));

  let internalExpanded = $state<string[]>(
    untrack(() => {
      if (defaultExpandedKeys !== undefined) return defaultExpandedKeys;
      return defaultExpandAll ? collectTreeNodeIds(normalizeTreeNodes(untrack(() => rawInputNodes))) : [];
    })
  );
  let loaded = $state<Record<string, TreeNode[]>>({});
  let loading = $state<Record<string, boolean>>({});
  let loadErrors = $state<Record<string, string>>({});
  let focusedId = $state<string | undefined>(undefined);
  let dragId = $state<string | undefined>(undefined);
  let dropTarget = $state<{ id: string; position: TreeDragInfo['position'] } | undefined>(undefined);
  let lastDragInfo: TreeDragInfo | undefined;
  const hoverExpand = createTreeHoverExpandController(400);
  $effect(() => () => hoverExpand.clear());

  let initialKeySync = false;
  $effect.pre(() => {
    if (!initialKeySync) {
      initialKeySync = true;
      if (defaultSelectedKeys !== undefined && selectedKeys.length === 0) {
        selectedKeys = defaultSelectedKeys;
      }
      if (defaultCheckedKeys !== undefined && checkedKeys.length === 0) {
        checkedKeys = defaultCheckedKeys;
      }
    }
  });

  function childrenOf(node: TreeNode): NormalizedTreeNode[] | undefined {
    const overridden = node.id === undefined ? undefined : loaded[node.id];
    if (overridden) return normalizeTreeNodes(overridden);
    return node.children === undefined ? undefined : normalizeTreeNodes(node.children);
  }

  function mergeLoadedChildren(items: NormalizedTreeNode[]): NormalizedTreeNode[] {
    return items.map((node) => {
      const children = childrenOf(node);
      return children === undefined ? { ...node } : { ...node, children: mergeLoadedChildren(children) };
    });
  }

  const effectiveNodes = $derived(mergeLoadedChildren(normalizedNodes));

  const index = $derived.by(() => {
    const map = new Map<string, { node: NormalizedTreeNode; parentId?: string; depth: number }>();
    const walk = (items: NormalizedTreeNode[], depth: number, parentId?: string) => {
      for (const node of items) {
        map.set(node.id, { node, depth, ...(parentId === undefined ? {} : { parentId }) });
        const children = childrenOf(node);
        if (children) walk(children, depth + 1, node.id);
      }
    };
    walk(effectiveNodes, 0);
    return map;
  });

  const expanded = $derived(new Set(expandedKeys ?? internalExpanded));

  const filteredEffectiveNodes = $derived.by(() => {
    const q = searchValue.trim();
    if (!q) return effectiveNodes;
    return filterTreeNodes(effectiveNodes, q, filterTreeNode);
  });

  const visible = $derived(buildVisibleTreeRows(filteredEffectiveNodes, expanded, searchValue.trim().length > 0, childrenOf));

  let treeScrollTop = $state(0);
  const viewportHeight = $derived(virtualHeight ?? viewportHeightProp);
  const resolvedLoadChildren = $derived(loadMore ?? loadChildren);
  const shouldVirtualize = $derived(virtualAlias === true ? visible.length > 0 : (Boolean(virtualAlias ?? virtualized) && visible.length >= virtualThreshold));
  const virtualStart = $derived(shouldVirtualize ? Math.max(0, Math.floor(treeScrollTop / itemHeight) - 5) : 0);
  const virtualEnd = $derived(
    shouldVirtualize ? Math.min(visible.length, Math.ceil((treeScrollTop + viewportHeight) / itemHeight) + 5) : visible.length,
  );
  const renderedVisible = $derived(shouldVirtualize ? visible.slice(virtualStart, virtualEnd) : visible);

  export async function scrollTo(
    key: string,
    options?: { expandAncestors?: boolean; align?: 'start' | 'center' | 'end' | 'nearest' },
  ): Promise<boolean> {
    if (!index.has(key)) return false;
    if (options?.expandAncestors !== false) {
      const ancestors: string[] = [];
      let cursor = index.get(key)?.parentId;
      while (cursor !== undefined) {
        if (!expanded.has(cursor)) ancestors.push(cursor);
        cursor = index.get(cursor)?.parentId;
      }
      if (ancestors.length > 0) {
        const nextExpanded = [...expanded, ...ancestors];
        if (expandedKeys !== undefined) {
          expandedKeys = nextExpanded;
        } else {
          internalExpanded = nextExpanded;
        }
        onexpand?.(nextExpanded);
        onExpand?.(nextExpanded);
        await tick();
      }
    }
    const pos = visible.findIndex((item) => item.node.id === key);
    if (pos < 0) return false;
    const align = options?.align ?? 'nearest';
    if (shouldVirtualize) {
      const itemTop = pos * itemHeight;
      const itemBottom = itemTop + itemHeight;
      let nextTop = treeScrollTop;
      if (align === 'start') {
        nextTop = itemTop;
      } else if (align === 'center') {
        nextTop = Math.max(0, itemTop - (viewportHeight - itemHeight) / 2);
      } else if (align === 'end') {
        nextTop = Math.max(0, itemBottom - viewportHeight);
      } else if (itemTop < treeScrollTop) {
        nextTop = itemTop;
      } else if (itemBottom > treeScrollTop + viewportHeight) {
        nextTop = Math.max(0, itemBottom - viewportHeight);
      }
      treeScrollTop = nextTop;
      if (treeEl) treeEl.scrollTop = nextTop;
      return true;
    }
    const targetRow = treeEl?.querySelector<HTMLElement>(`[data-tree-node-id="${CSS.escape(key)}"]`);
    if (targetRow && typeof targetRow.scrollIntoView === 'function') {
      targetRow.scrollIntoView({ block: align });
    }
    return true;
  }

  const selected = $derived(new Set(selectedKeys));
  const checked = $derived.by(() => {
    const set = new Set(checkedKeys);
    if (checkStrictly) return set;
    for (const id of checkedKeys) {
      const entry = index.get(id);
      if (entry) {
        for (const subId of subtreeIds(entry.node)) {
          const target = index.get(subId)?.node;
          if (target && !target.disabled) set.add(subId);
        }
      }
    }
    return set;
  });

  function setExpanded(next: string[]): void {
    if (expandedKeys === undefined) internalExpanded = next;
    else expandedKeys = next;
    onexpand?.(next);
    onExpand?.(next);
  }

  function needsLoad(node: NormalizedTreeNode): boolean {
    return Boolean(resolvedLoadChildren) && childrenOf(node) === undefined && node.isLeaf !== true && node.hasChildren !== false;
  }

  async function loadNode(node: NormalizedTreeNode): Promise<void> {
    if (!resolvedLoadChildren || loading[node.id]) return;
    loading = { ...loading, [node.id]: true };
    loadErrors = Object.fromEntries(Object.entries(loadErrors).filter(([key]) => key !== node.id));
    try {
      const children = await resolvedLoadChildren(node);
      loaded = { ...loaded, [node.id]: children };
      onload?.(node.id, children);
      onLoad?.(node.id, children);
    } catch {
      loadErrors = { ...loadErrors, [node.id]: loadFailedText };
    } finally {
      loading = { ...loading, [node.id]: false };
    }
  }

  async function toggleExpand(node: NormalizedTreeNode): Promise<void> {
    if (disabled || node.disabled) return;
    if (expanded.has(node.id)) {
      setExpanded([...expanded].filter((id) => id !== node.id));
      return;
    }
    if (needsLoad(node)) await loadNode(node);
    setExpanded([...expanded, node.id]);
  }

  function handleRowClick(node: NormalizedTreeNode): void {
    if (disabled || node.disabled) return;
    if (actionOnClick === 'expand') void toggleExpand(node);
    else if (actionOnClick === 'check' && checkable) toggleCheck(node);
    if (selectable) selectNode(node);
  }

  function handleRowDblClick(node: NormalizedTreeNode): void {
    if (disabled || node.disabled) return;
    if (expandOnDoubleClick && toggleable(node)) void toggleExpand(node);
    ondoubleclick?.(node);
  }

  function applyCheckedStrategy(keys: string[]): string[] {
    if (checkStrictly || checkedStrategy === 'all') return keys;
    const keySet = new Set(keys);
    if (checkedStrategy === 'child') {
      return keys.filter((id) => {
        const node = index.get(id)?.node;
        return !node || !(childrenOf(node)?.length);
      });
    }
    return keys.filter((id) => {
      const parentId = index.get(id)?.parentId;
      return !parentId || !keySet.has(parentId);
    });
  }

  function selectNode(node: NormalizedTreeNode): void {
    if (disabled || node.disabled || !selectable) return;
    const next = multiple
      ? (selected.has(node.id) ? selectedKeys.filter((id) => id !== node.id) : [...selectedKeys, node.id])
      : [node.id];
    selectedKeys = next;
    const nextNodes = next.flatMap((id) => {
      const entry = index.get(id)?.node;
      return entry === undefined ? [] : [entry];
    });
    onselect?.(next, nextNodes);
    onSelect?.(next, nextNodes);
  }

  function subtreeIds(node: NormalizedTreeNode): string[] {
    const children = childrenOf(node);
    return [node.id, ...(children ? children.flatMap(subtreeIds) : [])];
  }

  function checkState(node: NormalizedTreeNode, keys: ReadonlySet<string> = checked): 'checked' | 'half' | 'none' {
    if (checkStrictly) return keys.has(node.id) ? 'checked' : 'none';
    const children = childrenOf(node);
    if (!children?.length) return keys.has(node.id) ? 'checked' : 'none';
    const states = children.map((child) => checkState(child, keys));
    if (states.every((state) => state === 'checked')) return 'checked';
    if (states.some((state) => state !== 'none')) return 'half';
    return keys.has(node.id) ? 'checked' : 'none';
  }

  function halfCheckedKeys(): string[] {
    if (checkStrictly) return [];
    return [...index.keys()].filter((id) => {
      const entry = index.get(id);
      return entry !== undefined && checkState(entry.node) === 'half';
    });
  }

  function toggleCheck(node: NormalizedTreeNode): void {
    if (disabled || node.disabled) return;
    if (checkStrictly) {
      const next = new Set(checked);
      if (next.has(node.id)) next.delete(node.id);
      else next.add(node.id);
      checkedKeys = [...next];
      const info = { checkedKeys, halfCheckedKeys: [] };
      oncheck?.(checkedKeys, info);
      onCheck?.(checkedKeys, info);
      return;
    }
    const ids = subtreeIds(node).filter((id) => {
      const target = index.get(id)?.node;
      return target !== undefined && !target.disabled;
    });
    const next = new Set(checked);
    const allChecked = ids.every((id) => next.has(id));
    for (const id of ids) {
      if (allChecked) next.delete(id);
      else next.add(id);
    }
    let parentId = index.get(node.id)?.parentId;
    while (parentId !== undefined) {
      const parent = index.get(parentId)?.node;
      if (!parent) break;
      const children = childrenOf(parent) ?? [];
      const enabled = children.filter((child) => !child.disabled);
      if (enabled.length > 0 && enabled.every((child) => checkState(child, next) === 'checked')) next.add(parent.id);
      else next.delete(parent.id);
      parentId = index.get(parentId)?.parentId;
    }
    checkedKeys = applyCheckedStrategy([...next]);
    const info = { checkedKeys: [...checkedKeys], halfCheckedKeys: halfCheckedKeys() };
    oncheck?.(info.checkedKeys, info);
    onCheck?.(info.checkedKeys, info);
  }

  function focusTreeNodeById(id: string | undefined): void {
    if (!id) return;
    focusedId = id;
    if (shouldVirtualize && treeEl) {
      const idx = visible.findIndex((item) => item.node.id === id);
      if (idx >= 0) {
        const rowTop = idx * itemHeight;
        const rowBottom = rowTop + itemHeight;
        if (rowTop < treeScrollTop) {
          treeScrollTop = rowTop;
          treeEl.scrollTop = rowTop;
        } else if (rowBottom > treeScrollTop + viewportHeight) {
          const nextTop = rowBottom - viewportHeight;
          treeScrollTop = nextTop;
          treeEl.scrollTop = nextTop;
        }
      }
    }
    void tick().then(() => document.getElementById(nodeDomId(id))?.focus());
  }

  function moveFocus(delta: number): void {
    if (visible.length === 0) return;
    const current = visible.findIndex((item) => item.node.id === focusedId);
    const next = Math.max(0, Math.min(visible.length - 1, current < 0 ? 0 : current + delta));
    focusTreeNodeById(visible[next]?.node.id);
  }

  function handleKeydown(event: KeyboardEvent, item: { node: NormalizedTreeNode; parentId?: string | undefined }): void {
    if (disabled) return;
    const node = item.node;
    const isRtl = isRtlDirection(event.currentTarget as Element, config.direction);
    const openKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const closeKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    switch (event.key) {
      case 'ArrowDown': event.preventDefault(); moveFocus(1); break;
      case 'ArrowUp': event.preventDefault(); moveFocus(-1); break;
      case 'Home': event.preventDefault(); focusTreeNodeById(visible[0]?.node.id); break;
      case 'End': event.preventDefault(); focusTreeNodeById(visible[visible.length - 1]?.node.id); break;
      case openKey:
        event.preventDefault();
        if (!node.disabled && toggleable(node) && !expanded.has(node.id)) void toggleExpand(node);
        else if (expanded.has(node.id) && childrenOf(node)?.[0]) moveFocus(1);
        break;
      case closeKey:
        event.preventDefault();
        if (!node.disabled && expanded.has(node.id)) setExpanded([...expanded].filter((id) => id !== node.id));
        else if (item.parentId) focusTreeNodeById(item.parentId);
        break;
      case 'Enter': event.preventDefault(); selectNode(node); break;
      case ' ': event.preventDefault(); if (checkable) toggleCheck(node); else selectNode(node); break;
    }
  }

  function handleDragStart(event: DragEvent, node: NormalizedTreeNode): void {
    if (!isTreeNodeDraggable(draggable, node, disabled)) return;
    dragId = node.id;
    lastDragInfo = undefined;
    event.dataTransfer?.setData('text/plain', node.id);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
    onDragStart?.(node);
  }

  function buildDragInfo(sourceId: string, targetId: string, position: TreeDragInfo['position']): TreeDragInfo | undefined {
    const dragNode = index.get(sourceId)?.node;
    const dropNode = index.get(targetId)?.node;
    if (!dragNode || !dropNode) return undefined;
    return { dragId: sourceId, dropId: targetId, position, dropPosition: toTreeDropPositionNumber(position), dragNode, dropNode };
  }

  function canAcceptDrop(sourceId: string, targetId: string, position: TreeDragInfo['position']): boolean {
    if (sourceId === targetId) return false;
    if (isDescendantKey(effectiveNodes, sourceId, targetId)) return false;
    const info = buildDragInfo(sourceId, targetId, position);
    if (!info) return false;
    return allowDrop ? allowDrop(info) : true;
  }

  function handleDragOver(event: DragEvent, node: NormalizedTreeNode): void {
    if (!draggable || disabled || node.disabled || dragId === undefined || dragId === node.id) return;
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const { position } = computeTreeDropPosition(event.clientY - rect.top, rect.height);
    if (!canAcceptDrop(dragId, node.id, position)) {
      dropTarget = undefined;
      hoverExpand.clear();
      return;
    }
    event.preventDefault();
    dropTarget = { id: node.id, position };
    hoverExpand.schedule(node, expanded.has(node.id), toggleable(node), (targetNode) => { void toggleExpand(targetNode as NormalizedTreeNode); });
  }

  function handleDragLeave(node: NormalizedTreeNode): void {
    if (dropTarget?.id === node.id) dropTarget = undefined;
    hoverExpand.clear();
  }

  function handleDrop(event: DragEvent, node: NormalizedTreeNode): void {
    if (!draggable || dragId === undefined) return;
    event.preventDefault();
    hoverExpand.clear();
    const position = dropTarget?.id === node.id ? dropTarget.position : 'inside';
    if (canAcceptDrop(dragId, node.id, position)) {
      const info = buildDragInfo(dragId, node.id, position);
      if (info) {
        lastDragInfo = info;
        ondragend?.(info);
        ondrop?.(info);
        onDrop?.(info);
      }
    }
    dragId = undefined;
    dropTarget = undefined;
  }

  function handleDragEnd(): void {
    hoverExpand.clear();
    dragId = undefined;
    dropTarget = undefined;
    onDragEnd?.(lastDragInfo);
    lastDragInfo = undefined;
  }

  const toggleable = (node: NormalizedTreeNode): boolean => Boolean(childrenOf(node)?.length) || needsLoad(node);
  const baseSlots = $derived.by(() => {
    const raw = treeRecipe({ showLine });
    return {
      ...raw,
      root: cn(
        raw.root,
        'grid gap-px text-foreground text-[length:var(--svadmin-text-body)] leading-[1.5715] data-[size=small]:text-[length:var(--svadmin-text-caption,0.75rem)] data-[size=mini]:text-[length:var(--svadmin-text-caption,0.75rem)]',
      ),
      row: cn(
        raw.row,
        'relative rounded-[2px] cursor-pointer outline-none hover:bg-[var(--svadmin-tree-node-hover-bg,var(--svadmin-fill-2,var(--muted)))] [&.is-selected]:bg-[var(--svadmin-tree-node-selected-bg,var(--svadmin-fill-2,var(--muted)))] [&.is-selected]:text-[var(--svadmin-tree-node-selected-color,var(--primary))] [&.is-disabled]:cursor-not-allowed [&.is-disabled]:opacity-100 [&.is-disabled]:text-[var(--svadmin-text-4)] [&.is-dragging]:opacity-45 data-[drop-position=inside]:bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] data-[drop-position=inside]:shadow-[inset_0_0_0_1px_var(--primary)]',
        blockNode && 'w-full',
      ),
      indent: cn(
        raw.indent,
        'flex items-center gap-[var(--svadmin-space-1)] min-h-[var(--svadmin-tree-node-height,2rem)] py-[0.2rem] pe-[var(--svadmin-space-2)]',
        (size === 'small' || size === 'mini') && 'min-h-6',
      ),
      switcher: cn(
        raw.switcher,
        'inline-flex shrink-0 items-center justify-center size-5 p-0 border-0 rounded-[var(--radius-sm)] bg-transparent text-muted-foreground cursor-pointer hover:bg-muted hover:text-foreground disabled:cursor-not-allowed',
      ),
      item: cn(
        raw.item,
        'flex flex-1 min-w-0 items-center gap-[var(--svadmin-space-1)] rounded-[2px] outline-none focus-visible:shadow-[inset_0_0_0_var(--svadmin-focus-width)_var(--ring)]',
      ),
      label: cn(raw.label, 'min-w-0 truncate'),
      empty: cn(raw.empty, 'm-0 p-[var(--svadmin-space-4)] text-muted-foreground text-center'),
    };
  });
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Tree',
      props: { size, blockNode, checkable, selectable, multiple, showLine, draggable, disabled, virtualized },
      baseClasses: baseSlots,
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );
  const slots = $derived(anatomy.classes);
</script>

{#snippet treeRow(item: VisibleTreeRow, position: number, rowHeight?: number)}
  {@const node = item.node}
  {@const state = checkable ? checkState(node) : 'none'}
  <div
    role="none"
    data-tree-node-id={node.id}
    class={slots.row}
    class:is-selected={selected.has(node.id)}
    class:is-disabled={disabled || node.disabled}
    class:is-dragging={dragId === node.id}
    data-drop-position={dropTarget?.id === node.id ? dropTarget.position : undefined}
    data-drop-level={dropTarget?.id === node.id ? item.depth : undefined}
    draggable={isTreeNodeDraggable(draggable, node, disabled) ? 'true' : undefined}
    style={joinInlineStyles(`${rowHeight !== undefined ? `height:${rowHeight}px;` : ''}--svadmin-tree-line-offset:${item.depth * 1.25}rem;`, anatomy.styles.row)}
    data-has-depth={item.depth > 0 ? 'true' : undefined}
    ondragstart={(event) => handleDragStart(event, node)}
    ondragover={(event) => handleDragOver(event, node)}
    ondragleave={() => handleDragLeave(node)}
    ondrop={(event) => handleDrop(event, node)}
    ondragend={handleDragEnd}
  >
    {#if dropTarget?.id === node.id && dropTarget.position !== 'inside'}
      <span
        class="svadmin-tree__drop-indicator pointer-events-none absolute start-[calc(var(--svadmin-tree-line-offset,0px)+6px)] end-0 z-1 h-0.5 rounded-full bg-primary data-[position=before]:top-0 data-[position=after]:bottom-0 before:absolute before:-start-1.5 before:top-1/2 before:-mt-[3px] before:box-border before:size-1.5 before:rounded-full before:border-2 before:border-primary before:bg-card before:content-['']"
        data-position={dropTarget.position}
        aria-hidden="true"
      ></span>
    {/if}
    {#if showLine && item.depth > 0}
      {#each item.ancestorLines.slice(0, item.depth - 1) as hasContinuation, lvl (lvl)}
        {#if hasContinuation}
          <span class="svadmin-tree__line-v pointer-events-none absolute inset-y-0 w-px bg-border" aria-hidden="true" style:inset-inline-start={`${lvl * 1.25 + 0.625}rem`}></span>
        {/if}
      {/each}
      <span
        class="svadmin-tree__line-connector pointer-events-none absolute top-0 h-1/2 w-2.5 border-s border-b border-border data-[last=false]:after:absolute data-[last=false]:after:-start-px data-[last=false]:after:top-full data-[last=false]:after:h-full data-[last=false]:after:w-px data-[last=false]:after:bg-border data-[last=false]:after:content-['']"
        data-last={item.isLast ? 'true' : 'false'}
        aria-hidden="true"
        style:inset-inline-start={`${(item.depth - 1) * 1.25 + 0.625}rem`}
      ></span>
    {/if}
    <span class={slots.indent} style={joinInlineStyles(`padding-inline-start:${item.depth * 1.25}rem`, anatomy.styles.indent)}>
      {#if isTreeDragHandleVisible(draggable, node, disabled)}
        <span class="svadmin-tree__drag-handle inline-flex cursor-grab items-center text-muted-foreground" aria-hidden="true"><GripVertical size={12} /></span>
      {/if}
      {#if toggleable(node)}
        <button
          type="button"
          class={slots.switcher}
          style={anatomy.styles.switcher}
          aria-label={`${expanded.has(node.id) ? componentText(i18n, activeLocale, 'tree.collapse', config.localeMessages) : componentText(i18n, activeLocale, 'tree.expand', config.localeMessages)} ${node.label}`}
          tabindex="-1"
          disabled={disabled || node.disabled}
          onclick={(event) => { event.stopPropagation(); void toggleExpand(node); }}
        >
          {#if loading[node.id]}
            <Loader2 class="svadmin-tree__spinner animate-spin" size={14} />
          {:else}
            <span class={cn('svadmin-tree__chevron-wrap inline-flex transition-transform duration-150 motion-reduce:transition-none', expanded.has(node.id) ? 'is-open rotate-90' : 'rtl:rotate-180')}><ChevronRight class="svadmin-tree__chevron" size={14} /></span>
          {/if}
        </button>
      {:else}
        <span class={cn(slots.switcher, 'svadmin-tree__switcher--leaf pointer-events-none')} style={anatomy.styles.switcher} aria-hidden="true"></span>
      {/if}
      {#if checkable}
        <Checkbox
          tabindex={-1}
          checked={state === 'checked'}
          indeterminate={state === 'half'}
          disabled={disabled || node.disabled}
          onclick={(event: MouseEvent) => event.stopPropagation()}
          onCheckedChange={() => toggleCheck(node)}
          aria-label={`${selectLabelPrefix} ${node.label}`}
        />
      {/if}
      <div
        id={nodeDomId(node.id)}
        data-node-id={node.id}
        role="treeitem"
        aria-level={item.depth + 1}
        aria-selected={selected.has(node.id)}
        aria-expanded={toggleable(node) ? expanded.has(node.id) : undefined}
        aria-checked={checkable ? (state === 'half' ? 'mixed' : state === 'checked') : undefined}
        aria-disabled={node.disabled || disabled || undefined}
        tabindex={focusedId === node.id || (focusedId === undefined && position === 0) ? 0 : -1}
        class={slots.item}
        style={anatomy.styles.item}
        onclick={() => handleRowClick(node)}
        ondblclick={() => handleRowDblClick(node)}
        onfocusin={() => { focusedId = node.id; }}
        onkeydown={(event) => handleKeydown(event, item)}
      >
        {#if nodeIcon}
          <span class="svadmin-tree__icon inline-flex shrink-0 items-center">{@render nodeIcon({ node, expanded: expanded.has(node.id) })}</span>
        {/if}
        <span class={slots.label} style={anatomy.styles.label}>
          {#if titleRender}
            {@render titleRender(node)}
          {:else if highlightSearch && searchValue.trim()}
            <SearchHighlightLabel text={node.label} query={searchValue} />
          {:else}
            {node.label}
          {/if}
        </span>
      </div>
      {#if extraRender}<span class="svadmin-tree__extra ms-auto inline-flex items-center">{@render extraRender(node)}</span>{/if}
      {#if loadErrors[node.id]}<span class="svadmin-tree__error text-[length:var(--svadmin-text-caption)] text-destructive" role="alert">{loadErrors[node.id]}</span>{/if}
    </span>
  </div>
{/snippet}

<div
  bind:this={treeEl}
  class={cn(slots.root, className)}
  role="tree"
  aria-multiselectable={multiple || checkable}
  aria-disabled={disabled || undefined}
  data-disabled={disabled || undefined}
  data-size={size}
  data-block-node={blockNode ? 'true' : undefined}
  style={joinInlineStyles(shouldVirtualize ? `max-height:${viewportHeight}px;overflow-y:auto;` : undefined, styleProp, anatomy.styles.root)}
  onscroll={(event) => { if (shouldVirtualize) treeScrollTop = event.currentTarget.scrollTop; }}
>
  {#if shouldVirtualize}
    <div style={`height:${visible.length * itemHeight}px;position:relative;`}>
      <div style={`position:absolute;top:${virtualStart * itemHeight}px;left:0;right:0;`}>
        {#each renderedVisible as item, offset (item.node.id)}
          {@render treeRow(item, virtualStart + offset, itemHeight)}
        {/each}
      </div>
    </div>
  {:else}
    {#each renderedVisible as item, position (item.node.id)}
      {@render treeRow(item, position)}
    {:else}
      {#if renderEmpty && emptyTextProp === undefined}
        <div class={slots.empty} style={anatomy.styles.empty}>{@render renderEmpty()}</div>
      {:else}
        <p class={slots.empty} style={anatomy.styles.empty}>{emptyText}</p>
      {/if}
    {/each}
  {/if}
</div>
