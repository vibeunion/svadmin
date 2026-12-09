<script lang="ts">
  import type { Column, HeaderGroup, TableFeatures } from '@tanstack/table-core';
  import { column_getCanSort, column_getIsSorted } from '@tanstack/table-core/static-functions';
  import type { FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import * as TableUI from './ui/table/index.js';
  import type { TableRecord } from './table-contract.js';

  interface Props {
    currentDensity: 'compact' | 'default' | 'comfortable';
    headerGroups: HeaderGroup<TableFeatures, TableRecord>[];
    visibleFields: readonly FieldDefinition[];
    isColumnVisible: (columnId: string) => boolean;
    onToggleColumnSort: (column: Column<TableFeatures, TableRecord, unknown>, event?: MouseEvent) => void;
  }

  let {
    currentDensity,
    headerGroups,
    visibleFields,
    isColumnVisible,
    onToggleColumnSort,
  }: Props = $props();

  const i18n = useTranslation();
</script>

<TableUI.Root density={currentDensity}>
  <TableUI.Header>
    {#each headerGroups as headerGroup, _i (_i)}
      {@const visibleHeaders = headerGroup.headers.filter((header) => isColumnVisible(header.column.id))}
      <TableUI.Row>
        {#each visibleHeaders as header (header.id)}
          <TableUI.Head>
            {#if header.id === '_actions'}
              {i18n.t('common.actions')}
            {:else if column_getCanSort(header.column)}
              <Button
                variant="ghost"
                size="sm"
                class="flex items-center gap-1 hover:text-foreground -ms-2 h-auto py-1 px-2 uppercase tracking-wide text-[0.7rem] font-semibold"
                onclick={() => onToggleColumnSort(header.column)}
              >
                {visibleFields.find((field) => field.key === header.id)?.label ?? header.id}
                <span class="text-xs opacity-50">
                  {#if column_getIsSorted(header.column) === 'asc'}↑
                  {:else if column_getIsSorted(header.column) === 'desc'}↓
                  {:else}⇅
                  {/if}
                </span>
              </Button>
            {:else}
              {visibleFields.find((field) => field.key === header.id)?.label ?? header.id}
            {/if}
          </TableUI.Head>
        {/each}
      </TableUI.Row>
    {/each}
  </TableUI.Header>
</TableUI.Root>
<div class="p-4 space-y-3" data-svadmin-table-state="loading" role="status" aria-live="polite" aria-busy="true">
  <span class="svadmin-sr-only">{i18n.t('common.loading')}</span>
  <div class="flex gap-4 mb-2">
    {#each visibleFields.slice(0, 4) as _, _i (_i)}
      <Skeleton class="h-4 flex-1" />
    {/each}
  </div>
  {#each Array(5) as _, _i (_i)}
    <div class="flex gap-4">
      {#each visibleFields.slice(0, 4) as __, _j (_j)}
        <Skeleton class="h-8 flex-1" />
      {/each}
    </div>
  {/each}
</div>
