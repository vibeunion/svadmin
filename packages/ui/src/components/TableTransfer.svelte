<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { TransferItem } from './Transfer.svelte';

  export interface TableTransferColumn {
    dataIndex: string;
    title: string;
    width?: string | undefined;
    render?: Snippet<[{ item: TransferItem; direction: 'left' | 'right' }]> | undefined;
  }

  export interface TableTransferProps {
    dataSource?: TransferItem[] | undefined;
    targetKeys?: (string | number)[] | undefined;
    defaultTargetKeys?: (string | number)[] | undefined;
    titles?: [string, string] | undefined;
    columns?: TableTransferColumn[] | undefined;
    leftColumns?: TableTransferColumn[] | undefined;
    rightColumns?: TableTransferColumn[] | undefined;
    searchable?: boolean | undefined;
    showSearch?: boolean | undefined;
    oneWay?: boolean | undefined;
    disabled?: boolean | undefined;
    pagination?: boolean | { pageSize?: number } | undefined;
    /** 10k+ 行虚拟滚动（未启用分页且行数 >= virtualThreshold 时自动开启，传 false 可关闭） */
    virtual?: boolean | undefined;
    virtualThreshold?: number | undefined;
    itemHeight?: number | undefined;
    viewportHeight?: number | undefined;
    class?: string | undefined;
    onChange?: (
      nextTargetKeys: (string | number)[],
      direction: 'left' | 'right',
      moveKeys: (string | number)[],
    ) => void;
    onchange?: (
      nextTargetKeys: (string | number)[],
      direction: 'left' | 'right',
      moveKeys: (string | number)[],
    ) => void;
  }
</script>

<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { computeVirtualRange } from '../virtual-window.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { resolveComponentLocale } from './component-messages.js';
  import Transfer from './Transfer.svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import { cn } from '../utils.js';

  let {
    dataSource = [],
    targetKeys = $bindable([]),
    defaultTargetKeys,
    titles,
    columns,
    leftColumns,
    rightColumns,
    searchable = true,
    showSearch,
    oneWay = false,
    disabled,
    pagination = false,
    virtual,
    virtualThreshold = 80,
    itemHeight = 32,
    viewportHeight = 224,
    class: className = '',
    onChange,
    onchange,
  }: TableTransferProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const isZh = $derived(activeLocale.trim().toLowerCase().startsWith('zh'));
  const defaultColumns = $derived<TableTransferColumn[]>([
    { dataIndex: 'title', title: isZh ? '名称' : 'Name' },
    { dataIndex: 'description', title: isZh ? '描述' : 'Description' },
  ]);
  const resolvedLeftCols = $derived(leftColumns ?? columns ?? defaultColumns);
  const resolvedRightCols = $derived(rightColumns ?? columns ?? defaultColumns);

  let leftScrollTop = $state(0);
  let rightScrollTop = $state(0);

  function shouldVirtualizeTable(count: number): boolean {
    if (pagination || virtual === false) return false;
    if (virtual === true) return count > 0;
    return count >= virtualThreshold;
  }

  function resolveKey(item: TransferItem): string | number {
    return item.key ?? item.value ?? item.title ?? '';
  }
</script>

<Transfer
  {dataSource}
  bind:targetKeys
  {defaultTargetKeys}
  {titles}
  {searchable}
  {showSearch}
  {oneWay}
  {disabled}
  {pagination}
  class={cn('svadmin-table-transfer', className)}
  classNames={{ list: 'p-0 overflow-hidden flex flex-col' }}
  onSearch={(dir) => {
    if (dir === 'left') leftScrollTop = 0;
    else rightScrollTop = 0;
  }}
  {onChange}
  {onchange}
>
  {#snippet listBody({ direction, filteredItems, pagedItems, selectedKeys, disabled: panelDisabled, onItemSelect, onItemSelectAll })}
    {@const cols = direction === 'left' ? resolvedLeftCols : resolvedRightCols}
    {@const selectableItems = filteredItems.filter((item) => !item.disabled)}
    {@const selectedSet = new Set(selectedKeys)}
    {@const allChecked = selectableItems.length > 0 && selectableItems.every((item) => selectedSet.has(resolveKey(item)))}
    {@const isVirtualized = shouldVirtualizeTable(pagedItems.length)}
    {@const scrollOffset = direction === 'left' ? leftScrollTop : rightScrollTop}
    {@const virtWindow = isVirtualized
      ? computeVirtualRange({
          count: pagedItems.length,
          defaultItemSize: itemHeight,
          viewportSize: viewportHeight,
          scrollOffset,
          overscan: 6,
        })
      : null}
    {@const visibleRows = virtWindow ? pagedItems.slice(virtWindow.startIndex, virtWindow.endIndex) : pagedItems}
    <div
      class="svadmin-table-transfer__viewport flex-1 overflow-y-auto"
      style={isVirtualized ? `max-height:${viewportHeight}px;` : undefined}
      data-table-transfer-virtual={isVirtualized ? 'true' : undefined}
      data-direction={direction}
      onscroll={(event) => {
        if (!isVirtualized) return;
        if (direction === 'left') leftScrollTop = event.currentTarget.scrollTop;
        else rightScrollTop = event.currentTarget.scrollTop;
      }}
    >
      <table class="svadmin-table-transfer__table w-full border-collapse text-xs" data-svadmin-component="TableTransfer" data-direction={direction}>
        <thead class="sticky top-0 z-10 bg-card">
          <tr class="border-b border-border bg-muted/40 text-start text-muted-foreground">
            <th class="w-8 px-2 py-1.5">
              <Checkbox
                aria-label={isZh ? `全选${direction === 'left' ? '源列表' : '目标列表'}` : `Select all ${direction}`}
                checked={allChecked}
                disabled={panelDisabled || selectableItems.length === 0}
                onCheckedChange={(checked) => {
                  onItemSelectAll(selectableItems.map(resolveKey), checked);
                }}
              />
            </th>
            {#each cols as col (col.dataIndex)}
              <th class="px-2 py-1.5 font-medium" style:width={col.width}>{col.title}</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#if virtWindow && virtWindow.beforeSpacer > 0}
            <tr aria-hidden="true" data-table-transfer-spacer="top" style={`height:${virtWindow.beforeSpacer}px;`}>
              <td colspan={cols.length + 1} class="p-0 border-0"></td>
            </tr>
          {/if}
          {#each visibleRows as item (resolveKey(item))}
            {@const itemKey = resolveKey(item)}
            {@const isSelected = selectedSet.has(itemKey)}
            {@const rowDisabled = panelDisabled || Boolean(item.disabled)}
            <tr
              class={cn(
                'border-b border-border/60 transition-colors cursor-pointer',
                isSelected ? 'bg-primary/10' : 'hover:bg-muted/40',
                rowDisabled && 'text-[var(--svadmin-text-4)] cursor-not-allowed',
              )}
              style={virtWindow ? `height:${itemHeight}px;` : undefined}
              data-selected={isSelected ? 'true' : undefined}
              data-table-transfer-row={String(itemKey)}
              onclick={() => {
                if (!rowDisabled) onItemSelect(itemKey, !isSelected);
              }}
            >
              <td class="px-2 py-1.5" onclick={(event) => event.stopPropagation()}>
                <Checkbox
                  aria-label={String(item.title ?? itemKey)}
                  checked={isSelected}
                  disabled={rowDisabled}
                  onCheckedChange={(checked) => onItemSelect(itemKey, checked)}
                />
              </td>
              {#each cols as col (col.dataIndex)}
                <td class="px-2 py-1.5 text-foreground">
                  {#if col.render}
                    {@render col.render({ item, direction })}
                  {:else}
                    {String(item[col.dataIndex] ?? '')}
                  {/if}
                </td>
              {/each}
            </tr>
          {/each}
          {#if virtWindow && virtWindow.afterSpacer > 0}
            <tr aria-hidden="true" data-table-transfer-spacer="bottom" style={`height:${virtWindow.afterSpacer}px;`}>
              <td colspan={cols.length + 1} class="p-0 border-0"></td>
            </tr>
          {/if}
        </tbody>
      </table>
    </div>
  {/snippet}
</Transfer>
