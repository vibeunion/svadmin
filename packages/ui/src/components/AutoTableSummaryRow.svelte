<script lang="ts">
  import * as Table from './ui/table/index.js';
  import type { AutoTableSummaryColumn } from './auto-table-request.js';

  let {
    columnIds,
    summaryColumns,
    rows,
  }: {
    columnIds: readonly string[];
    summaryColumns: readonly AutoTableSummaryColumn[];
    rows: Record<string, unknown>[];
  } = $props();

  const summaryMap = $derived(new Map(summaryColumns.map((col) => [col.key, col])));
</script>

<Table.Footer class="bg-muted/30 font-medium" data-svadmin-summary-columns>
  <Table.Row>
    {#each columnIds as colId, idx (`${colId}-${idx}`)}
      {@const def = summaryMap.get(colId)}
      <Table.Cell
        data-summary-col={colId}
        class={def?.align === 'right' ? 'text-right tabular-nums' : def?.align === 'center' ? 'text-center tabular-nums' : 'tabular-nums'}
      >
        {#if def}
          {def.render(rows)}
        {:else if idx === 0}
          <span class="text-xs text-muted-foreground">Total</span>
        {/if}
      </Table.Cell>
    {/each}
  </Table.Row>
</Table.Footer>
