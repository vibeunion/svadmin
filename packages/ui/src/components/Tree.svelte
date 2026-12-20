<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte';
  import { ChevronRight, Loader2 } from '@lucide/svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { componentText, resolveComponentLocale } from './component-messages.js';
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
  import { splitHighlightSegments } from './text-highlight.js';
  import { filterTreeNodes, isDescendantKey, remapTreeFieldNames, type TreeFieldNames } from './tree-utils.js';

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

  /** 归一化后 id / label 一定存在，后续索引与渲染都按这个类型收窄。 */
  type NormalizedTreeNode = Omit<TreeNode, 'children'> & {
    id: string;
    label: string;
    children?: NormalizedTreeNode[] | undefined;
  };
  /** 子节点来源既可能是归一化结果，也可能是调用方传入的原始节点。 */
  type NaiveNodeLike = TreeNode;

  function normalizeNode(raw: TreeNode): NormalizedTreeNode {
    const id = raw.id ?? raw.key ?? '';
    const label = raw.label ?? raw.title ?? '';
    const { children, ...rest } = raw;
    return {
      ...rest,
      id,
      label,
      ...(children === undefined ? {} : { children: children.map(normalizeNode) }),
    };
  }

  export interface TreeCheckInfo {
    checkedKeys: string[];
    halfCheckedKeys: string[];
  }

  export interface TreeDragInfo {
    dragId: string;
    dropId: string;
    position: 'before' | 'inside' | 'after';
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
    draggable?: boolean;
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
  const loadFailedText = $derived.by(() => {
    const override = config.localeMessages?.['tree.loadFailed'];
    if (override !== undefined) return override;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t('tree.loadFailed') : translateForLocale(activeLocale, 'tree.loadFailed');
    if (translated && translated !== 'tree.loadFailed') return translated;
    return normalizedTarget.startsWith('zh') ? '加载失败' : 'Load failed';
  });
  const selectLabelPrefix = $derived.by(() => {
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t('common.select') : translateForLocale(activeLocale, 'common.select');
    if (translated && translated !== 'common.select') return translated;
    return normalizedTarget.startsWith('zh') ? '选择' : 'Select';
  });

  const uid = $props.id();
  const nodeDomId = (id: string) => `svadmin-tree-${uid}-node-${id}`;
  let treeEl = $state<HTMLElement | null>(null);
  const rawInputNodes = $derived(remapTreeFieldNames(data ?? treeData ?? nodes, fieldNames));
  const normalizedNodes = $derived(rawInputNodes.map(normalizeNode));

  let internalExpanded = $state<string[]>(
    untrack(() => {
      if (defaultExpandedKeys !== undefined) return defaultExpandedKeys;
      return defaultExpandAll ? collectIds(untrack(() => rawInputNodes.map(normalizeNode))) : [];
    })
  );
  let loaded = $state<Record<string, TreeNode[]>>({});
  let loading = $state<Record<string, boolean>>({});
  let loadErrors = $state<Record<string, string>>({});
  let focusedId = $state<string | undefined>(undefined);
  let dragId = $state<string | undefined>(undefined);
  let dropTarget = $state<{ id: string; position: TreeDragInfo['position'] } | undefined>(undefined);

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

  function collectIds(items: NormalizedTreeNode[]): string[] {
    return items.flatMap((node) => [node.id, ...(node.children ? collectIds(node.children as NormalizedTreeNode[]) : [])]);
  }

  function childrenOf(node: NaiveNodeLike): NormalizedTreeNode[] | undefined {
    const overridden = node.id === undefined ? undefined : loaded[node.id];
    if (overridden) return overridden.map(normalizeNode);
    return node.children?.map(normalizeNode);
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

  const visible = $derived.by(() => {
    const out: Array<{
      node: NormalizedTreeNode;
      depth: number;
      parentId?: string;
      ancestorLines: boolean[];
      isLast: boolean;
    }> = [];
    const walk = (items: NormalizedTreeNode[], depth: number, ancestorLines: boolean[], parentId?: string) => {
      items.forEach((node, idx) => {
        const isLast = idx === items.length - 1;
        out.push({ node, depth, ancestorLines, isLast, ...(parentId === undefined ? {} : { parentId }) });
        const children = childrenOf(node);
        if (children && (expanded.has(node.id) || searchValue.trim().length > 0)) {
          walk(children, depth + 1, [...ancestorLines, !isLast], node.id);
        }
      });
    };
    walk(filteredEffectiveNodes, 0, []);
    return out;
  });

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

  function handleKeydown(event: KeyboardEvent, item: { node: NormalizedTreeNode; parentId?: string }): void {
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
    if (!draggable || disabled || node.disabled) return;
    dragId = node.id;
    event.dataTransfer?.setData('text/plain', node.id);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  function canAcceptDrop(sourceId: string, targetId: string, position: TreeDragInfo['position']): boolean {
    if (sourceId === targetId) return false;
    if (isDescendantKey(effectiveNodes, sourceId, targetId)) return false;
    return allowDrop ? allowDrop({ dragId: sourceId, dropId: targetId, position }) : true;
  }

  function handleDragOver(event: DragEvent, node: NormalizedTreeNode): void {
    if (!draggable || disabled || node.disabled || dragId === undefined || dragId === node.id) return;
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const offset = event.clientY - rect.top;
    const position: TreeDragInfo['position'] = offset < rect.height / 3 ? 'before' : offset > (rect.height * 2) / 3 ? 'after' : 'inside';
    if (!canAcceptDrop(dragId, node.id, position)) {
      dropTarget = undefined;
      return;
    }
    event.preventDefault();
    dropTarget = { id: node.id, position };
  }

  function handleDrop(event: DragEvent, node: NormalizedTreeNode): void {
    if (!draggable || dragId === undefined) return;
    event.preventDefault();
    const position = dropTarget?.id === node.id ? dropTarget.position : 'inside';
    if (canAcceptDrop(dragId, node.id, position)) {
      const info: TreeDragInfo = { dragId, dropId: node.id, position };
      ondragend?.(info);
      ondrop?.(info);
    }
    dragId = undefined;
    dropTarget = undefined;
  }

  const toggleable = (node: NormalizedTreeNode): boolean => Boolean(childrenOf(node)?.length) || needsLoad(node);
  const baseSlots = $derived(treeRecipe({ showLine }));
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

{#snippet treeRow(item: { node: NormalizedTreeNode; depth: number; parentId?: string; ancestorLines: boolean[]; isLast: boolean }, position: number, rowHeight?: number)}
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
    draggable={draggable && !disabled && !node.disabled ? 'true' : undefined}
    style={joinInlineStyles(`${rowHeight !== undefined ? `height:${rowHeight}px;` : ''}--svadmin-tree-line-offset:${item.depth * 1.25}rem;`, anatomy.styles.row)}
    data-has-depth={item.depth > 0 ? 'true' : undefined}
    ondragstart={(event) => handleDragStart(event, node)}
    ondragover={(event) => handleDragOver(event, node)}
    ondragleave={() => { if (dropTarget?.id === node.id) dropTarget = undefined; }}
    ondrop={(event) => handleDrop(event, node)}
    ondragend={() => { dragId = undefined; dropTarget = undefined; }}
  >
    {#if showLine && item.depth > 0}
      {#each item.ancestorLines.slice(0, item.depth - 1) as hasContinuation, lvl (lvl)}
        {#if hasContinuation}
          <span class="svadmin-tree__line-v" aria-hidden="true" style:inset-inline-start={`${lvl * 1.25 + 0.625}rem`}></span>
        {/if}
      {/each}
      <span
        class="svadmin-tree__line-connector"
        data-last={item.isLast ? 'true' : 'false'}
        aria-hidden="true"
        style:inset-inline-start={`${(item.depth - 1) * 1.25 + 0.625}rem`}
      ></span>
    {/if}
    <span class={slots.indent} style={joinInlineStyles(`padding-inline-start:${item.depth * 1.25}rem`, anatomy.styles.indent)}>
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
            <Loader2 class="svadmin-tree__spinner" size={14} />
          {:else}
            <span class="svadmin-tree__chevron-wrap" class:is-open={expanded.has(node.id)}><ChevronRight class="svadmin-tree__chevron" size={14} /></span>
          {/if}
        </button>
      {:else}
        <span class={cn(slots.switcher, 'svadmin-tree__switcher--leaf')} style={anatomy.styles.switcher} aria-hidden="true"></span>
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
            {#each splitHighlightSegments(node.label, searchValue) as seg, sIdx (sIdx)}
              {#if seg.match}<mark class="svadmin-highlight-mark bg-primary/15 text-primary rounded-xs">{seg.text}</mark>{:else}{seg.text}{/if}
            {/each}
          {:else}
            {node.label}
          {/if}
        </span>
      </div>
      {#if extraRender}<span class="svadmin-tree__extra ms-auto inline-flex items-center">{@render extraRender(node)}</span>{/if}
      {#if loadErrors[node.id]}<span class="svadmin-tree__error" role="alert">{loadErrors[node.id]}</span>{/if}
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

<style>
  .svadmin-tree { display: grid; gap: 1px; color: var(--foreground); font-size: var(--svadmin-text-body); line-height: 1.5715; }
  .svadmin-tree:is([data-size='small'], [data-size='mini']) { font-size: var(--svadmin-text-caption, 0.75rem); }
  .svadmin-tree:is([data-size='small'], [data-size='mini']) .svadmin-tree__indent { min-height: 1.5rem; }
  .svadmin-tree[data-block-node='true'] .svadmin-tree__row { width: 100%; }
  .svadmin-tree__row { position: relative; border-radius: 2px; cursor: pointer; outline: none; }
  .svadmin-tree__row:hover { background: var(--svadmin-tree-node-hover-bg, var(--svadmin-fill-2, var(--muted))); }
  .svadmin-tree__row.is-selected { background: var(--svadmin-tree-node-selected-bg, var(--svadmin-fill-2, var(--muted))); color: var(--svadmin-tree-node-selected-color, var(--primary)); }
  .svadmin-tree__item { display: flex; flex: 1; min-width: 0; align-items: center; gap: var(--svadmin-space-1); border-radius: 2px; outline: none; }
  .svadmin-tree__item:focus-visible { box-shadow: inset 0 0 0 var(--svadmin-focus-width) var(--ring); }
  .svadmin-tree__row.is-disabled { cursor: not-allowed; opacity: 1; color: var(--svadmin-text-4); }
  .svadmin-tree__row.is-dragging { opacity: 0.45; }
  .svadmin-tree__row[data-drop-position='inside'] { background: color-mix(in srgb, var(--primary) 14%, transparent); box-shadow: inset 0 0 0 1px var(--primary); }
  .svadmin-tree__row[data-drop-position='before']::before,
  .svadmin-tree__row[data-drop-position='after']::after { position: absolute; inset-inline-start: var(--svadmin-tree-line-offset, 0px); inset-inline-end: 0; height: 2px; background: var(--primary); border-radius: 999px; content: ''; }
  .svadmin-tree__row[data-drop-position='before']::before { inset-block-start: 0; }
  .svadmin-tree__row[data-drop-position='after']::after { inset-block-end: 0; }
  .svadmin-tree__indent { display: flex; align-items: center; gap: var(--svadmin-space-1); min-height: var(--svadmin-tree-node-height, 2rem); padding-block: 0.2rem; padding-inline-end: var(--svadmin-space-2); }
  .svadmin-tree__switcher { display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center; width: 1.25rem; height: 1.25rem; padding: 0; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--muted-foreground); cursor: pointer; }
  .svadmin-tree__switcher:hover { background: var(--muted); color: var(--foreground); }
  .svadmin-tree__switcher:disabled { cursor: not-allowed; }
  .svadmin-tree__switcher--leaf { pointer-events: none; }
  .svadmin-tree__chevron-wrap { display: inline-flex; transition: transform var(--svadmin-motion-fast) var(--svadmin-motion-easing); }
  .svadmin-tree__chevron-wrap.is-open { transform: rotate(90deg); }
  :global([dir='rtl']) .svadmin-tree__chevron-wrap:not(.is-open) { transform: rotate(180deg); }
  .svadmin-tree__spinner { animation: svadmin-tree-spin 0.8s linear infinite; }
  .svadmin-tree__label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .svadmin-tree__error { color: var(--destructive); font-size: var(--svadmin-text-caption); }
  .svadmin-tree__empty { margin: 0; padding: var(--svadmin-space-4); color: var(--muted-foreground); text-align: center; }
  .svadmin-tree__line-v { position: absolute; inset-block: 0; width: 1px; background: var(--border); pointer-events: none; }
  .svadmin-tree__line-connector { position: absolute; inset-block-start: 0; height: 50%; width: 0.625rem; border-inline-start: 1px solid var(--border); border-bottom: 1px solid var(--border); pointer-events: none; }
  .svadmin-tree__line-connector[data-last='false']::after { position: absolute; inset-block-start: 100%; inset-inline-start: -1px; height: 100%; width: 1px; background: var(--border); content: ''; }
  @keyframes svadmin-tree-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .svadmin-tree__chevron-wrap { transition: none; } }
</style>
