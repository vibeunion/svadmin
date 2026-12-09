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
  import Transfer from './Transfer.svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import { cn } from '../utils.js';

  let {
    dataSource = [],
    targetKeys = $bindable([]),
    defaultTargetKeys,
    titles = ['源列表', '目标列表'],
    columns = [
      { dataIndex: 'title', title: 'Name' },
      { dataIndex: 'description', title: 'Description' },
    ],
    leftColumns,
    rightColumns,
    searchable = true,
    showSearch,
    oneWay = false,
    disabled = false,
    pagination = false,
    class: className = '',
    onChange,
    onchange,
  }: TableTransferProps = $props();

  const resolvedLeftCols = $derived(leftColumns ?? columns);
  const resolvedRightCols = $derived(rightColumns ?? columns);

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
  {onChange}
  {onchange}
>
  {#snippet listBody({ direction, filteredItems, pagedItems, selectedKeys, disabled: panelDisabled, onItemSelect, onItemSelectAll })}
    {@const cols = direction === 'left' ? resolvedLeftCols : resolvedRightCols}
    {@const selectableItems = filteredItems.filter((item) => !item.disabled)}
    {@const selectedSet = new Set(selectedKeys)}
    {@const allChecked = selectableItems.length > 0 && selectableItems.every((item) => selectedSet.has(resolveKey(item)))}
    <table class="svadmin-table-transfer__table w-full border-collapse text-xs" data-svadmin-component="TableTransfer" data-direction={direction}>
      <thead>
        <tr class="border-b border-border bg-muted/40 text-start text-muted-foreground">
          <th class="w-8 px-2 py-1.5">
            <Checkbox
              aria-label={`Select all ${direction}`}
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
        {#each pagedItems as item (resolveKey(item))}
          {@const itemKey = resolveKey(item)}
          {@const isSelected = selectedSet.has(itemKey)}
          {@const rowDisabled = panelDisabled || Boolean(item.disabled)}
          <tr
            class={cn(
              'border-b border-border/60 transition-colors cursor-pointer',
              isSelected ? 'bg-primary/10' : 'hover:bg-muted/40',
              rowDisabled && 'opacity-50 cursor-not-allowed',
            )}
            data-selected={isSelected ? 'true' : undefined}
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
      </tbody>
    </table>
  {/snippet}
</Transfer>
