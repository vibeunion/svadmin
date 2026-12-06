<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';
  import { ChevronRight, ChevronLeft, ChevronsRight, ChevronsLeft, Search, Trash2 } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import { Button } from './ui/button/index.js';
  import { Input } from './ui/input/index.js';
  import { useTranslation } from '@svadmin/core/i18n';

  export interface TransferItem {
    key?: string | number;
    value?: string | number;
    title?: string;
    label?: string;
    description?: string;
    disabled?: boolean;
    [key: string]: unknown;
  }

  const i18n = useTranslation();

  interface Props {
    id?: string | undefined;
    labelledby?: string | undefined;
    describedby?: string | undefined;
    invalid?: boolean | undefined;
    dataSource?: TransferItem[] | undefined;
    data?: TransferItem[] | undefined;
    targetKeys?: (string | number)[] | undefined;
    defaultTargetKeys?: (string | number)[] | undefined;
    titles?: [string, string] | undefined;
    titleText?: [string, string] | undefined;
    searchable?: boolean | undefined;
    showSearch?: boolean | undefined;
    oneWay?: boolean | undefined;
    disabled?: boolean | undefined;
    pagination?: boolean | { pageSize?: number } | undefined;
    filterOption?: ((query: string, item: TransferItem) => boolean) | undefined;
    class?: string | undefined;
    footer?: Snippet<[{ direction: 'left' | 'right' }]> | undefined;
    onChange?: (
      nextTargetKeys: (string | number)[],
      direction: 'left' | 'right',
      moveKeys: (string | number)[]
    ) => void;
    onchange?: (
      nextTargetKeys: (string | number)[],
      direction: 'left' | 'right',
      moveKeys: (string | number)[]
    ) => void;
    renderItem?: Snippet<[{ item: TransferItem; direction: 'left' | 'right' }]> | undefined;
  }

  let {
    id,
    labelledby,
    describedby,
    invalid = false,
    dataSource = [],
    data,
    targetKeys = $bindable([]),
    defaultTargetKeys,
    titles = ['源列表', '目标列表'],
    titleText,
    searchable = true,
    showSearch,
    oneWay = false,
    disabled = false,
    pagination = false,
    filterOption,
    class: className,
    footer,
    onChange,
    onchange,
    renderItem,
  }: Props = $props();

  const emitChange = (
    next: (string | number)[],
    direction: 'left' | 'right',
    moveKeys: (string | number)[]
  ): void => {
    onchange?.(next, direction, moveKeys);
    onChange?.(next, direction, moveKeys);
  };

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (targetKeys.length === 0 && defaultTargetKeys && defaultTargetKeys.length > 0) {
        targetKeys = [...defaultTargetKeys];
      }
    }
  });

  const effectiveTitles = $derived<[string, string]>(titleText ?? titles);
  const effectiveSearchable = $derived(showSearch ?? searchable);
  const rawDataSource = $derived(data ?? dataSource);
  const normalizedDataSource = $derived(
    rawDataSource.map((item) => {
      const key = item.key ?? item.value ?? '';
      const title = item.title ?? item.label ?? String(key);
      return {
        ...item,
        key,
        title,
      };
    })
  );

  let leftSearch = $state('');
  let rightSearch = $state('');
  let leftPage = $state(1);
  let rightPage = $state(1);
  let observedSearchable = $state(untrack(() => effectiveSearchable));

  const leftSelected = new SvelteSet<string | number>();
  const rightSelected = new SvelteSet<string | number>();

  const targetKeySet = $derived(new Set(targetKeys));

  const leftDataSource = $derived(
    normalizedDataSource.filter((item) => !targetKeySet.has(item.key))
  );

  const rightDataSource = $derived(
    normalizedDataSource.filter((item) => targetKeySet.has(item.key))
  );

  $effect.pre(() => {
    const leftKeys = new Set(
      leftDataSource.filter((item) => !item.disabled).map((item) => item.key)
    );
    const rightKeys = new Set(
      rightDataSource.filter((item) => !item.disabled).map((item) => item.key)
    );
    for (const key of leftSelected) {
      if (!leftKeys.has(key)) leftSelected.delete(key);
    }
    for (const key of rightSelected) {
      if (!rightKeys.has(key)) rightSelected.delete(key);
    }
  });

  $effect.pre(() => {
    if (observedSearchable === effectiveSearchable) return;
    observedSearchable = effectiveSearchable;
    leftSearch = '';
    rightSearch = '';
  });

  const pageSize = $derived(typeof pagination === 'object' ? Math.max(1, pagination.pageSize ?? 10) : pagination ? 10 : Number.MAX_SAFE_INTEGER);

  const matchesSearch = (item: TransferItem & { key: string | number; title: string }, query: string): boolean => {
    const trimmed = query.trim();
    if (!trimmed) return true;
    if (filterOption) return filterOption(trimmed, item);
    const q = trimmed.toLowerCase();
    return item.title.toLowerCase().includes(q) || Boolean(item.description && item.description.toLowerCase().includes(q));
  };

  const filteredLeft = $derived(leftDataSource.filter((item) => matchesSearch(item, leftSearch)));

  const filteredRight = $derived(rightDataSource.filter((item) => matchesSearch(item, rightSearch)));

  const leftTotalPages = $derived(Math.max(1, Math.ceil(filteredLeft.length / pageSize)));
  const rightTotalPages = $derived(Math.max(1, Math.ceil(filteredRight.length / pageSize)));

  $effect.pre(() => {
    if (leftPage > leftTotalPages) leftPage = leftTotalPages;
    if (rightPage > rightTotalPages) rightPage = rightTotalPages;
  });

  const pagedLeft = $derived(pagination ? filteredLeft.slice((leftPage - 1) * pageSize, leftPage * pageSize) : filteredLeft);
  const pagedRight = $derived(pagination ? filteredRight.slice((rightPage - 1) * pageSize, rightPage * pageSize) : filteredRight);

  function toggleLeftSelect(key: string | number) {
    if (disabled || !leftDataSource.some(item => item.key === key && !item.disabled)) return;
    if (leftSelected.has(key)) leftSelected.delete(key);
    else leftSelected.add(key);
  }

  function toggleRightSelect(key: string | number) {
    if (disabled || !rightDataSource.some(item => item.key === key && !item.disabled)) return;
    if (rightSelected.has(key)) rightSelected.delete(key);
    else rightSelected.add(key);
  }

  function toggleAllLeft() {
    if (disabled) return;
    const selectable = filteredLeft.filter((i) => !i.disabled);
    const allSelected = selectable.length > 0 && selectable.every((i) => leftSelected.has(i.key));
    if (allSelected) {
      for (const item of selectable) leftSelected.delete(item.key);
    } else {
      for (const item of selectable) leftSelected.add(item.key);
    }
  }

  function toggleAllRight() {
    if (disabled) return;
    const selectable = filteredRight.filter((i) => !i.disabled);
    const allSelected = selectable.length > 0 && selectable.every((i) => rightSelected.has(i.key));
    if (allSelected) {
      for (const item of selectable) rightSelected.delete(item.key);
    } else {
      for (const item of selectable) rightSelected.add(item.key);
    }
  }

  export function moveToRight() {
    if (disabled) return;
    const moveKeys = Array.from(leftSelected).filter((key) =>
      leftDataSource.some((item) => item.key === key && !item.disabled)
    );
    if (moveKeys.length === 0) return;

    const next = [...targetKeys, ...moveKeys];
    targetKeys = next;
    leftSelected.clear();
    emitChange(next, 'right', moveKeys);
  }

  export function moveToLeft() {
    if (disabled) return;
    const moveKeys = Array.from(rightSelected).filter((key) =>
      rightDataSource.some((item) => item.key === key && !item.disabled)
    );
    if (moveKeys.length === 0) return;

    const moveKeySet = new Set(moveKeys);
    const next = targetKeys.filter((k) => !moveKeySet.has(k));
    targetKeys = next;
    rightSelected.clear();
    emitChange(next, 'left', moveKeys);
  }

  export function moveAllToRight() {
    if (disabled) return;
    const moveKeys = leftDataSource.filter((i) => !i.disabled).map((i) => i.key);
    if (moveKeys.length === 0) return;
    const next = [...targetKeys, ...moveKeys];
    targetKeys = next;
    leftSelected.clear();
    emitChange(next, 'right', moveKeys);
  }

  export function moveAllToLeft() {
    if (disabled) return;
    const moveKeys = rightDataSource.filter((i) => !i.disabled).map((i) => i.key);
    if (moveKeys.length === 0) return;
    const moveKeySet = new Set(moveKeys);
    const next = targetKeys.filter((k) => !moveKeySet.has(k));
    targetKeys = next;
    rightSelected.clear();
    emitChange(next, 'left', moveKeys);
  }

  function removeSingleFromRight(key: string | number) {
    if (disabled) return;
    const item = rightDataSource.find((entry) => entry.key === key);
    if (!item || item.disabled) return;
    const next = targetKeys.filter((k) => k !== key);
    targetKeys = next;
    rightSelected.delete(key);
    emitChange(next, 'left', [key]);
  }
</script>

<div
  id={id}
  role="group"
  aria-labelledby={labelledby}
  aria-label={labelledby ? undefined : effectiveTitles.join(' / ')}
  aria-describedby={describedby}
  aria-disabled={disabled || undefined}
  data-invalid={invalid || undefined}
  class={cn('flex flex-col sm:flex-row items-center gap-3 w-full', className)}
  data-testid="transfer"
>
  <!-- Left Panel -->
  <div class="flex-1 w-full rounded-lg border border-border bg-card shadow-xs flex flex-col h-72">
    <div class="flex items-center justify-between border-b border-border/80 px-3 py-2 bg-muted/30">
      <div class="flex items-center gap-2">
        <Checkbox
          aria-label={effectiveTitles[0]}
          checked={filteredLeft.some((i) => !i.disabled) && filteredLeft.filter((i) => !i.disabled).every((i) => leftSelected.has(i.key))}
          disabled={disabled || filteredLeft.filter((i) => !i.disabled).length === 0}
          onCheckedChange={toggleAllLeft}
        />
        <span class="text-xs font-medium text-foreground">{effectiveTitles[0]}</span>
      </div>
      <span class="text-[11px] text-muted-foreground tabular-nums">
        {leftSelected.size} / {leftDataSource.length}
      </span>
    </div>

    {#if effectiveSearchable}
      <div class="p-2 border-b border-border/40">
        <div class="relative">
          <Search class="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="text"
            aria-label={effectiveTitles[0]}
            bind:value={leftSearch}
            placeholder={i18n.t('common.search', undefined) ?? '搜索…'}
            class="h-8 pl-8 pr-2 text-xs"
            {disabled}
          />
        </div>
      </div>
    {/if}

    <div class="flex-1 overflow-y-auto p-1 space-y-0.5">
      {#each pagedLeft as item (item.key)}
        {@const selected = leftSelected.has(item.key)}
        <div
          role="button"
          tabindex={disabled || item.disabled ? -1 : 0}
          aria-disabled={disabled || item.disabled || undefined}
          class={cn(
            'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors cursor-pointer select-none',
            selected ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted/50 text-foreground',
            item.disabled && 'opacity-50 cursor-not-allowed pointer-events-none'
          )}
          onclick={() => toggleLeftSelect(item.key)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleLeftSelect(item.key);
            }
          }}
        >
          <Checkbox
            aria-label={item.title}
            checked={selected}
            disabled={disabled || item.disabled}
            onclick={(event) => event.stopPropagation()}
            onkeydown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
            }}
            onCheckedChange={() => toggleLeftSelect(item.key)}
          />
          <div class="min-w-0 flex-1">
            {#if renderItem}
              {@render renderItem({ item, direction: 'left' })}
            {:else}
              <div class="truncate">{item.title}</div>
              {#if item.description}
                <div class="truncate text-[10px] text-muted-foreground">{item.description}</div>
              {/if}
            {/if}
          </div>
        </div>
      {:else}
        <div class="py-10 text-center text-xs text-muted-foreground">
          {i18n.t('common.noData', undefined) ?? '无项目'}
        </div>
      {/each}
    </div>
    {#if pagination && filteredLeft.length > pageSize}
      <div class="flex items-center justify-between border-t border-border/60 px-2.5 py-1.5 text-[11px] text-muted-foreground" data-transfer-pagination="left">
        <button type="button" class="px-1.5 py-0.5 rounded hover:bg-muted disabled:opacity-40" disabled={leftPage <= 1} onclick={() => { leftPage = Math.max(1, leftPage - 1); }}>‹</button>
        <span class="tabular-nums">{leftPage} / {leftTotalPages}</span>
        <button type="button" class="px-1.5 py-0.5 rounded hover:bg-muted disabled:opacity-40" disabled={leftPage >= leftTotalPages} onclick={() => { leftPage = Math.min(leftTotalPages, leftPage + 1); }}>›</button>
      </div>
    {/if}
    {#if footer}
      <div class="border-t border-border/60 px-2.5 py-1.5">{@render footer({ direction: 'left' })}</div>
    {/if}
  </div>

  <!-- Middle Action Buttons -->
  <div class="flex sm:flex-col gap-1.5 shrink-0 justify-center">
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      disabled={disabled || leftSelected.size === 0}
      onclick={moveToRight}
      title="转移所选项"
    >
      <ChevronRight class="h-4 w-4" />
    </Button>

    {#if !oneWay}
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      disabled={disabled || rightSelected.size === 0}
      onclick={moveToLeft}
      title="移除所选项"
    >
      <ChevronLeft class="h-4 w-4" />
    </Button>
    {/if}

    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      disabled={disabled || leftDataSource.length === 0}
      onclick={moveAllToRight}
      title="全部转移"
    >
      <ChevronsRight class="h-4 w-4" />
    </Button>

    {#if !oneWay}
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      disabled={disabled || rightDataSource.length === 0}
      onclick={moveAllToLeft}
      title="全部移除"
    >
      <ChevronsLeft class="h-4 w-4" />
    </Button>
    {/if}
  </div>

  <!-- Right Panel -->
  <div class="flex-1 w-full rounded-lg border border-border bg-card shadow-xs flex flex-col h-72">
    <div class="flex items-center justify-between border-b border-border/80 px-3 py-2 bg-muted/30">
      <div class="flex items-center gap-2">
        {#if !oneWay}
          <Checkbox
            aria-label={effectiveTitles[1]}
            checked={filteredRight.some((i) => !i.disabled) && filteredRight.filter((i) => !i.disabled).every((i) => rightSelected.has(i.key))}
            disabled={disabled || filteredRight.filter((i) => !i.disabled).length === 0}
            onCheckedChange={toggleAllRight}
          />
        {/if}
        <span class="text-xs font-medium text-foreground">{effectiveTitles[1]}</span>
      </div>
      <span class="text-[11px] text-muted-foreground tabular-nums">
        {rightSelected.size} / {rightDataSource.length}
      </span>
    </div>

    {#if effectiveSearchable}
      <div class="p-2 border-b border-border/40">
        <div class="relative">
          <Search class="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="text"
            aria-label={effectiveTitles[1]}
            bind:value={rightSearch}
            placeholder={i18n.t('common.search', undefined) ?? '搜索…'}
            class="h-8 pl-8 pr-2 text-xs"
            {disabled}
          />
        </div>
      </div>
    {/if}

    <div class="flex-1 overflow-y-auto p-1 space-y-0.5">
      {#each pagedRight as item (item.key)}
        {@const selected = rightSelected.has(item.key)}
        <div
          role="button"
          tabindex={disabled || item.disabled ? -1 : 0}
          aria-disabled={disabled || item.disabled || undefined}
          class={cn(
            'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors cursor-pointer select-none',
            selected ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted/50 text-foreground',
            item.disabled && 'opacity-50 cursor-not-allowed pointer-events-none'
          )}
          onclick={() => { if (!oneWay) toggleRightSelect(item.key); }}
          onkeydown={(e) => {
            if (!oneWay && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              toggleRightSelect(item.key);
            }
          }}
        >
          {#if !oneWay}
            <Checkbox
              aria-label={item.title}
              checked={selected}
              disabled={disabled || item.disabled}
              onclick={(event) => event.stopPropagation()}
              onkeydown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
              }}
              onCheckedChange={() => toggleRightSelect(item.key)}
            />
          {/if}
          <div class="min-w-0 flex-1">
            {#if renderItem}
              {@render renderItem({ item, direction: 'right' })}
            {:else}
              <div class="truncate">{item.title}</div>
              {#if item.description}
                <div class="truncate text-[10px] text-muted-foreground">{item.description}</div>
              {/if}
            {/if}
          </div>
          {#if oneWay && !disabled && !item.disabled}
            <button
              type="button"
              data-transfer-oneway-remove={item.key}
              aria-label={`${i18n.t('common.delete')} ${item.title}`}
              class="ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              onclick={(event) => {
                event.stopPropagation();
                removeSingleFromRight(item.key);
              }}
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          {/if}
        </div>
      {:else}
        <div class="py-10 text-center text-xs text-muted-foreground">
          {i18n.t('common.noData', undefined) ?? '无项目'}
        </div>
      {/each}
    </div>
    {#if pagination && filteredRight.length > pageSize}
      <div class="flex items-center justify-between border-t border-border/60 px-2.5 py-1.5 text-[11px] text-muted-foreground" data-transfer-pagination="right">
        <button type="button" class="px-1.5 py-0.5 rounded hover:bg-muted disabled:opacity-40" disabled={rightPage <= 1} onclick={() => { rightPage = Math.max(1, rightPage - 1); }}>‹</button>
        <span class="tabular-nums">{rightPage} / {rightTotalPages}</span>
        <button type="button" class="px-1.5 py-0.5 rounded hover:bg-muted disabled:opacity-40" disabled={rightPage >= rightTotalPages} onclick={() => { rightPage = Math.min(rightTotalPages, rightPage + 1); }}>›</button>
      </div>
    {/if}
    {#if footer}
      <div class="border-t border-border/60 px-2.5 py-1.5">{@render footer({ direction: 'right' })}</div>
    {/if}
  </div>
</div>
