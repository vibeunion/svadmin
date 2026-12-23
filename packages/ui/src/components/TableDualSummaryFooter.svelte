<script lang="ts">
  import type { Column, TableFeatures } from '@tanstack/table-core';
  import { column_getSize } from '@tanstack/table-core/static-functions';
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Table from './ui/table/index.js';
  import type { AutoTableSummaryColumn } from './auto-table-request.js';
  import { columnStickyStyle, stickyEdgeAttr, stickySide } from './auto-table-helpers.js';
  import type { TableRecord } from './table-contract.js';
  import { joinSemanticClasses } from '../semantic-anatomy.js';

  type SummaryRecord = Readonly<Record<string, string | number>>;

  interface Props {
    columnIds: readonly string[];
    leafColumns?: readonly Column<TableFeatures, TableRecord, unknown>[];
    stickyEdgeIds?: { left?: string | undefined; right?: string | undefined };
    resizableColumns?: boolean;
    hasColumnGroups?: boolean;
    summaryColumns?: readonly AutoTableSummaryColumn[] | undefined;
    rows?: Record<string, unknown>[] | undefined;
    fixed?: boolean | 'top' | 'bottom' | undefined;
    pageSummaryRow?: Snippet<[{ data: Record<string, unknown>[]; rows: Record<string, unknown>[]; total: number; visibleColumnsCount: number }]> | SummaryRecord | undefined;
    pageSummaryLabel?: string | undefined;
    total?: number | undefined;
    serverSummaryRow?: SummaryRecord | undefined;
    serverSummaryLabel?: string | undefined;
    footerClass?: string | undefined;
    footerStyle?: string | undefined;
  }

  let {
    columnIds,
    leafColumns = [],
    stickyEdgeIds = {},
    resizableColumns = false,
    hasColumnGroups = false,
    summaryColumns,
    rows = [],
    fixed,
    pageSummaryRow,
    pageSummaryLabel,
    total = 0,
    serverSummaryRow,
    serverSummaryLabel,
    footerClass,
    footerStyle,
  }: Props = $props();

  const resolvedFixed = $derived(fixed === true ? 'bottom' : fixed || undefined);
  const i18n = useTranslation();
  const isZh = $derived((i18n.locale ?? '').toLowerCase().startsWith('zh'));
  const totalLabel = $derived.by(() => {
    const translated = i18n.t('table.total');
    if (translated && translated !== 'table.total') return translated;
    return isZh ? '总计' : 'Total';
  });
  const resolvedPageLabel = $derived(pageSummaryLabel ?? (isZh ? '本页小计' : 'Page Total'));
  const resolvedServerLabel = $derived(serverSummaryLabel ?? totalLabel);

  const summaryMap = $derived(new Map((summaryColumns ?? []).map((col) => [col.key, col])));
  const leafMap = $derived(new Map(leafColumns.map((col) => [col.id, col])));

  interface SummaryCell {
    key: string;
    colId: string;
    def: AutoTableSummaryColumn | undefined;
    colSpan: number;
    isLabelCell: boolean;
    sticky: 'left' | 'right' | false;
    stickyEdge: 'left' | 'right' | undefined;
    stickyStyle: string | undefined;
  }

  const computedCells = $derived.by((): SummaryCell[] => {
    if (!summaryColumns || summaryColumns.length === 0) return [];
    const result: SummaryCell[] = [];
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
      const showLabelHere = !labelAssigned && !startsWithControl(colId);
      if (showLabelHere) labelAssigned = true;
      result.push({ key: `${colId}-${i}`, colId, def: undefined, colSpan: 1, isLabelCell: showLabelHere, sticky, stickyEdge, stickyStyle });
      i += 1;
    }
    if (!labelAssigned && result.length > 0 && !result[0]?.def && result[0]) {
      result[0] = { ...result[0], isLabelCell: true };
    }
    return result;
  });

  const serverCells = $derived.by((): SummaryCell[] => {
    if (!serverSummaryRow) return [];
    const result: SummaryCell[] = [];
    let labelAssigned = false;
    for (let i = 0; i < columnIds.length; i += 1) {
      const colId = columnIds[i];
      if (!colId) continue;
      const col = leafMap.get(colId);
      const sticky = col ? stickySide(col) : false;
      const stickyEdge = col ? stickyEdgeAttr(col, stickyEdgeIds) : undefined;
      const stickyStyle = col ? columnStickyStyle(col, resizableColumns ? column_getSize(col) : undefined) : undefined;
      if (!labelAssigned && !sticky) {
        labelAssigned = true;
        result.push({ key: `server-label-${colId}`, colId, def: undefined, colSpan: 1, isLabelCell: true, sticky, stickyEdge, stickyStyle });
        continue;
      }
      if (!Object.prototype.hasOwnProperty.call(serverSummaryRow, colId)) continue;
      result.push({ key: `server-${colId}-${i}`, colId, def: undefined, colSpan: 1, isLabelCell: false, sticky, stickyEdge, stickyStyle });
    }
    if (!labelAssigned && result.length > 0 && result[0]) result[0] = { ...result[0], isLabelCell: true };
    return result;
  });

  function startsWithControl(id: string): boolean {
    return id.startsWith('_');
  }

  const pageRecord = $derived(
    pageSummaryRow && typeof pageSummaryRow !== 'function' ? pageSummaryRow : undefined,
  );
  const pageSnippet = $derived(
    pageSummaryRow && typeof pageSummaryRow === 'function' ? pageSummaryRow : undefined,
  );
  const hasPageSummary = $derived(
    Boolean(pageSummaryRow) || Boolean(summaryColumns && summaryColumns.length > 0),
  );
  const hasServerSummary = $derived(Boolean(serverSummaryRow && Object.keys(serverSummaryRow).length > 0));
  const footerBase = $derived(
    [
      'bg-muted/30 font-medium',
      resolvedFixed === 'bottom' ? 'sticky bottom-0 z-20 bg-muted shadow-2xs' : '',
      resolvedFixed === 'top' ? 'sticky top-0 z-19 bg-muted shadow-2xs' : '',
    ].filter(Boolean).join(' '),
  );
  const cellAlignClass = (align: string | undefined) =>
    align === 'right' ? 'text-right tabular-nums' : align === 'center' ? 'text-center tabular-nums' : 'tabular-nums';
</script>

<Table.Footer
  class={joinSemanticClasses(footerBase, footerClass)}
  style={footerStyle}
  data-svadmin-dual-summary
  data-svadmin-summary-columns
  data-summary-fixed={resolvedFixed}
>
  {#if hasPageSummary}
    <Table.Row data-svadmin-page-summary data-summary-row="page">
      {#if pageSnippet}
        <Table.Cell colspan={Math.max(1, columnIds.length)} class="tabular-nums">
          {@render pageSnippet({ data: rows, rows, total, visibleColumnsCount: columnIds.length })}
        </Table.Cell>
      {:else if summaryColumns && summaryColumns.length > 0}
        {#each computedCells as cell (cell.key)}
          <Table.Cell
            data-summary-col={cell.colId}
            colspan={cell.colSpan > 1 ? cell.colSpan : undefined}
            sticky={cell.sticky}
            data-sticky-edge={cell.stickyEdge}
            style={cell.stickyStyle}
            class={joinSemanticClasses(cellAlignClass(cell.def?.align), cell.sticky ? 'z-10' : '')}
          >
            {#if cell.def}
              {cell.def.render(rows)}
            {:else if cell.isLabelCell}
              <span class="text-xs text-muted-foreground">{resolvedPageLabel}</span>
            {/if}
          </Table.Cell>
        {/each}
      {:else if pageRecord}
        {#each columnIds as colId, index (colId)}
          <Table.Cell
            data-summary-col={colId}
            class={cellAlignClass('right')}
          >
            {#if index === 0}
              <span class="text-xs text-muted-foreground">{resolvedPageLabel}</span>
            {:else if Object.prototype.hasOwnProperty.call(pageRecord, colId)}
              {pageRecord[colId]}
            {/if}
          </Table.Cell>
        {/each}
      {/if}
    </Table.Row>
  {/if}

  {#if hasServerSummary && serverSummaryRow}
    <Table.Row
      data-svadmin-server-summary
      data-summary-row="server"
      class="border-t border-border/60 bg-muted font-semibold"
    >
      {#each serverCells as cell (cell.key)}
        <Table.Cell
          data-summary-col={cell.colId}
          data-server-summary-cell={cell.colId}
          sticky={cell.sticky}
          data-sticky-edge={cell.stickyEdge}
          style={cell.stickyStyle}
          class={joinSemanticClasses(
            cell.isLabelCell ? '' : 'text-right tabular-nums',
            cell.sticky ? 'z-10' : '',
          )}
        >
          {#if cell.isLabelCell}
            <span class="inline-flex items-baseline gap-1.5">
              <span class="text-xs font-medium text-muted-foreground">{resolvedServerLabel}</span>
              {#if Object.prototype.hasOwnProperty.call(serverSummaryRow, cell.colId)}
                <span class="tabular-nums">{serverSummaryRow[cell.colId]}</span>
              {/if}
            </span>
          {:else}
            {serverSummaryRow[cell.colId]}
          {/if}
        </Table.Cell>
      {/each}
    </Table.Row>
  {/if}
</Table.Footer>
