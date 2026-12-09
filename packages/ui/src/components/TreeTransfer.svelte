<script module lang="ts">
  export interface TreeTransferItem {
    key?: string | number | undefined;
    id?: string | undefined;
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
    targetKeys?: (string | number)[] | undefined;
    defaultTargetKeys?: (string | number)[] | undefined;
    titles?: [string, string] | undefined;
    showSearch?: boolean | undefined;
    searchPlaceholder?: [string, string] | string | undefined;
    disabled?: boolean | undefined;
    oneWay?: boolean | undefined;
    checkStrictly?: boolean | undefined;
    targetMode?: 'list' | 'tree' | undefined;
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
  import Tree, { type TreeNode } from './Tree.svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import { Button } from './ui/button/index.js';
  import { Input } from './ui/input/index.js';
  import { useTranslation } from '@svadmin/core/i18n';

  let {
    dataSource = [],
    data,
    treeData,
    targetKeys = $bindable<(string | number)[]>([]),
    defaultTargetKeys,
    titles = ['源列表', '目标列表'],
    showSearch = false,
    searchPlaceholder,
    disabled = false,
    oneWay = false,
    checkStrictly = false,
    targetMode = 'list',
    emptyText,
    filterOption,
    class: className = '',
    onChange,
    onchange,
  }: TreeTransferProps = $props();

  const i18n = useTranslation();

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (targetKeys.length === 0 && defaultTargetKeys && defaultTargetKeys.length > 0) {
        targetKeys = [...defaultTargetKeys];
      }
    }
  });

  const rawData = $derived(treeData ?? data ?? dataSource);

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
    const out: string[] = [];
    const seen = new Set<string>();
    const addIfEligible = (id: string) => {
      if (seen.has(id) || targetKeyStringSet.has(id)) return;
      const item = nodeLookup.get(id);
      if (!item || item.disabled) return;
      seen.add(id);
      out.push(id);
    };
    for (const id of checkedIds) {
      const item = nodeLookup.get(id);
      if (!item) continue;
      if (checkStrictly || !item.children?.length) {
        addIfEligible(id);
      }
    }
    return out;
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
      : (searchPlaceholder ?? (i18n.t('common.search', undefined) ?? 'Search…')),
  );
  const rightSearchPlaceholder = $derived(
    Array.isArray(searchPlaceholder)
      ? searchPlaceholder[1]
      : (searchPlaceholder ?? (i18n.t('common.search', undefined) ?? 'Search…')),
  );
  const resolvedEmptyText = $derived(emptyText ?? (i18n.t('common.noData', undefined) ?? 'No data'));
  const rightCheckedCount = $derived(rightSelectedIds.size);
  const unusedInitial = untrack(() => titles);
  void unusedInitial;
</script>

<div
  class={cn('svadmin-tree-transfer flex items-stretch gap-3', disabled && 'opacity-60', className)}
  data-slot="tree-transfer"
  data-svadmin-component="TreeTransfer"
  data-disabled={disabled ? 'true' : undefined}
  role="group"
  aria-label={`${titles[0]} / ${titles[1]}`}
>
  <!-- Left Tree Pane -->
  <div class="svadmin-tree-transfer__panel flex min-w-0 flex-1 flex-col rounded-md border border-border bg-card">
    <div class="flex items-center justify-between border-b border-border bg-muted/30 px-3 py-2 text-xs font-medium text-foreground">
      <span>{titles[0]}</span>
      <span class="text-muted-foreground tabular-nums">
        {effectiveLeftPendingIds.length > 0 ? `${effectiveLeftPendingIds.length} selected` : ''}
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
          aria-label={`Search ${titles[0]}`}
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
      aria-label="Move selected to target"
      data-transfer-move="right"
      onclick={moveToRight}
    >
      <ChevronRight class="size-4" aria-hidden="true" />
    </Button>
    {#if !oneWay}
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        disabled={disabled || rightCheckedCount === 0}
        aria-label="Move selected to source"
        data-transfer-move="left"
        onclick={moveToLeft}
      >
        <ChevronLeft class="size-4" aria-hidden="true" />
      </Button>
    {/if}
  </div>

  <!-- Right Target Pane -->
  <div class="svadmin-tree-transfer__panel flex min-w-0 flex-1 flex-col rounded-md border border-border bg-card">
    <div class="flex items-center justify-between gap-2 border-b border-border bg-muted/30 px-3 py-2 text-xs font-medium text-foreground">
      <div class="flex items-center gap-2">
        {#if !oneWay && targetMode === 'list'}
          <Checkbox
            aria-label={`Select all ${titles[1]}`}
            checked={allRightSelected}
            indeterminate={someRightSelected}
            disabled={disabled || selectableRightList.length === 0}
            onCheckedChange={toggleAllRightList}
          />
        {/if}
        <span>{titles[1]}</span>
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
          placeholder={rightSearchPlaceholder}
          aria-label={`Search ${titles[1]}`}
        >
          {#snippet prefix()}
            <Search class="size-3.5 text-muted-foreground" aria-hidden="true" />
          {/snippet}
        </Input>
      </div>
    {/if}
    <div class="min-h-48 max-h-72 flex-1 overflow-y-auto p-1.5" data-transfer-pane="right">
      {#if targetMode === 'tree'}
        <Tree
          nodes={rightTreeNodes}
          checkable={!oneWay}
          selectable={false}
          {checkStrictly}
          defaultExpandAll
          {disabled}
          checkedKeys={Array.from(rightSelectedIds)}
          searchValue={rightSearch}
          filterTreeNode={leftFilterTreeNode}
          emptyText={resolvedEmptyText}
          oncheck={handleRightTreeCheck}
        />
      {:else if filteredRightListItems.length === 0}
        <p class="py-8 text-center text-xs text-muted-foreground">{resolvedEmptyText}</p>
      {:else}
        <ul class="space-y-0.5" role="listbox" aria-label={titles[1]}>
          {#each filteredRightListItems as item (item.id)}
            {@const checked = rightSelectedIds.has(item.id)}
            {@const itemDisabled = disabled || item.disabled}
            <li
              class={cn(
                'flex items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-xs transition-colors',
                !itemDisabled && 'hover:bg-muted/60 cursor-pointer',
                itemDisabled && 'opacity-50 cursor-not-allowed',
              )}
              data-transfer-target-item={item.id}
            >
              {#if oneWay}
                <span class="min-w-0 flex-1 truncate text-foreground">{item.label}</span>
                <button
                  type="button"
                  class="inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
                  aria-label={`Remove ${item.label}`}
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
                    aria-label={`Select ${item.label}`}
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
