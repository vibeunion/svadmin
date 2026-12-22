<script module lang="ts">
  import type { TreeDataSimpleMode } from './tree-utils.js';
  import type { TreeCheckedProjectionStrategy as _TreeCheckedProjectionStrategy } from './tree-table-virtual.js';

  export type TreeCheckedStrategy = _TreeCheckedProjectionStrategy;

  export interface TreeTransferItem {
    key?: string | number | undefined;
    id?: string | undefined;
    pId?: string | number | null | undefined;
    title?: string | undefined;
    label?: string | undefined;
    description?: string | undefined;
    disabled?: boolean | undefined;
    isLeaf?: boolean | undefined;
    children?: TreeTransferItem[] | undefined;
    [key: string]: unknown;
  }

  export interface TreeTransferProps {
    dataSource?: TreeTransferItem[] | undefined;
    data?: TreeTransferItem[] | undefined;
    treeData?: TreeTransferItem[] | undefined;
    treeDataSimpleMode?: TreeDataSimpleMode | undefined;
    targetKeys?: (string | number)[] | undefined;
    defaultTargetKeys?: (string | number)[] | undefined;
    titles?: [string, string] | undefined;
    showSearch?: boolean | undefined;
    searchPlaceholder?: [string, string] | string | undefined;
    disabled?: boolean | undefined;
    oneWay?: boolean | undefined;
    checkStrictly?: boolean | undefined;
    checkedStrategy?: TreeCheckedStrategy | undefined;
    targetMode?: 'list' | 'tree' | undefined;
    /** 10k+ 节点双栏虚拟滚动（节点数 >= virtualThreshold 时自动启用，传 false 可关闭） */
    virtual?: boolean | undefined;
    virtualThreshold?: number | undefined;
    itemHeight?: number | undefined;
    viewportHeight?: number | undefined;
    emptyText?: string | undefined;
    filterOption?: ((query: string, item: TreeTransferItem) => boolean) | undefined;
    class?: string | undefined;
    onChange?: ((
      nextTargetKeys: (string | number)[],
      direction: 'left' | 'right',
      moveKeys: (string | number)[],
    ) => void) | undefined;
    onchange?: ((
      nextTargetKeys: (string | number)[],
      direction: 'left' | 'right',
      moveKeys: (string | number)[],
    ) => void) | undefined;
  }
</script>

<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';
  import { untrack } from 'svelte';
  import { ChevronLeft, ChevronRight, Search, Trash2 } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { computeVirtualRange } from '../virtual-window.js';
  import Tree, { type TreeNode } from './Tree.svelte';
  import { buildTreeFromSimpleMode } from './tree-utils.js';
  import { projectTreeCheckedStrategyKeys } from './tree-table-virtual.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import { Button } from './ui/button/index.js';
  import { Input } from './ui/input/index.js';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';

  let {
    dataSource = [],
    data,
    treeData,
    treeDataSimpleMode,
    targetKeys = $bindable<(string | number)[]>([]),
    defaultTargetKeys,
    titles,
    showSearch = false,
    searchPlaceholder,
    disabled: disabledProp,
    oneWay = false,
    checkStrictly = false,
    checkedStrategy = 'child',
    targetMode = 'list',
    virtual,
    virtualThreshold = 80,
    itemHeight = 32,
    viewportHeight = 256,
    emptyText,
    filterOption,
    class: className = '',
    onChange,
    onchange,
  }: TreeTransferProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  function transferText(key: string, en: string, zh: string): string {
    const override = config.localeMessages?.[key];
    if (override !== undefined) return override;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t(key) : translateForLocale(activeLocale, key);
    if (translated && translated !== key) {
      return normalizedTarget.startsWith('zh') && translated === en ? zh : translated;
    }
    return normalizedTarget.startsWith('zh') ? zh : en;
  }
  const resolvedTitles = $derived<[string, string]>(
    titles ?? [
      transferText('common.sourceList', 'Source', '源列表'),
      transferText('common.targetList', 'Target', '目标列表'),
    ],
  );

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (targetKeys.length === 0 && defaultTargetKeys && defaultTargetKeys.length > 0) {
        targetKeys = [...defaultTargetKeys];
      }
    }
  });

  const rawSourceData = $derived(treeData ?? data ?? dataSource);
  const rawData = $derived(
    treeDataSimpleMode
      ? buildTreeFromSimpleMode(rawSourceData, treeDataSimpleMode)
      : rawSourceData,
  );

  interface NormalizedItem {
    raw: TreeTransferItem;
    key: string | number;
    id: string;
    label: string;
    disabled: boolean;
    children?: NormalizedItem[] | undefined;
  }

  function resolveRawKey(item: TreeTransferItem, fallbackIndex: string): string | number {
    return item.key ?? item.id ?? fallbackIndex;
  }

  function normalizeItems(items: TreeTransferItem[], prefix = 'node'): NormalizedItem[] {
    return items.map((item, idx) => {
      const key = resolveRawKey(item, `${prefix}-${idx}`);
      const id = String(key);
      const label = item.title ?? item.label ?? id;
      const children = item.children ? normalizeItems(item.children, id) : undefined;
      return {
        raw: item,
        key,
        id,
        label,
        disabled: Boolean(item.disabled),
        ...(children === undefined ? {} : { children }),
      };
    });
  }

  const normalizedTree = $derived(normalizeItems(rawData));

  const nodeLookup = $derived.by(() => {
    const map = new Map<string, NormalizedItem>();
    const walk = (items: NormalizedItem[]) => {
      for (const item of items) {
        map.set(item.id, item);
        if (item.children) walk(item.children);
      }
    };
    walk(normalizedTree);
    return map;
  });

  const targetKeyStringSet = $derived(new Set(targetKeys.map((k) => String(k))));

  // Convert to TreeNode for left tree, disabling items already transferred
  function toLeftTreeNode(item: NormalizedItem): TreeNode {
    const inTarget = targetKeyStringSet.has(item.id);
    const children = item.children?.map(toLeftTreeNode);
    const allChildrenDisabled = Boolean(children && children.length > 0 && children.every((c) => c.disabled));
    return {
      id: item.id,
      label: item.label,
      disabled: disabled || item.disabled || inTarget || (!checkStrictly && allChildrenDisabled),
      ...(children === undefined ? {} : { children }),
    };
  }

  const leftTreeNodes = $derived(normalizedTree.map(toLeftTreeNode));

  // Build pruned right tree for targetMode === 'tree'
  function toRightTreeNode(item: NormalizedItem): TreeNode | null {
    const children = item.children?.map(toRightTreeNode).filter((n): n is TreeNode => n !== null);
    const inTarget = targetKeyStringSet.has(item.id);
    if (!inTarget && (!children || children.length === 0)) return null;
    return {
      id: item.id,
      label: item.label,
      disabled: disabled || item.disabled || (!checkStrictly && !inTarget && Boolean(children && children.length > 0 && children.every((c) => c.disabled))),
      ...(children && children.length > 0 ? { children } : {}),
    };
  }

  const rightTreeNodes = $derived(
    normalizedTree.map(toRightTreeNode).filter((n): n is TreeNode => n !== null),
  );

  // Target items list for targetMode === 'list'
  const rightListItems = $derived.by(() => {
    const out: NormalizedItem[] = [];
    for (const k of targetKeys) {
      const found = nodeLookup.get(String(k));
      if (found) out.push(found);
    }
    return out;
  });

  let leftSearch = $state('');
  let rightSearch = $state('');
  let rightListScrollTop = $state(0);
  let leftPendingIds = $state<string[]>([]);
  const rightSelectedIds = new SvelteSet<string>();

  function matchesSearch(item: NormalizedItem, query: string): boolean {
    const trimmed = query.trim();
    if (!trimmed) return true;
    if (filterOption) return filterOption(trimmed, item.raw);
    const q = trimmed.toLowerCase();
    return item.label.toLowerCase().includes(q)
      || Boolean(item.raw.description && item.raw.description.toLowerCase().includes(q));
  }

  const leftFilterTreeNode = (node: TreeNode, query: string): boolean => {
    const item = node.id ? nodeLookup.get(node.id) : undefined;
    if (item) return matchesSearch(item, query);
    return (node.label ?? '').toLowerCase().includes(query.trim().toLowerCase());
  };

  const filteredRightListItems = $derived(
    rightListItems.filter((item) => matchesSearch(item, rightSearch)),
  );

  const shouldVirtualizeRightList = $derived(
    targetMode === 'list' &&
      virtual !== false &&
      (virtual === true
        ? filteredRightListItems.length > 0
        : filteredRightListItems.length >= virtualThreshold),
  );

  const rightListVirtWindow = $derived(
    shouldVirtualizeRightList
      ? computeVirtualRange({
          count: filteredRightListItems.length,
          defaultItemSize: itemHeight,
          viewportSize: viewportHeight,
          scrollOffset: rightListScrollTop,
          overscan: 6,
        })
      : null,
  );

  const renderedRightListItems = $derived(
    rightListVirtWindow
      ? filteredRightListItems.slice(rightListVirtWindow.startIndex, rightListVirtWindow.endIndex)
      : filteredRightListItems,
  );

  // Prune any stale selections when targetKeys or dataSource change
  $effect.pre(() => {
    const lookup = nodeLookup;
    const targetSet = targetKeyStringSet;
    const prevLeft = untrack(() => leftPendingIds);
    const nextLeft = prevLeft.filter((id) => {
      const node = lookup.get(id);
      return node && !node.disabled && !targetSet.has(id);
    });
    if (nextLeft.length !== prevLeft.length) {
      leftPendingIds = nextLeft;
    }
    for (const id of untrack(() => Array.from(rightSelectedIds))) {
      const node = lookup.get(id);
      if (!node || node.disabled || !targetSet.has(id)) {
        rightSelectedIds.delete(id);
      }
    }
  });

  const leftCheckedDisplayIds = $derived([
    ...new Set([...targetKeyStringSet, ...leftPendingIds]),
  ]);

  function collectTransferableIds(checkedIds: string[]): string[] {
    const eligibleSet = new Set<string>();
    for (const id of checkedIds) {
      if (targetKeyStringSet.has(id)) continue;
      const item = nodeLookup.get(id);
      if (item && !item.disabled) eligibleSet.add(id);
    }
    if (eligibleSet.size === 0) return [];
    if (checkStrictly) return Array.from(eligibleSet);
    return projectTreeCheckedStrategyKeys(Array.from(eligibleSet), normalizedTree, {
      strategy: checkedStrategy,
      getKey: (n) => n.id,
      getChildren: (n) => n.children,
      isDisabled: (n) => n.disabled || targetKeyStringSet.has(n.id),
    });
  }

  const effectiveLeftPendingIds = $derived(collectTransferableIds(leftPendingIds));

  function handleLeftTreeCheck(keys: string[]): void {
    if (disabled) return;
    leftPendingIds = keys.filter((id) => !targetKeyStringSet.has(id));
  }

  function handleRightTreeCheck(keys: string[]): void {
    if (disabled) return;
    rightSelectedIds.clear();
    for (const id of keys) {
      const item = nodeLookup.get(id);
      if (item && !item.disabled && targetKeyStringSet.has(id)) {
        rightSelectedIds.add(id);
      }
    }
  }

  function emitChange(
    next: (string | number)[],
    direction: 'left' | 'right',
    moveKeys: (string | number)[],
  ): void {
    onchange?.(next, direction, moveKeys);
    onChange?.(next, direction, moveKeys);
  }

  export function moveToRight(): void {
    if (disabled) return;
    const idsToMove = effectiveLeftPendingIds;
    if (idsToMove.length === 0) return;
    const moveKeys = idsToMove.map((id) => nodeLookup.get(id)?.key ?? id);
    const next = [...targetKeys, ...moveKeys];
    targetKeys = next;
    leftPendingIds = [];
    emitChange(next, 'right', moveKeys);
  }

  export function moveToLeft(): void {
    if (disabled) return;
    const idsToRemove = Array.from(rightSelectedIds).filter((id) => {
      const item = nodeLookup.get(id);
      return item && !item.disabled && targetKeyStringSet.has(id);
    });
    if (idsToRemove.length === 0) return;
    const removeSet = new Set(idsToRemove);
    const moveKeys = idsToRemove.map((id) => nodeLookup.get(id)?.key ?? id);
    const next = targetKeys.filter((k) => !removeSet.has(String(k)));
    targetKeys = next;
    rightSelectedIds.clear();
    emitChange(next, 'left', moveKeys);
  }

  function removeOneWayItem(item: NormalizedItem): void {
    if (disabled || item.disabled) return;
    const next = targetKeys.filter((k) => String(k) !== item.id);
    targetKeys = next;
    rightSelectedIds.delete(item.id);
    emitChange(next, 'left', [item.key]);
  }

  function toggleRightItem(item: NormalizedItem): void {
    if (disabled || item.disabled) return;
    if (rightSelectedIds.has(item.id)) rightSelectedIds.delete(item.id);
    else rightSelectedIds.add(item.id);
  }

  const selectableRightList = $derived(filteredRightListItems.filter((item) => !item.disabled));
  const allRightSelected = $derived(
    selectableRightList.length > 0 && selectableRightList.every((item) => rightSelectedIds.has(item.id)),
  );
  const someRightSelected = $derived(
    selectableRightList.some((item) => rightSelectedIds.has(item.id)) && !allRightSelected,
  );

  function toggleAllRightList(): void {
    if (disabled) return;
    if (allRightSelected) {
      for (const item of selectableRightList) rightSelectedIds.delete(item.id);
    } else {
      for (const item of selectableRightList) rightSelectedIds.add(item.id);
    }
  }

  const leftSearchPlaceholder = $derived(
    Array.isArray(searchPlaceholder)
      ? searchPlaceholder[0]
      : (searchPlaceholder ?? transferText('common.search', 'Search…', '搜索…')),
  );
  const rightSearchPlaceholder = $derived(
    Array.isArray(searchPlaceholder)
      ? searchPlaceholder[1]
      : (searchPlaceholder ?? transferText('common.search', 'Search…', '搜索…')),
  );
  const resolvedEmptyText = $derived(emptyText ?? componentText(i18n, activeLocale, 'common.noData', config.localeMessages));
  const rightCheckedCount = $derived(rightSelectedIds.size);
  const deletePrefix = $derived(componentText(i18n, activeLocale, 'common.delete', config.localeMessages));
  const searchPrefix = $derived(
    transferText('common.search', 'Search', '搜索')
      .replace(/[.…]+$/, '')
      .trim(),
  );
  const selectPrefix = $derived(transferText('common.select', 'Select', '选择'));
  const selectAllPrefix = $derived(transferText('common.selectAll', 'Select all', '全选'));
  const moveRightLabel = $derived(transferText('treeTransfer.moveRight', 'Move selected to target', '移至目标列表'));
  const moveLeftLabel = $derived(transferText('treeTransfer.moveLeft', 'Move selected to source', '移回源列表'));
</script>

<div
  class={cn('svadmin-tree-transfer flex items-stretch gap-3', disabled && 'text-[var(--svadmin-text-4)]', className)}
  data-slot="tree-transfer"
  data-svadmin-component="TreeTransfer"
  data-disabled={disabled ? 'true' : undefined}
  role="group"
  aria-label={`${resolvedTitles[0]} / ${resolvedTitles[1]}`}
>
  <!-- Left Tree Pane -->
  <div class="svadmin-tree-transfer__panel flex min-w-0 flex-1 flex-col rounded-[2px] border border-border bg-card">
    <div class="flex items-center justify-between border-b border-border bg-muted/30 px-3 py-2 text-xs font-medium text-foreground">
      <span>{resolvedTitles[0]}</span>
      <span class="text-muted-foreground tabular-nums">
        {effectiveLeftPendingIds.length > 0
          ? (activeLocale.trim().toLowerCase().startsWith('zh') ? `已选 ${effectiveLeftPendingIds.length} 项` : `${effectiveLeftPendingIds.length} selected`)
          : ''}
      </span>
    </div>
    {#if showSearch}
      <div class="border-b border-border px-2.5 py-2">
        <Input
          type="search"
          size="small"
          {disabled}
          bind:value={leftSearch}
          placeholder={leftSearchPlaceholder}
          aria-label={`${searchPrefix} ${resolvedTitles[0]}`}
        >
          {#snippet prefix()}
            <Search class="size-3.5 text-muted-foreground" aria-hidden="true" />
          {/snippet}
        </Input>
      </div>
    {/if}
    <div class="min-h-48 max-h-72 flex-1 overflow-y-auto p-1.5" data-transfer-pane="left">
      <Tree
        nodes={leftTreeNodes}
        checkable
        selectable={false}
        {checkStrictly}
        defaultExpandAll
        {disabled}
        {virtual}
        virtualized={virtual !== false}
        {virtualThreshold}
        {itemHeight}
        {viewportHeight}
        checkedKeys={leftCheckedDisplayIds}
        searchValue={leftSearch}
        filterTreeNode={leftFilterTreeNode}
        emptyText={resolvedEmptyText}
        oncheck={handleLeftTreeCheck}
      />
    </div>
  </div>

  <!-- Transfer Action Buttons -->
  <div class="flex flex-col items-center justify-center gap-2 shrink-0">
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      disabled={disabled || effectiveLeftPendingIds.length === 0}
      aria-label={moveRightLabel}
      data-transfer-move="right"
      onclick={moveToRight}
    >
      <ChevronRight class="size-4 rtl:rotate-180" aria-hidden="true" />
    </Button>
    {#if !oneWay}
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        disabled={disabled || rightCheckedCount === 0}
        aria-label={moveLeftLabel}
        data-transfer-move="left"
        onclick={moveToLeft}
      >
        <ChevronLeft class="size-4 rtl:rotate-180" aria-hidden="true" />
      </Button>
    {/if}
  </div>

  <!-- Right Target Pane -->
  <div class="svadmin-tree-transfer__panel flex min-w-0 flex-1 flex-col rounded-[2px] border border-border bg-card">
    <div class="flex items-center justify-between gap-2 border-b border-border bg-muted/30 px-3 py-2 text-xs font-medium text-foreground">
      <div class="flex items-center gap-2">
        {#if !oneWay && targetMode === 'list'}
          <Checkbox
            aria-label={`${selectAllPrefix} ${resolvedTitles[1]}`}
            checked={allRightSelected}
            indeterminate={someRightSelected}
            disabled={disabled || selectableRightList.length === 0}
            onCheckedChange={toggleAllRightList}
          />
        {/if}
        <span>{resolvedTitles[1]}</span>
      </div>
      <span class="text-muted-foreground tabular-nums">
        {rightCheckedCount > 0 ? `${rightCheckedCount}/${rightListItems.length}` : `${rightListItems.length}`}
      </span>
    </div>
    {#if showSearch}
      <div class="border-b border-border px-2.5 py-2">
        <Input
          type="search"
          size="small"
          {disabled}
          bind:value={rightSearch}
          oninput={() => { rightListScrollTop = 0; }}
          placeholder={rightSearchPlaceholder}
          aria-label={`${searchPrefix} ${resolvedTitles[1]}`}
        >
          {#snippet prefix()}
            <Search class="size-3.5 text-muted-foreground" aria-hidden="true" />
          {/snippet}
        </Input>
      </div>
    {/if}
    <div
      class="min-h-48 max-h-72 flex-1 overflow-y-auto p-1.5"
      style={shouldVirtualizeRightList ? `max-height:${viewportHeight}px;` : undefined}
      data-transfer-pane="right"
      data-transfer-virtual={shouldVirtualizeRightList ? 'true' : undefined}
      onscroll={(event) => {
        if (shouldVirtualizeRightList) {
          rightListScrollTop = event.currentTarget.scrollTop;
        }
      }}
    >
      {#if targetMode === 'tree'}
        <Tree
          nodes={rightTreeNodes}
          checkable={!oneWay}
          selectable={false}
          {checkStrictly}
          defaultExpandAll
          {disabled}
          {virtual}
          virtualized={virtual !== false}
          {virtualThreshold}
          {itemHeight}
          {viewportHeight}
          checkedKeys={Array.from(rightSelectedIds)}
          searchValue={rightSearch}
          filterTreeNode={leftFilterTreeNode}
          emptyText={resolvedEmptyText}
          oncheck={handleRightTreeCheck}
        />
      {:else if filteredRightListItems.length === 0}
        <p class="py-8 text-center text-xs text-muted-foreground">{resolvedEmptyText}</p>
      {:else}
        <ul
          class="space-y-0.5"
          role="listbox"
          aria-label={resolvedTitles[1]}
          style={rightListVirtWindow ? `height:${rightListVirtWindow.totalSize}px;padding-top:${rightListVirtWindow.beforeSpacer}px;box-sizing:border-box;` : undefined}
        >
          {#each renderedRightListItems as item (item.id)}
            {@const checked = rightSelectedIds.has(item.id)}
            {@const itemDisabled = disabled || item.disabled}
            <li
              class={cn(
                'flex items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-xs transition-colors',
                !itemDisabled && 'hover:bg-muted/60 cursor-pointer',
                itemDisabled && 'text-[var(--svadmin-text-4)] cursor-not-allowed',
              )}
              style={rightListVirtWindow ? `height:${itemHeight}px;box-sizing:border-box;` : undefined}
              data-transfer-target-item={item.id}
            >
              {#if oneWay}
                <span class="min-w-0 flex-1 truncate text-foreground">{item.label}</span>
                <button
                  type="button"
                  class="inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
                  aria-label={`${deletePrefix} ${item.label}`}
                  disabled={itemDisabled}
                  onclick={() => removeOneWayItem(item)}
                >
                  <Trash2 class="size-3.5" aria-hidden="true" />
                </button>
              {:else}
                <label class="flex min-w-0 flex-1 items-center gap-2 cursor-pointer">
                  <Checkbox
                    {checked}
                    disabled={itemDisabled}
                    aria-label={`${selectPrefix} ${item.label}`}
                    onCheckedChange={() => toggleRightItem(item)}
                  />
                  <span class="min-w-0 flex-1 truncate text-foreground">{item.label}</span>
                </label>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </div>
</div>
