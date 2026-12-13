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
  import { hasComponentConfig, resolveSizeToken, useComponentConfig, useRenderEmpty } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';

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
  const config = useComponentConfig();
  const renderEmpty = useRenderEmpty();
  const formCtx = useOptionalDeclarativeFormContext();
  const configActive = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: configActive ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));

  function transferText(key: string, enFallback: string, zhFallback: string): string {
    const overridden = config.localeMessages?.[key];
    if (overridden !== undefined) return overridden;
    const translated = i18n.t(key);
    if (translated !== key) return translated;
    return activeLocale.toLowerCase().startsWith('zh') ? zhFallback : enFallback;
  }

  export interface TransferBodyContext {
    direction: 'left' | 'right';
    filteredItems: TransferItem[];
    pagedItems: TransferItem[];
    selectedKeys: (string | number)[];
    disabled: boolean;
    onItemSelect: (key: string | number, selected: boolean) => void;
    onItemSelectAll: (keys: (string | number)[], selected: boolean) => void;
  }

  interface Props {
    id?: string | undefined;
    labelledby?: string | undefined;
    describedby?: string | undefined;
    invalid?: boolean | undefined;
    status?: 'normal' | 'error' | 'warning' | undefined;
    selectAllLabels?: [string, string] | undefined;
    dataSource?: TransferItem[] | undefined;
    data?: TransferItem[] | undefined;
    targetKeys?: (string | number)[] | undefined;
    defaultTargetKeys?: (string | number)[] | undefined;
    selectedKeys?: (string | number)[] | undefined;
    titles?: [string, string] | undefined;
    titleText?: [string, string] | undefined;
    operations?: [string, string] | undefined;
    showSelectAll?: boolean | undefined;
    searchable?: boolean | undefined;
    showSearch?: boolean | undefined;
    oneWay?: boolean | undefined;
    simple?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    pagination?: boolean | { pageSize?: number } | undefined;
    filterOption?: ((query: string, item: TransferItem) => boolean) | undefined;
    class?: string | undefined;
    footer?: Snippet<[{ direction: 'left' | 'right' }]> | undefined;
    children?: Snippet<[TransferBodyContext]> | undefined;
    listBody?: Snippet<[TransferBodyContext]> | undefined;
    onSelectChange?: ((
      sourceSelectedKeys: (string | number)[],
      targetSelectedKeys: (string | number)[]
    ) => void) | undefined;
    onSearch?: ((direction: 'left' | 'right', value: string) => void) | undefined;
    onChange?: ((
      nextTargetKeys: (string | number)[],
      direction: 'left' | 'right',
      moveKeys: (string | number)[]
    ) => void) | undefined;
    onchange?: ((
      nextTargetKeys: (string | number)[],
      direction: 'left' | 'right',
      moveKeys: (string | number)[]
    ) => void) | undefined;
    renderItem?: Snippet<[{ item: TransferItem; direction: 'left' | 'right' }]> | undefined;
  }

  let {
    id,
    labelledby,
    describedby,
    invalid = false,
    status = 'normal',
    selectAllLabels,
    dataSource = [],
    data,
    targetKeys = $bindable([]),
    defaultTargetKeys,
    selectedKeys = $bindable(),
    titles,
    titleText,
    operations,
    showSelectAll = true,
    searchable = true,
    showSearch,
    oneWay = false,
    simple = false,
    disabled: disabledProp,
    size: sizeProp,
    pagination = false,
    filterOption,
    class: className,
    footer,
    children,
    listBody,
    onSelectChange,
    onSearch,
    onChange,
    onchange,
    renderItem,
  }: Props = $props();

  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const resolvedSize = $derived(resolveSizeToken(sizeProp, config, formCtx?.size()));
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

  const effectiveTitles = $derived<[string, string]>(
    titleText ?? titles ?? [
      transferText('transfer.source', 'Source', '源列表'),
      transferText('transfer.target', 'Target', '目标列表'),
    ]
  );
  const searchPlaceholder = $derived(transferText('common.search', 'Search…', '搜索…'));
  const emptyLabel = $derived(componentText(i18n, activeLocale, 'common.noData', config.localeMessages));
  const previousPageLabel = $derived(componentText(i18n, activeLocale, 'pagination.previous', config.localeMessages));
  const nextPageLabel = $derived(componentText(i18n, activeLocale, 'pagination.next', config.localeMessages));
  const moveRightLabel = $derived(operations?.[0] ?? transferText('transfer.moveRight', 'Move selected to target', '转移所选项'));
  const moveLeftLabel = $derived(operations?.[1] ?? transferText('transfer.moveLeft', 'Move selected to source', '移除所选项'));
  const moveAllRightLabel = $derived(transferText('transfer.moveAllRight', 'Move all to target', '全部转移'));
  const moveAllLeftLabel = $derived(transferText('transfer.moveAllLeft', 'Move all to source', '全部移除'));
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
    if (selectedKeys !== undefined) {
      const selectedSet = new Set(selectedKeys);
      leftSelected.clear();
      rightSelected.clear();
      for (const item of leftDataSource) {
        if (!item.disabled && selectedSet.has(item.key)) leftSelected.add(item.key);
      }
      for (const item of rightDataSource) {
        if (!item.disabled && selectedSet.has(item.key)) rightSelected.add(item.key);
      }
    }
  });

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

  function notifySelectChange(): void {
    const sourceKeys = Array.from(leftSelected);
    const targetSelKeys = Array.from(rightSelected);
    if (selectedKeys !== undefined) {
      selectedKeys = [...sourceKeys, ...targetSelKeys];
    }
    onSelectChange?.(sourceKeys, targetSelKeys);
  }

  function toggleLeftSelect(key: string | number) {
    if (disabled || !leftDataSource.some(item => item.key === key && !item.disabled)) return;
    if (leftSelected.has(key)) leftSelected.delete(key);
    else leftSelected.add(key);
    notifySelectChange();
  }

  function toggleRightSelect(key: string | number) {
    if (disabled || !rightDataSource.some(item => item.key === key && !item.disabled)) return;
    if (rightSelected.has(key)) rightSelected.delete(key);
    else rightSelected.add(key);
    notifySelectChange();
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
    notifySelectChange();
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
    notifySelectChange();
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

  function moveSingleToRight(key: string | number) {
    if (disabled) return;
    const item = leftDataSource.find((entry) => entry.key === key);
    if (!item || item.disabled) return;
    const next = [...targetKeys, key];
    targetKeys = next;
    leftSelected.delete(key);
    emitChange(next, 'right', [key]);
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

  function setItemSelected(direction: 'left' | 'right', key: string | number, selected: boolean) {
    if (disabled) return;
    const targetSet = direction === 'left' ? leftSelected : rightSelected;
    if (selected) targetSet.add(key);
    else targetSet.delete(key);
    notifySelectChange();
  }

  function setItemsSelectedAll(direction: 'left' | 'right', keys: (string | number)[], selected: boolean) {
    if (disabled) return;
    const targetSet = direction === 'left' ? leftSelected : rightSelected;
    for (const k of keys) {
      if (selected) targetSet.add(k);
      else targetSet.delete(k);
    }
    notifySelectChange();
  }

  const leftSelectableItems = $derived(filteredLeft.filter((i) => !i.disabled));
  const leftCheckedCount = $derived(leftSelectableItems.filter((i) => leftSelected.has(i.key)).length);
  const leftAllChecked = $derived(leftSelectableItems.length > 0 && leftCheckedCount === leftSelectableItems.length);
  const leftIndeterminate = $derived(leftCheckedCount > 0 && leftCheckedCount < leftSelectableItems.length);

  const rightSelectableItems = $derived(filteredRight.filter((i) => !i.disabled));
  const rightCheckedCount = $derived(rightSelectableItems.filter((i) => rightSelected.has(i.key)).length);
  const rightAllChecked = $derived(rightSelectableItems.length > 0 && rightCheckedCount === rightSelectableItems.length);
  const rightIndeterminate = $derived(rightCheckedCount > 0 && rightCheckedCount < rightSelectableItems.length);

  const selectInvertText = $derived(componentText(i18n, activeLocale, 'transfer.selectInvert', config.localeMessages));
  const selectNoneText = $derived(componentText(i18n, activeLocale, 'transfer.selectNone', config.localeMessages));
  function invertSide(side: 'left' | 'right'): void {
    if (disabled) return;
    const pool = side === 'left' ? leftSelectableItems : rightSelectableItems;
    const setRef = side === 'left' ? leftSelected : rightSelected;
    for (const item of pool) {
      if (setRef.has(item.key)) setRef.delete(item.key);
      else setRef.add(item.key);
    }
    notifySelectChange();
  }
  const leftSelectAllText = $derived(selectAllLabels?.[0] ?? componentText(i18n, activeLocale, 'transfer.selectAll', config.localeMessages));
  const rightSelectAllText = $derived(selectAllLabels?.[1] ?? componentText(i18n, activeLocale, 'transfer.selectAll', config.localeMessages));
  const effectiveBody = $derived(listBody ?? children);
</script>

<div
  id={id}
  role="group"
  aria-labelledby={labelledby}
  aria-label={labelledby ? undefined : effectiveTitles.join(' / ')}
  aria-describedby={describedby}
  aria-disabled={disabled || undefined}
  data-invalid={invalid || status === 'error' || undefined}
  data-status={status !== 'normal' ? status : undefined}
  data-size={resolvedSize}
  data-simple={simple ? 'true' : undefined}
  class={cn('flex flex-col sm:flex-row items-center gap-3 w-full', className)}
  data-testid="transfer"
>
  <!-- Left Panel -->
  <div class="svadmin-transfer-panel flex-1 w-full rounded-lg border border-border bg-card shadow-xs flex flex-col h-72">
    <div class="flex items-center justify-between border-b border-border/80 px-3 py-2 bg-muted/30">
      <div class="flex items-center gap-2">
        {#if showSelectAll && !simple && !effectiveBody}
          <Checkbox
            aria-label={leftSelectAllText}
            checked={leftAllChecked}
            indeterminate={leftIndeterminate}
            disabled={disabled || leftSelectableItems.length === 0}
            onCheckedChange={toggleAllLeft}
          />
          <button type="button" class="text-[11px] text-primary hover:underline cursor-pointer" onclick={() => invertSide('left')} title={selectInvertText}>{selectInvertText}</button>
          {#if leftCheckedCount > 0}
            <button type="button" class="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer" onclick={() => setItemsSelectedAll('left', leftSelectableItems.map((i) => i.key), false)} title={selectNoneText}>{selectNoneText}</button>
          {/if}
        {/if}
        <span class="text-xs font-medium text-foreground">{effectiveTitles[0]}</span>
      </div>
      <span class="text-[11px] text-muted-foreground tabular-nums">
        {simple ? leftDataSource.length : `${leftSelected.size} / ${leftDataSource.length}`}
      </span>
    </div>

    {#if effectiveSearchable}
      <div class="p-2 border-b border-border/40">
        <div class="relative">
          <Search class="absolute start-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="text"
            aria-label={effectiveTitles[0]}
            bind:value={leftSearch}
            oninput={() => onSearch?.('left', leftSearch)}
            placeholder={searchPlaceholder}
            class="h-8 ps-8 pe-2 text-xs"
            {disabled}
          />
        </div>
      </div>
    {/if}

    <div class="flex-1 overflow-y-auto p-1 space-y-0.5">
      {#if effectiveBody}
        {@render effectiveBody({
          direction: 'left',
          filteredItems: filteredLeft,
          pagedItems: pagedLeft,
          selectedKeys: Array.from(leftSelected),
          disabled,
          onItemSelect: (k, sel) => setItemSelected('left', k, sel),
          onItemSelectAll: (ks, sel) => setItemsSelectedAll('left', ks, sel),
        })}
      {:else}
        {#each pagedLeft as item (item.key)}
          {@const selected = leftSelected.has(item.key)}
          <div
            data-transfer-row={item.key}
            data-selected={(selected && !simple) ? 'true' : undefined}
            aria-disabled={disabled || item.disabled || undefined}
            class={cn('svadmin-transfer-row flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors select-none', selected && !simple ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted/50 text-foreground', item.disabled && 'bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] cursor-not-allowed pointer-events-none')}
          >
            {#if !simple}
              <Checkbox
                aria-label={item.title}
                checked={selected}
                disabled={disabled || item.disabled}
                onCheckedChange={() => toggleLeftSelect(item.key)}
              />
            {/if}
            <div
              role="button"
              tabindex={disabled || item.disabled ? -1 : 0}
              aria-disabled={disabled || item.disabled ? 'true' : undefined}
              class={cn(
                'min-w-0 flex-1 text-start text-inherit focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-sm',
                disabled || item.disabled ? 'cursor-not-allowed' : 'cursor-pointer'
              )}
              onclick={() => {
                if (disabled || item.disabled) return;
                if (simple) moveSingleToRight(item.key);
                else toggleLeftSelect(item.key);
              }}
              onkeydown={(e) => {
                if (disabled || item.disabled) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (simple) moveSingleToRight(item.key);
                  else toggleLeftSelect(item.key);
                }
              }}
            >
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
          {#if renderEmpty}
            <div class="py-10 text-center text-xs text-muted-foreground">{@render renderEmpty()}</div>
          {:else}
            <div class="py-10 text-center text-xs text-muted-foreground">
              {emptyLabel}
            </div>
          {/if}
        {/each}
      {/if}
    </div>
    {#if pagination && filteredLeft.length > pageSize}
      <div class="flex items-center justify-between border-t border-border/60 px-2.5 py-1.5 text-[11px] text-muted-foreground" data-transfer-pagination="left">
        <button type="button" aria-label={previousPageLabel} class="inline-flex items-center justify-center px-1.5 py-0.5 rounded hover:bg-muted disabled:text-[var(--svadmin-text-4)] disabled:cursor-not-allowed" disabled={leftPage <= 1} onclick={() => { leftPage = Math.max(1, leftPage - 1); }}>
          <ChevronLeft class="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
        <span class="tabular-nums">{leftPage} / {leftTotalPages}</span>
        <button type="button" aria-label={nextPageLabel} class="inline-flex items-center justify-center px-1.5 py-0.5 rounded hover:bg-muted disabled:text-[var(--svadmin-text-4)] disabled:cursor-not-allowed" disabled={leftPage >= leftTotalPages} onclick={() => { leftPage = Math.min(leftTotalPages, leftPage + 1); }}>
          <ChevronRight class="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>
    {/if}
    {#if footer}
      <div class="border-t border-border/60 px-2.5 py-1.5">{@render footer({ direction: 'left' })}</div>
    {/if}
  </div>

  <!-- Middle Action Buttons -->
  {#if !simple}
  <div class="flex sm:flex-col gap-1.5 shrink-0 justify-center">
    <Button
      type="button"
      variant="outline"
      size={operations?.[0] ? 'sm' : 'icon-sm'}
      data-transfer-action="move-right"
      disabled={disabled || leftSelected.size === 0}
      onclick={moveToRight}
      aria-label={moveRightLabel}
      title={moveRightLabel}
    >
      {#if operations?.[0]}<span>{operations[0]}</span>{/if}
      <ChevronRight class="h-4 w-4 rtl:rotate-180" />
    </Button>

    {#if !oneWay}
    <Button
      type="button"
      variant="outline"
      size={operations?.[1] ? 'sm' : 'icon-sm'}
      data-transfer-action="move-left"
      disabled={disabled || rightSelected.size === 0}
      onclick={moveToLeft}
      aria-label={moveLeftLabel}
      title={moveLeftLabel}
    >
      <ChevronLeft class="h-4 w-4 rtl:rotate-180" />
      {#if operations?.[1]}<span>{operations[1]}</span>{/if}
    </Button>
    {/if}

    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      data-transfer-action="move-all-right"
      disabled={disabled || leftDataSource.length === 0}
      onclick={moveAllToRight}
      aria-label={moveAllRightLabel}
      title={moveAllRightLabel}
    >
      <ChevronsRight class="h-4 w-4 rtl:rotate-180" />
    </Button>

    {#if !oneWay}
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      data-transfer-action="move-all-left"
      disabled={disabled || rightDataSource.length === 0}
      onclick={moveAllToLeft}
      aria-label={moveAllLeftLabel}
      title={moveAllLeftLabel}
    >
      <ChevronsLeft class="h-4 w-4 rtl:rotate-180" />
    </Button>
    {/if}
  </div>
  {/if}

  <!-- Right Panel -->
  <div class="svadmin-transfer-panel flex-1 w-full rounded-lg border border-border bg-card shadow-xs flex flex-col h-72">
    <div class="flex items-center justify-between border-b border-border/80 px-3 py-2 bg-muted/30">
      <div class="flex items-center gap-2">
        {#if showSelectAll && !oneWay && !simple && !effectiveBody}
          <Checkbox
            aria-label={rightSelectAllText}
            checked={rightAllChecked}
            indeterminate={rightIndeterminate}
            disabled={disabled || rightSelectableItems.length === 0}
            onCheckedChange={toggleAllRight}
          />
          <button type="button" class="text-[11px] text-primary hover:underline cursor-pointer" onclick={() => invertSide('right')} title={selectInvertText}>{selectInvertText}</button>
          {#if rightCheckedCount > 0}
            <button type="button" class="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer" onclick={() => setItemsSelectedAll('right', rightSelectableItems.map((i) => i.key), false)} title={selectNoneText}>{selectNoneText}</button>
          {/if}
        {/if}
        <span class="text-xs font-medium text-foreground">{effectiveTitles[1]}</span>
      </div>
      <span class="text-[11px] text-muted-foreground tabular-nums">
        {simple ? rightDataSource.length : `${rightSelected.size} / ${rightDataSource.length}`}
      </span>
    </div>

    {#if effectiveSearchable}
      <div class="p-2 border-b border-border/40">
        <div class="relative">
          <Search class="absolute start-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="text"
            aria-label={effectiveTitles[1]}
            bind:value={rightSearch}
            oninput={() => onSearch?.('right', rightSearch)}
            placeholder={searchPlaceholder}
            class="h-8 ps-8 pe-2 text-xs"
            {disabled}
          />
        </div>
      </div>
    {/if}

    <div class="flex-1 overflow-y-auto p-1 space-y-0.5">
      {#if effectiveBody}
        {@render effectiveBody({
          direction: 'right',
          filteredItems: filteredRight,
          pagedItems: pagedRight,
          selectedKeys: Array.from(rightSelected),
          disabled,
          onItemSelect: (k, sel) => setItemSelected('right', k, sel),
          onItemSelectAll: (ks, sel) => setItemsSelectedAll('right', ks, sel),
        })}
      {:else}
        {#each pagedRight as item (item.key)}
          {@const selected = rightSelected.has(item.key)}
          <div
            data-transfer-row={item.key}
            data-selected={(selected && !simple) ? 'true' : undefined}
            aria-disabled={disabled || item.disabled || undefined}
            class={cn('svadmin-transfer-row flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors select-none', selected && !simple ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted/50 text-foreground', item.disabled && 'bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] cursor-not-allowed pointer-events-none')}
          >
            {#if !oneWay && !simple}
              <Checkbox
                aria-label={item.title}
                checked={selected}
                disabled={disabled || item.disabled}
                onCheckedChange={() => toggleRightSelect(item.key)}
              />
            {/if}
            {#if oneWay}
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
            {:else}
              <div
                role="button"
                tabindex={disabled || item.disabled ? -1 : 0}
                aria-disabled={disabled || item.disabled ? 'true' : undefined}
                class={cn(
                  'min-w-0 flex-1 text-start text-inherit focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-sm',
                  disabled || item.disabled ? 'cursor-not-allowed' : 'cursor-pointer'
                )}
                onclick={() => {
                  if (disabled || item.disabled) return;
                  if (simple) removeSingleFromRight(item.key);
                  else toggleRightSelect(item.key);
                }}
                onkeydown={(e) => {
                  if (disabled || item.disabled) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (simple) removeSingleFromRight(item.key);
                    else toggleRightSelect(item.key);
                  }
                }}
              >
                {#if renderItem}
                  {@render renderItem({ item, direction: 'right' })}
                {:else}
                  <div class="truncate">{item.title}</div>
                  {#if item.description}
                    <div class="truncate text-[10px] text-muted-foreground">{item.description}</div>
                  {/if}
                {/if}
              </div>
            {/if}
            {#if oneWay && !disabled && !item.disabled}
              <button
                type="button"
                data-transfer-oneway-remove={item.key}
                aria-label={`${i18n.t('common.delete')} ${item.title}`}
                class="ms-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                onclick={() => removeSingleFromRight(item.key)}
              >
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            {/if}
          </div>
        {:else}
          {#if renderEmpty}
            <div class="py-10 text-center text-xs text-muted-foreground">{@render renderEmpty()}</div>
          {:else}
            <div class="py-10 text-center text-xs text-muted-foreground">
              {emptyLabel}
            </div>
          {/if}
        {/each}
      {/if}
    </div>
    {#if pagination && filteredRight.length > pageSize}
      <div class="flex items-center justify-between border-t border-border/60 px-2.5 py-1.5 text-[11px] text-muted-foreground" data-transfer-pagination="right">
        <button type="button" aria-label={previousPageLabel} class="inline-flex items-center justify-center px-1.5 py-0.5 rounded hover:bg-muted disabled:text-[var(--svadmin-text-4)] disabled:cursor-not-allowed" disabled={rightPage <= 1} onclick={() => { rightPage = Math.max(1, rightPage - 1); }}>
          <ChevronLeft class="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
        <span class="tabular-nums">{rightPage} / {rightTotalPages}</span>
        <button type="button" aria-label={nextPageLabel} class="inline-flex items-center justify-center px-1.5 py-0.5 rounded hover:bg-muted disabled:text-[var(--svadmin-text-4)] disabled:cursor-not-allowed" disabled={rightPage >= rightTotalPages} onclick={() => { rightPage = Math.min(rightTotalPages, rightPage + 1); }}>
          <ChevronRight class="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>
    {/if}
    {#if footer}
      <div class="border-t border-border/60 px-2.5 py-1.5">{@render footer({ direction: 'right' })}</div>
    {/if}
  </div>
</div>
