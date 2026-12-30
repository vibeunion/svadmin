<script module lang="ts">
  import type { TransferBodyContext as _TransferBodyContext, TransferItem as _TransferItem } from './transfer-dnd.js';
  export type TransferBodyContext = _TransferBodyContext;
  export type TransferItem = _TransferItem;
</script>

<script lang="ts">
  import { svadminComponentTokenClasses } from '../recipes.js';
  import { SvelteSet } from 'svelte/reactivity';
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';
  import { ChevronRight, ChevronLeft, ChevronsRight, ChevronsLeft, Search, Trash2, GripVertical } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { computeVirtualRange } from '../virtual-window.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import { Button } from './ui/button/index.js';
  import { Input } from './ui/input/index.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, resolveSizeToken, useComponentConfig, useRenderEmpty } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import {
    reorderTransferTargetKeys,
    resolveTransferDropPosition,
    matchesTransferSearch,
    type TransferChangeHandler,
  } from './transfer-dnd.js';

  type NormalizedTransferItem = TransferItem & { key: string | number; title: string };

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
    /** 10k+ 大数据量双栏虚拟滚动（未启用分页且列表项 >= virtualThreshold 时自动开启，传 false 可关闭） */
    virtual?: boolean | undefined;
    virtualThreshold?: number | undefined;
    virtualItemHeight?: number | undefined;
    virtualViewportHeight?: number | undefined;
    /** 右栏目标项支持拖拽排序（`draggable` 为兼容别名） */
    targetSortable?: boolean | undefined;
    draggable?: boolean | undefined;
    filterOption?: ((query: string, item: TransferItem) => boolean) | undefined;
    class?: string | undefined;
    style?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Transfer'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Transfer'>> | undefined;
    footer?: Snippet<[{ direction: 'left' | 'right' }]> | undefined;
    children?: Snippet<[TransferBodyContext]> | undefined;
    listBody?: Snippet<[TransferBodyContext]> | undefined;
    onSelectChange?: ((
      sourceSelectedKeys: (string | number)[],
      targetSelectedKeys: (string | number)[]
    ) => void) | undefined;
    onSearch?: ((direction: 'left' | 'right', value: string) => void) | undefined;
    onChange?: TransferChangeHandler | undefined;
    onchange?: TransferChangeHandler | undefined;
    onTargetReorder?: ((nextTargetKeys: (string | number)[], movedKey: string | number) => void) | undefined;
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
    virtual,
    virtualThreshold = 100,
    virtualItemHeight = 34,
    virtualViewportHeight = 200,
    targetSortable,
    draggable,
    filterOption,
    class: className,
    style: styleProp,
    classNames,
    styles: slotStyles,
    footer,
    children,
    listBody,
    onSelectChange,
    onSearch,
    onChange,
    onchange,
    onTargetReorder,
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

  const isTargetSortable = $derived((targetSortable ?? draggable ?? false) && !disabled);
  let dragSourceKey = $state<string | number | undefined>(undefined);
  let dropTargetKey = $state<string | number | undefined>(undefined);
  let dropPosition = $state<'before' | 'after' | undefined>(undefined);

  const clearTargetDrag = (): void => { dragSourceKey = undefined; dropTargetKey = undefined; dropPosition = undefined; };

  function handleTargetDragStart(event: DragEvent, key: string | number): void {
    if (!isTargetSortable) return;
    dragSourceKey = key;
    event.dataTransfer?.setData('text/plain', String(key));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  function handleTargetDragOver(event: DragEvent, key: string | number): void {
    if (!isTargetSortable || dragSourceKey === undefined || dragSourceKey === key) return;
    event.preventDefault();
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    dropTargetKey = key;
    dropPosition = resolveTransferDropPosition(event.clientY, rect.top, rect.height);
  }

  function handleTargetDragLeave(key: string | number): void {
    if (dropTargetKey === key) dropTargetKey = undefined;
  }

  function handleTargetDrop(event: DragEvent, key: string | number): void {
    if (!isTargetSortable || dragSourceKey === undefined) return;
    event.preventDefault();
    const dragKey = dragSourceKey;
    const position = dropTargetKey === key && dropPosition !== undefined ? dropPosition : 'before';
    clearTargetDrag();
    if (dragKey === key) return;
    const next = reorderTransferTargetKeys(targetKeys, dragKey, key, position);
    targetKeys = next;
    emitChange(next, 'right', [dragKey]);
    onTargetReorder?.(next, dragKey);
  }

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
  const normalizedDataSource = $derived<NormalizedTransferItem[]>(
    rawDataSource.map((item) => {
      const key = item.key ?? item.value ?? '';
      const title = item.title ?? item.label ?? String(key);
      return { ...item, key, title };
    })
  );

  let leftSearch = $state('');
  let rightSearch = $state('');
  let leftPage = $state(1);
  let rightPage = $state(1);
  let leftScrollTop = $state(0);
  let rightScrollTop = $state(0);
  let observedSearchable = $state(untrack(() => effectiveSearchable));

  const leftSelected = new SvelteSet<string | number>();
  const rightSelected = new SvelteSet<string | number>();
  const targetKeySet = $derived(new Set(targetKeys));
  const leftDataSource = $derived(normalizedDataSource.filter((item) => !targetKeySet.has(item.key)));
  const rightDataSource = $derived(normalizedDataSource.filter((item) => targetKeySet.has(item.key)));
  const leftEnabledKeySet = $derived(new Set(leftDataSource.filter((item) => !item.disabled).map((item) => item.key)));
  const rightEnabledKeySet = $derived(new Set(rightDataSource.filter((item) => !item.disabled).map((item) => item.key)));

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
    for (const key of leftSelected) if (!leftEnabledKeySet.has(key)) leftSelected.delete(key);
    for (const key of rightSelected) if (!rightEnabledKeySet.has(key)) rightSelected.delete(key);
  });

  $effect.pre(() => {
    if (observedSearchable === effectiveSearchable) return;
    observedSearchable = effectiveSearchable;
    leftSearch = '';
    rightSearch = '';
  });

  const pageSize = $derived(typeof pagination === 'object' ? Math.max(1, pagination.pageSize ?? 10) : pagination ? 10 : Number.MAX_SAFE_INTEGER);

  const matchesSearch = (item: NormalizedTransferItem, query: string): boolean => matchesTransferSearch(item, query, filterOption);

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

  const shouldVirtualizePanel = (count: number): boolean => pagination || virtual === false ? false : virtual === true ? count > 0 : count >= virtualThreshold;

  function notifySelectChange(): void {
    const sourceKeys = Array.from(leftSelected);
    const targetSelKeys = Array.from(rightSelected);
    if (selectedKeys !== undefined) {
      selectedKeys = [...sourceKeys, ...targetSelKeys];
    }
    onSelectChange?.(sourceKeys, targetSelKeys);
  }

  function toggleSideSelect(side: 'left' | 'right', key: string | number): void {
    const enabledSet = side === 'left' ? leftEnabledKeySet : rightEnabledKeySet;
    const selectedSet = side === 'left' ? leftSelected : rightSelected;
    if (disabled || !enabledSet.has(key)) return;
    if (selectedSet.has(key)) selectedSet.delete(key);
    else selectedSet.add(key);
    notifySelectChange();
  }

  function toggleAllSide(side: 'left' | 'right'): void {
    if (disabled) return;
    const selectable = side === 'left' ? leftSelectableItems : rightSelectableItems;
    const selectedSet = side === 'left' ? leftSelected : rightSelected;
    const allSelected = selectable.length > 0 && selectable.every((i) => selectedSet.has(i.key));
    for (const item of selectable) {
      if (allSelected) selectedSet.delete(item.key);
      else selectedSet.add(item.key);
    }
    notifySelectChange();
  }

  export function moveToRight() {
    if (disabled) return;
    const moveKeys = Array.from(leftSelected).filter((key) => leftEnabledKeySet.has(key));
    if (moveKeys.length === 0) return;
    const next = [...targetKeys, ...moveKeys];
    targetKeys = next;
    leftSelected.clear();
    emitChange(next, 'right', moveKeys);
  }

  export function moveToLeft() {
    if (disabled) return;
    const moveKeys = Array.from(rightSelected).filter((key) => rightEnabledKeySet.has(key));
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
    if (disabled || !leftEnabledKeySet.has(key)) return;
    const next = [...targetKeys, key];
    targetKeys = next;
    leftSelected.delete(key);
    emitChange(next, 'right', [key]);
  }

  function removeSingleFromRight(key: string | number) {
    if (disabled || !rightEnabledKeySet.has(key)) return;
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

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Transfer',
      props: { disabled, size: resolvedSize, status, oneWay, simple, searchable: effectiveSearchable },
      baseClasses: {
        root: 'flex flex-col sm:flex-row items-center gap-3 w-full',
        panel: `${svadminComponentTokenClasses.transferPanel} svadmin-transfer-panel flex-1 w-full rounded-[4px] border border-border bg-card flex flex-col h-72`,
        header: 'flex items-center justify-between border-b border-border/80 px-3 py-2 bg-[var(--svadmin-fill-1,var(--muted))]',
        search: 'p-2 border-b border-border/40',
        list: 'flex-1 overflow-y-auto p-1 space-y-0.5',
        item: `${svadminComponentTokenClasses.transferRow} svadmin-transfer-item svadmin-transfer-row flex items-center gap-2 rounded-[2px] px-2.5 py-1.5 text-xs transition-colors select-none data-[selected=true]:bg-[var(--svadmin-transfer-item-selected-bg,color-mix(in_oklch,var(--primary)_10%,transparent))] data-[drop-position=before]:shadow-[inset_0_2px_0_0_var(--primary)] data-[drop-position=after]:shadow-[inset_0_-2px_0_0_var(--primary)]`,
        operations: 'flex sm:flex-col gap-1.5 shrink-0 justify-center',
      },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );
</script>

{#snippet renderTransferPanel(side: 'left' | 'right')}
  {@const isLeft = side === 'left'}
  {@const panelTitle = isLeft ? effectiveTitles[0] : effectiveTitles[1]}
  {@const sideDataSource = isLeft ? leftDataSource : rightDataSource}
  {@const filteredSide = isLeft ? filteredLeft : filteredRight}
  {@const pagedSide = isLeft ? pagedLeft : pagedRight}
  {@const selectedSet = isLeft ? leftSelected : rightSelected}
  {@const selectableItems = isLeft ? leftSelectableItems : rightSelectableItems}
  {@const checkedCount = isLeft ? leftCheckedCount : rightCheckedCount}
  {@const allChecked = isLeft ? leftAllChecked : rightAllChecked}
  {@const indeterminate = isLeft ? leftIndeterminate : rightIndeterminate}
  {@const selectAllText = isLeft ? leftSelectAllText : rightSelectAllText}
  {@const currentPage = isLeft ? leftPage : rightPage}
  {@const totalPages = isLeft ? leftTotalPages : rightTotalPages}
  {@const sideVirtualized = !effectiveBody && shouldVirtualizePanel(pagedSide.length)}
  {@const virtWindow = sideVirtualized
    ? computeVirtualRange({
        count: pagedSide.length,
        defaultItemSize: virtualItemHeight,
        viewportSize: virtualViewportHeight,
        scrollOffset: isLeft ? leftScrollTop : rightScrollTop,
        overscan: 6,
      })
    : null}
  {@const visibleItems = virtWindow ? pagedSide.slice(virtWindow.startIndex, virtWindow.endIndex) : pagedSide}
  <div class={anatomy.classes.panel} style={anatomy.styles.panel} data-transfer-side={side} data-transfer-sortable={!isLeft && isTargetSortable ? 'true' : undefined}>
    <div class={anatomy.classes.header} style={anatomy.styles.header}>
      <div class="flex items-center gap-2">
        {#if showSelectAll && (isLeft || !oneWay) && !simple && !effectiveBody}
          <Checkbox
            aria-label={selectAllText}
            checked={allChecked}
            {indeterminate}
            disabled={disabled || selectableItems.length === 0}
            onCheckedChange={() => toggleAllSide(side)}
          />
          <button type="button" class="text-[11px] text-primary hover:underline cursor-pointer" onclick={() => invertSide(side)} title={selectInvertText}>{selectInvertText}</button>
          {#if checkedCount > 0}
            <button type="button" class="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer" onclick={() => setItemsSelectedAll(side, selectableItems.map((i) => i.key), false)} title={selectNoneText}>{selectNoneText}</button>
          {/if}
        {/if}
        <span class="text-xs font-medium text-foreground">{panelTitle}</span>
      </div>
      <span class="text-[11px] text-muted-foreground tabular-nums">
        {simple ? sideDataSource.length : `${selectedSet.size} / ${sideDataSource.length}`}
      </span>
    </div>

    {#if effectiveSearchable}
      <div class={anatomy.classes.search} style={anatomy.styles.search}>
        <div class="relative">
          <Search class="absolute start-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          {#if isLeft}
            <Input
              type="text"
              aria-label={panelTitle}
              bind:value={leftSearch}
              oninput={() => { leftScrollTop = 0; onSearch?.('left', leftSearch); }}
              placeholder={searchPlaceholder}
              class="h-8 ps-8 pe-2 text-xs"
              {disabled}
            />
          {:else}
            <Input
              type="text"
              aria-label={panelTitle}
              bind:value={rightSearch}
              oninput={() => { rightScrollTop = 0; onSearch?.('right', rightSearch); }}
              placeholder={searchPlaceholder}
              class="h-8 ps-8 pe-2 text-xs"
              {disabled}
            />
          {/if}
        </div>
      </div>
    {/if}

    <div
      class={anatomy.classes.list}
      style={anatomy.styles.list}
      data-transfer-virtual={sideVirtualized ? 'true' : undefined}
      onscroll={(e) => {
        if (!sideVirtualized) return;
        if (isLeft) leftScrollTop = e.currentTarget.scrollTop;
        else rightScrollTop = e.currentTarget.scrollTop;
      }}
    >
      {#if effectiveBody}
        {@render effectiveBody({
          direction: side,
          filteredItems: filteredSide,
          pagedItems: pagedSide,
          selectedKeys: Array.from(selectedSet),
          disabled,
          onItemSelect: (k, sel) => setItemSelected(side, k, sel),
          onItemSelectAll: (ks, sel) => setItemsSelectedAll(side, ks, sel),
        })}
      {:else}
        <div
          style={virtWindow ? `height:${virtWindow.totalSize}px;padding-top:${virtWindow.beforeSpacer}px;box-sizing:border-box;` : undefined}
          data-transfer-virtual-spacer={virtWindow ? side : undefined}
        >
          {#each visibleItems as item (item.key)}
            {@const selected = selectedSet.has(item.key)}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div
              data-transfer-row={item.key}
              data-selected={(selected && !simple) ? 'true' : undefined}
              data-drop-position={!isLeft && dropTargetKey === item.key ? dropPosition : undefined}
              draggable={!isLeft && isTargetSortable && !item.disabled ? 'true' : undefined}
              aria-disabled={disabled || item.disabled || undefined}
              ondragstart={(event) => { if (!isLeft) handleTargetDragStart(event, item.key); }}
              ondragover={(event) => { if (!isLeft) handleTargetDragOver(event, item.key); }}
              ondragleave={() => { if (!isLeft) handleTargetDragLeave(item.key); }}
              ondrop={(event) => { if (!isLeft) handleTargetDrop(event, item.key); }}
              ondragend={() => { if (!isLeft) clearTargetDrag(); }}
              style={joinInlineStyles(virtWindow ? `height:${virtualItemHeight}px` : undefined, anatomy.styles.item)}
              class={cn(
                anatomy.classes.item,
                selected && !simple ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted/50 text-foreground',
                item.disabled && 'bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] cursor-not-allowed pointer-events-none',
              )}
            >
              {#if !isLeft && isTargetSortable && !item.disabled}
                <GripVertical class="h-3.5 w-3.5 text-muted-foreground/70 shrink-0 cursor-grab" aria-hidden="true" data-transfer-drag-handle="true" />
              {/if}
              {#if (isLeft || !oneWay) && !simple}
                <Checkbox
                  aria-label={item.title}
                  checked={selected}
                  disabled={disabled || item.disabled}
                  onCheckedChange={() => toggleSideSelect(side, item.key)}
                />
              {/if}
              {#if !isLeft && oneWay}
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
                    disabled || item.disabled ? 'cursor-not-allowed' : 'cursor-pointer',
                  )}
                  onclick={() => {
                    if (disabled || item.disabled) return;
                    if (simple) {
                      if (isLeft) moveSingleToRight(item.key);
                      else removeSingleFromRight(item.key);
                    } else {
                      toggleSideSelect(side, item.key);
                    }
                  }}
                  onkeydown={(e) => {
                    if (disabled || item.disabled) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (simple) {
                        if (isLeft) moveSingleToRight(item.key);
                        else removeSingleFromRight(item.key);
                      } else {
                        toggleSideSelect(side, item.key);
                      }
                    }
                  }}
                >
                  {#if renderItem}
                    {@render renderItem({ item, direction: side })}
                  {:else}
                    <div class="truncate">{item.title}</div>
                    {#if item.description}
                      <div class="truncate text-[10px] text-muted-foreground">{item.description}</div>
                    {/if}
                  {/if}
                </div>
              {/if}
              {#if !isLeft && oneWay && !disabled && !item.disabled}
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
              <div class="py-10 text-center text-xs text-muted-foreground">{emptyLabel}</div>
            {/if}
          {/each}
        </div>
      {/if}
    </div>
    {#if pagination && filteredSide.length > pageSize}
      <div class="flex items-center justify-between border-t border-border/60 px-2.5 py-1.5 text-[11px] text-muted-foreground" data-transfer-pagination={side}>
        <button
          type="button"
          aria-label={previousPageLabel}
          class="inline-flex items-center justify-center px-1.5 py-0.5 rounded hover:bg-muted disabled:text-[var(--svadmin-text-4)] disabled:cursor-not-allowed"
          disabled={currentPage <= 1}
          onclick={() => {
            if (isLeft) leftPage = Math.max(1, leftPage - 1);
            else rightPage = Math.max(1, rightPage - 1);
          }}
        >
          <ChevronLeft class="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
        <span class="tabular-nums">{currentPage} / {totalPages}</span>
        <button
          type="button"
          aria-label={nextPageLabel}
          class="inline-flex items-center justify-center px-1.5 py-0.5 rounded hover:bg-muted disabled:text-[var(--svadmin-text-4)] disabled:cursor-not-allowed"
          disabled={currentPage >= totalPages}
          onclick={() => {
            if (isLeft) leftPage = Math.min(totalPages, leftPage + 1);
            else rightPage = Math.min(totalPages, rightPage + 1);
          }}
        >
          <ChevronRight class="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>
    {/if}
    {#if footer}
      <div class="border-t border-border/60 px-2.5 py-1.5">{@render footer({ direction: side })}</div>
    {/if}
  </div>
{/snippet}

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
  class={cn(anatomy.classes.root, className)}
  style={joinInlineStyles(styleProp, anatomy.styles.root)}
  data-testid="transfer"
>
  {@render renderTransferPanel('left')}

  {#if !simple}
    <div class={anatomy.classes.operations} style={anatomy.styles.operations}>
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

  {@render renderTransferPanel('right')}
</div>
