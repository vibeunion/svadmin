<script lang="ts">
  import type { Column, TableFeatures } from '@tanstack/table-core';
  import { column_getSize } from '@tanstack/table-core/static-functions';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Table from './ui/table/index.js';
  import type { AutoTableSummaryColumn } from './auto-table-request.js';
  import { columnStickyStyle, stickyEdgeAttr, stickySide } from './auto-table-helpers.js';
  import type { TableRecord } from './table-contract.js';

  let {
    columnIds,
    leafColumns = [],
    stickyEdgeIds = {},
    resizableColumns = false,
    hasColumnGroups = false,
    summaryColumns,
    rows,
    fixed,
  }: {
    columnIds: readonly string[];
    leafColumns?: readonly Column<TableFeatures, TableRecord, unknown>[];
    stickyEdgeIds?: { left?: string | undefined; right?: string | undefined };
    resizableColumns?: boolean;
    hasColumnGroups?: boolean;
    summaryColumns: readonly AutoTableSummaryColumn[];
    rows: Record<string, unknown>[];
    fixed?: boolean | 'top' | 'bottom' | undefined;
  } = $props();
  const resolvedFixed = $derived(fixed === true ? 'bottom' : fixed || undefined);

  const i18n = useTranslation();
  const totalLabel = $derived.by(() => {
    const translated = i18n.t('table.total');
    if (translated !== 'table.total') return translated;
    return i18n.locale.toLowerCase().startsWith('zh') ? '总计' : 'Total';
  });

  const summaryMap = $derived(new Map(summaryColumns.map((col) => [col.key, col])));
  const leafMap = $derived(new Map(leafColumns.map((col) => [col.id, col])));

  interface SummaryRenderCell {
    key: string;
    colId: string;
    def: AutoTableSummaryColumn | undefined;
    colSpan: number;
    isLabelCell: boolean;
    sticky: 'left' | 'right' | false;
    stickyEdge: 'left' | 'right' | undefined;
    stickyStyle: string | undefined;
  }

  const cells = $derived.by((): SummaryRenderCell[] => {
    const result: SummaryRenderCell[] = [];
    let labelAssigned = false;
    let i = 0;
    while (i < columnIds.length) {
      const colId = columnIds[i];
      if (!colId) { i += 1; continue; }
      const col = leafMap.get(colId);
      const sticky = col ? stickySide(col) : false;
      const stickyEdge = col ? stickyEdgeAttr(col, stickyEdgeIds) : undefined;
      const stickyStyle = col ? columnStickyStyle(col, resizableColumns ? column_getSize(col) : undefined) : undefined;
      const def = summaryMap.get(colId);

      if (def) {
        const span = def.colSpan && def.colSpan > 1 ? Math.min(def.colSpan, columnIds.length - i) : 1;
        result.push({ key: `${colId}-${i}`, colId, def, colSpan: span, isLabelCell: false, sticky, stickyEdge, stickyStyle });
        labelAssigned = true;
        i += span;
        continue;
      }

      if (!labelAssigned && !sticky && (hasColumnGroups || colId.startsWith('_'))) {
        let span = 1;
        while (i + span < columnIds.length) {
          const nextId = columnIds[i + span];
          if (!nextId || summaryMap.has(nextId)) break;
          const nextCol = leafMap.get(nextId);
          if (nextCol && stickySide(nextCol)) break;
          span += 1;
        }
        result.push({ key: `${colId}-${i}`, colId, def: undefined, colSpan: span, isLabelCell: true, sticky, stickyEdge, stickyStyle });
        labelAssigned = true;
        i += span;
        continue;
      }

      const showLabelHere = !labelAssigned && !colId.startsWith('_');
      if (showLabelHere) labelAssigned = true;
      result.push({ key: `${colId}-${i}`, colId, def: undefined, colSpan: 1, isLabelCell: showLabelHere, sticky, stickyEdge, stickyStyle });
      i += 1;
    }
    if (!labelAssigned && result.length > 0 && !result[0]?.def && result[0]) {
      result[0] = { ...result[0], isLabelCell: true };
    }
    return result;
  });
</script>

<Table.Footer
  class={['bg-muted/30 font-medium', resolvedFixed === 'bottom' ? 'sticky bottom-0 z-20 bg-muted shadow-2xs' : resolvedFixed === 'top' ? 'sticky top-0 z-19 bg-muted shadow-2xs' : ''].filter(Boolean).join(' ')}
  data-svadmin-summary-columns
  data-summary-fixed={resolvedFixed}
>
  <Table.Row>
    {#each cells as cell (cell.key)}
      <Table.Cell
        data-summary-col={cell.colId}
        colspan={cell.colSpan > 1 ? cell.colSpan : undefined}
        sticky={cell.sticky}
        data-sticky-edge={cell.stickyEdge}
        style={cell.stickyStyle}
        class={[
          cell.def?.align === 'right' ? 'text-right tabular-nums' : cell.def?.align === 'center' ? 'text-center tabular-nums' : 'tabular-nums',
          cell.sticky ? 'z-10' : '',
        ].filter(Boolean).join(' ')}
      >
        {#if cell.def}
          {cell.def.render(rows)}
        {:else if cell.isLabelCell}
          <span class="text-xs text-muted-foreground">{totalLabel}</span>
        {/if}
      </Table.Cell>
    {/each}
  </Table.Row>
</Table.Footer>
