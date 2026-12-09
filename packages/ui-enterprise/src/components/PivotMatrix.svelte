<script lang="ts">
  import { untrack } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight, Download } from '@lucide/svelte';
  import { buildXlsxBytes } from './export-binary.js';

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale?.startsWith('zh') ?? false);

  export interface PivotDimension {
    id: string;
    label: string;
    field: string;
  }

  export interface PivotMeasure {
    id: string;
    label: string;
    field: string;
    aggregation: 'sum' | 'avg' | 'count' | 'min' | 'max';
    format?: ((val: number) => string) | undefined;
  }

  export interface PivotMatrixProps {
    data?: Record<string, unknown>[] | undefined;
    rowDimensions?: PivotDimension[] | undefined;
    colDimensions?: PivotDimension[] | undefined;
    measures?: PivotMeasure[] | undefined;
    showRowTotals?: boolean | undefined;
    showColTotals?: boolean | undefined;
    heatmap?: boolean | undefined;
    title?: string | undefined;
    class?: string | undefined;
    virtualThreshold?: number | undefined;
    rowHeight?: number | undefined;
    viewportHeight?: number | undefined;
    enableExport?: boolean | undefined;
    exportFilename?: string | undefined;
    collapsibleSubtotals?: boolean | undefined;
    multiMeasure?: boolean | undefined;
    onCellClick?: ((params: { rowKey: string; colKey: string; value: number; records: Record<string, unknown>[] }) => void) | undefined;
  }

  const {
    data = [],
    rowDimensions: rowDimensionsProp,
    colDimensions: colDimensionsProp,
    measures: measuresProp,
    showRowTotals = true,
    showColTotals = true,
    heatmap = true,
    title: titleProp,
    class: className = '',
    virtualThreshold = 50,
    rowHeight = 36,
    viewportHeight = 360,
    enableExport = true,
    exportFilename = 'pivot-matrix',
    collapsibleSubtotals = true,
    multiMeasure = false,
    onCellClick = undefined
  }: PivotMatrixProps = $props();

  const rowDimensions = $derived<PivotDimension[]>(
    rowDimensionsProp ??
      (isZh
        ? [
            { id: 'region', label: '区域', field: 'region' },
            { id: 'dept', label: '部门', field: 'dept' },
          ]
        : [
            { id: 'region', label: 'Region', field: 'region' },
            { id: 'dept', label: 'Department', field: 'dept' },
          ]),
  );
  const colDimensions = $derived<PivotDimension[]>(
    colDimensionsProp ?? [{ id: 'quarter', label: isZh ? '季度' : 'Quarter', field: 'quarter' }],
  );
  const measures = $derived<PivotMeasure[]>(
    measuresProp ?? [{ id: 'revenue', label: isZh ? '销售额' : 'Revenue', field: 'revenue', aggregation: 'sum' }],
  );
  const title = $derived(titleProp ?? (isZh ? '多维交叉透视分析矩阵' : 'Multi-Dimensional Pivot Matrix'));

  let activeMeasureId = $state(untrack(() => measuresProp?.[0]?.id ?? 'revenue'));
  let showAllMeasures = $state(untrack(() => multiMeasure));
  let collapsedGroups = $state<Set<string>>(new Set());
  let sortKey = $state<string | null>(null);
  let sortDir = $state<'asc' | 'desc' | null>(null);
  let scrollTop = $state(0);

  const currentMeasure = $derived(
    measures.find((m) => m.id === activeMeasureId) ??
      measures[0] ?? {
        id: 'default',
        label: isZh ? '数值' : 'Value',
        field: 'value',
        aggregation: 'sum' as const,
      },
  );
  const displayedMeasures = $derived(
    showAllMeasures && measures.length > 1 ? measures : [currentMeasure],
  );

  function aggregateRecords(records: Record<string, unknown>[], field: string, agg: string): number {
    if (!records || records.length === 0) return 0;
    const values = records.map((r) => Number(r[field])).filter((v) => !isNaN(v));
    if (values.length === 0) return 0;
    if (agg === 'sum') return values.reduce((a, b) => a + b, 0);
    if (agg === 'avg') return values.reduce((a, b) => a + b, 0) / values.length;
    if (agg === 'count') return values.length;
    if (agg === 'min') return Math.min(...values);
    if (agg === 'max') return Math.max(...values);
    return 0;
  }

  const matrixComputation = $derived.by(() => {
    const rowMap = new Map<string, Record<string, unknown>[]>();
    const colSet = new Set<string>();

    for (const item of data) {
      const rowKey = rowDimensions.map((d) => String(item[d.field] ?? '—')).join(' / ');
      const colKey = colDimensions.map((d) => String(item[d.field] ?? '—')).join(' / ');

      colSet.add(colKey);
      const existing = rowMap.get(rowKey);
      if (existing) {
        existing.push(item);
      } else {
        rowMap.set(rowKey, [item]);
      }
    }

    const uniqueCols = Array.from(colSet).sort();
    const uniqueRows = Array.from(rowMap.keys()).sort();

    let maxVal = -Infinity;
    let minVal = Infinity;
    const grid: Record<string, Record<string, { val: number; records: Record<string, unknown>[]; measureVals: Record<string, number> }>> = {};
    const rowTotals: Record<string, number> = {};
    const rowMeasureTotals: Record<string, Record<string, number>> = {};
    const colTotals: Record<string, number> = {};
    const colMeasureTotals: Record<string, Record<string, number>> = {};

    for (const r of uniqueRows) {
      grid[r] = {};
      const allRowRecords = rowMap.get(r) ?? [];
      rowTotals[r] = aggregateRecords(allRowRecords, currentMeasure.field, currentMeasure.aggregation);
      rowMeasureTotals[r] = {};
      for (const m of displayedMeasures) {
        rowMeasureTotals[r][m.id] = aggregateRecords(allRowRecords, m.field, m.aggregation);
      }

      for (const c of uniqueCols) {
        const matching = allRowRecords.filter((item) => {
          const itemColKey = colDimensions.map((d) => String(item[d.field] ?? '—')).join(' / ');
          return itemColKey === c;
        });

        const cellVal = aggregateRecords(matching, currentMeasure.field, currentMeasure.aggregation);
        const measureVals: Record<string, number> = {};
        for (const m of displayedMeasures) {
          measureVals[m.id] = aggregateRecords(matching, m.field, m.aggregation);
        }
        grid[r][c] = { val: cellVal, records: matching, measureVals };

        if (cellVal > maxVal) maxVal = cellVal;
        if (cellVal < minVal) minVal = cellVal;
      }
    }

    for (const c of uniqueCols) {
      const allColRecords = data.filter((item) => {
        const itemColKey = colDimensions.map((d) => String(item[d.field] ?? '—')).join(' / ');
        return itemColKey === c;
      });
      colTotals[c] = aggregateRecords(allColRecords, currentMeasure.field, currentMeasure.aggregation);
      colMeasureTotals[c] = {};
      for (const m of displayedMeasures) {
        colMeasureTotals[c][m.id] = aggregateRecords(allColRecords, m.field, m.aggregation);
      }
    }

    const grandTotal = aggregateRecords(data, currentMeasure.field, currentMeasure.aggregation);
    const grandMeasureTotals: Record<string, number> = {};
    for (const m of displayedMeasures) {
      grandMeasureTotals[m.id] = aggregateRecords(data, m.field, m.aggregation);
    }

    // 多行维度时计算一级分组小计，支持展开与折叠。
    const hasSubtotals = collapsibleSubtotals && rowDimensions.length > 1;
    const groupMap = new Map<string, { label: string; rows: string[]; records: Record<string, unknown>[] }>();
    if (hasSubtotals && rowDimensions[0]) {
      const groupField = rowDimensions[0].field;
      for (const r of uniqueRows) {
        const recs = rowMap.get(r) ?? [];
        const gKey = String(recs[0]?.[groupField] ?? r.split(' / ')[0] ?? r);
        const entry = groupMap.get(gKey);
        if (entry) {
          entry.rows.push(r);
          entry.records.push(...recs);
        } else {
          groupMap.set(gKey, { label: gKey, rows: [r], records: [...recs] });
        }
      }
    }

    const groups = Array.from(groupMap.entries()).map(([key, entry]) => {
      const cols: Record<string, { val: number; records: Record<string, unknown>[]; measureVals: Record<string, number> }> = {};
      for (const c of uniqueCols) {
        const matching = entry.records.filter((item) => colDimensions.map((d) => String(item[d.field] ?? '—')).join(' / ') === c);
        const measureVals: Record<string, number> = {};
        for (const m of displayedMeasures) {
          measureVals[m.id] = aggregateRecords(matching, m.field, m.aggregation);
        }
        cols[c] = {
          val: aggregateRecords(matching, currentMeasure.field, currentMeasure.aggregation),
          records: matching,
          measureVals,
        };
      }
      const measureTotals: Record<string, number> = {};
      for (const m of displayedMeasures) {
        measureTotals[m.id] = aggregateRecords(entry.records, m.field, m.aggregation);
      }
      return {
        key,
        label: entry.label,
        rows: entry.rows,
        cols,
        rowTotal: aggregateRecords(entry.records, currentMeasure.field, currentMeasure.aggregation),
        measureTotals,
      };
    });

    return {
      rows: uniqueRows,
      cols: uniqueCols,
      grid,
      rowTotals,
      rowMeasureTotals,
      colTotals,
      colMeasureTotals,
      grandTotal,
      grandMeasureTotals,
      hasSubtotals: hasSubtotals && groups.length > 1,
      groups,
      maxVal: maxVal === -Infinity ? 0 : maxVal,
      minVal: minVal === Infinity ? 0 : minVal
    };
  });

  type MatrixRenderRow =
    | { kind: 'group'; key: string; label: string; childCount: number; cols: Record<string, { val: number; records: Record<string, unknown>[]; measureVals: Record<string, number> }>; rowTotal: number; measureTotals: Record<string, number> }
    | { kind: 'leaf'; key: string; indent: boolean };

  function compareRowKeys(a: string, b: string): number {
    if (!sortKey || !sortDir) return 0;
    const factor = sortDir === 'asc' ? 1 : -1;
    if (sortKey === '__row__') return a.localeCompare(b) * factor;
    if (sortKey === '__total__') {
      return ((matrixComputation.rowTotals[a] ?? 0) - (matrixComputation.rowTotals[b] ?? 0)) * factor;
    }
    const va = matrixComputation.grid[a]?.[sortKey]?.val ?? 0;
    const vb = matrixComputation.grid[b]?.[sortKey]?.val ?? 0;
    return (va - vb) * factor;
  }

  const visibleEntries = $derived.by<MatrixRenderRow[]>(() => {
    const activeSortKey = sortKey;
    const activeSortDir = sortDir;
    if (matrixComputation.hasSubtotals) {
      const groups = [...matrixComputation.groups];
      if (activeSortKey && activeSortDir) {
        groups.sort((a, b) => {
          const factor = activeSortDir === 'asc' ? 1 : -1;
          if (activeSortKey === '__row__') return a.label.localeCompare(b.label) * factor;
          if (activeSortKey === '__total__') return (a.rowTotal - b.rowTotal) * factor;
          return ((a.cols[activeSortKey]?.val ?? 0) - (b.cols[activeSortKey]?.val ?? 0)) * factor;
        });
      }
      const list: MatrixRenderRow[] = [];
      for (const g of groups) {
        list.push({
          kind: 'group',
          key: g.key,
          label: g.label,
          childCount: g.rows.length,
          cols: g.cols,
          rowTotal: g.rowTotal,
          measureTotals: g.measureTotals,
        });
        if (!collapsedGroups.has(g.key)) {
          const sortedLeaves = sortKey && sortDir ? [...g.rows].sort(compareRowKeys) : g.rows;
          for (const rk of sortedLeaves) {
            list.push({ kind: 'leaf', key: rk, indent: true });
          }
        }
      }
      return list;
    }
    const sortedRows = sortKey && sortDir ? [...matrixComputation.rows].sort(compareRowKeys) : matrixComputation.rows;
    return sortedRows.map((rk) => ({ kind: 'leaf' as const, key: rk, indent: false }));
  });

  // 超出阈值时启用虚拟行窗口，减少超大透视表的 DOM 节点开销。
  const isVirtualized = $derived(visibleEntries.length > virtualThreshold);
  const overscan = 6;
  const visibleSlice = $derived.by(() => {
    if (!isVirtualized) {
      return { items: visibleEntries, topPad: 0, bottomPad: 0 };
    }
    const safeRowHeight = Math.max(24, rowHeight);
    const startIdx = Math.max(0, Math.floor(scrollTop / safeRowHeight) - overscan);
    const visibleCount = Math.ceil(viewportHeight / safeRowHeight) + overscan * 2;
    const endIdx = Math.min(visibleEntries.length, startIdx + visibleCount);
    return {
      items: visibleEntries.slice(startIdx, endIdx),
      topPad: startIdx * safeRowHeight,
      bottomPad: Math.max(0, (visibleEntries.length - endIdx) * safeRowHeight),
    };
  });

  function toggleSort(key: string) {
    if (sortKey !== key) {
      sortKey = key;
      sortDir = 'desc';
    } else if (sortDir === 'desc') {
      sortDir = 'asc';
    } else {
      sortKey = null;
      sortDir = null;
    }
  }

  function toggleGroup(groupKey: string) {
    const next = new Set(collapsedGroups);
    if (next.has(groupKey)) next.delete(groupKey);
    else next.add(groupKey);
    collapsedGroups = next;
  }

  function formatMeasureValue(num: number, measure: PivotMeasure = currentMeasure): string {
    if (measure.format) return measure.format(num);
    return num.toLocaleString(i18n.locale, { maximumFractionDigits: 2 });
  }

  function triggerDownload(blob: Blob, filename: string) {
    if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }

  function buildExportRows(): (string | number)[][] {
    const headers: (string | number)[] = [rowDimensions.map((d) => d.label).join(' / ')];
    for (const c of matrixComputation.cols) {
      for (const m of displayedMeasures) {
        headers.push(displayedMeasures.length > 1 ? `${c} (${m.label})` : c);
      }
    }
    if (showRowTotals) {
      for (const m of displayedMeasures) {
        headers.push(displayedMeasures.length > 1 ? `${isZh ? '行汇总' : 'Row Total'} (${m.label})` : isZh ? '行汇总' : 'Row Total');
      }
    }
    const rows: (string | number)[][] = [headers];
    for (const entry of visibleEntries) {
      const r: (string | number)[] = [entry.kind === 'group' ? `${entry.label} (${isZh ? '小计' : 'Subtotal'})` : entry.key];
      for (const c of matrixComputation.cols) {
        for (const m of displayedMeasures) {
          const val = entry.kind === 'group'
            ? (entry.cols[c]?.measureVals[m.id] ?? 0)
            : (matrixComputation.grid[entry.key]?.[c]?.measureVals[m.id] ?? 0);
          r.push(val);
        }
      }
      if (showRowTotals) {
        for (const m of displayedMeasures) {
          const tVal = entry.kind === 'group'
            ? (entry.measureTotals[m.id] ?? 0)
            : (matrixComputation.rowMeasureTotals[entry.key]?.[m.id] ?? 0);
          r.push(tVal);
        }
      }
      rows.push(r);
    }
    return rows;
  }

  function exportCsv() {
    const csvCell = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + buildExportRows().map((row) => row.map(csvCell).join(',')).join('\r\n');
    triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${exportFilename}.csv`);
  }

  function exportXlsx() {
    const [headerRow = [], ...bodyRows] = buildExportRows();
    const bytes = buildXlsxBytes(headerRow.map(String), bodyRows, 'PivotMatrix');
    triggerDownload(
      new Blob([bytes.buffer as ArrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `${exportFilename}.xlsx`,
    );
  }

  function getHeatmapClass(val: number): string {
    if (!heatmap || matrixComputation.maxVal === matrixComputation.minVal) {
      return 'bg-card text-foreground';
    }
    const ratio = (val - matrixComputation.minVal) / (matrixComputation.maxVal - matrixComputation.minVal || 1);
    if (ratio > 0.75) return 'bg-primary/25 font-semibold text-foreground';
    if (ratio > 0.5) return 'bg-primary/15 text-foreground';
    if (ratio > 0.25) return 'bg-primary/10 text-foreground';
    return 'bg-card text-foreground';
  }
</script>

<div
  class="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground shadow-sm {className}"
  data-svadmin-component="PivotMatrix"
>
  <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
    <div class="flex items-center gap-2">
      <div class="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      </div>
      <div>
        <h3 class="text-sm font-medium text-foreground">{title}</h3>
        <p class="text-xs text-muted-foreground">
          {isZh ? '行' : 'Rows'}: {rowDimensions.map(d => d.label).join(' / ')} ✕ {isZh ? '列' : 'Cols'}: {colDimensions.map(d => d.label).join(' / ')}
        </p>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <div class="flex items-center gap-1.5 rounded-lg border border-border bg-muted/30 p-1">
        <span class="px-2 text-xs text-muted-foreground">{isZh ? '度量:' : 'Measure:'}</span>
        {#each measures as m (m.id)}
          <button
            type="button"
            class="rounded px-2.5 py-1 text-xs font-medium transition-colors {!showAllMeasures && activeMeasureId === m.id ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
            onclick={() => { showAllMeasures = false; activeMeasureId = m.id; }}
          >
            {m.label} ({m.aggregation.toUpperCase()})
          </button>
        {/each}
        {#if measures.length > 1}
          <button
            type="button"
            data-pivot-multi-measure
            class="rounded px-2 py-1 text-xs font-medium transition-colors {showAllMeasures ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
            onclick={() => { showAllMeasures = !showAllMeasures; }}
          >
            {isZh ? '全部度量' : 'All'}
          </button>
        {/if}
      </div>

      {#if enableExport}
        <div class="flex items-center gap-1">
          <button
            type="button"
            data-pivot-export="csv"
            class="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors"
            onclick={exportCsv}
          >
            <Download class="h-3 w-3" aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            data-pivot-export="xlsx"
            class="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors"
            onclick={exportXlsx}
          >
            <Download class="h-3 w-3" aria-hidden="true" />
            <span>XLSX</span>
          </button>
        </div>
      {/if}
    </div>
  </div>

  <div
    class="overflow-auto rounded-md border border-border"
    style={isVirtualized ? `max-height: ${viewportHeight}px;` : undefined}
    data-pivot-virtualized={isVirtualized ? 'true' : 'false'}
    onscroll={(e) => { scrollTop = e.currentTarget.scrollTop; }}
  >
    <table class="w-full border-collapse text-start text-xs">
      <thead class="sticky top-0 z-10 bg-muted/95 backdrop-blur-xs">
        <tr class="border-b border-border bg-muted/50 font-medium text-muted-foreground">
          <th class="p-2.5 border-e border-border">
            <button
              type="button"
              data-pivot-sort="__row__"
              class="inline-flex items-center gap-1 font-medium text-foreground hover:text-primary"
              onclick={() => toggleSort('__row__')}
            >
              <span>{rowDimensions.map((d) => d.label).join(' / ')}</span>
              {#if sortKey === '__row__' && sortDir === 'asc'}
                <ArrowUp class="h-3 w-3" aria-hidden="true" />
              {:else if sortKey === '__row__' && sortDir === 'desc'}
                <ArrowDown class="h-3 w-3" aria-hidden="true" />
              {:else}
                <ArrowUpDown class="h-3 w-3 opacity-50" aria-hidden="true" />
              {/if}
            </button>
          </th>
          {#each matrixComputation.cols as colHeader (colHeader)}
            {#each displayedMeasures as m (m.id)}
              <th class="p-2.5 text-end border-e border-border min-w-[90px]">
                <button
                  type="button"
                  data-pivot-sort={colHeader}
                  class="inline-flex items-center justify-end gap-1 font-medium text-foreground hover:text-primary"
                  onclick={() => toggleSort(colHeader)}
                >
                  <span>{displayedMeasures.length > 1 ? `${colHeader} · ${m.label}` : colHeader}</span>
                  {#if sortKey === colHeader && sortDir === 'asc'}
                    <ArrowUp class="h-3 w-3" aria-hidden="true" />
                  {:else if sortKey === colHeader && sortDir === 'desc'}
                    <ArrowDown class="h-3 w-3" aria-hidden="true" />
                  {:else}
                    <ArrowUpDown class="h-3 w-3 opacity-50" aria-hidden="true" />
                  {/if}
                </button>
              </th>
            {/each}
          {/each}
          {#if showRowTotals}
            {#each displayedMeasures as m (m.id)}
              <th class="p-2.5 text-end font-semibold text-foreground bg-muted/80 min-w-[90px]">
                <button
                  type="button"
                  data-pivot-sort="__total__"
                  class="inline-flex items-center justify-end gap-1 font-semibold text-foreground hover:text-primary"
                  onclick={() => toggleSort('__total__')}
                >
                  <span>{displayedMeasures.length > 1 ? `${isZh ? '行汇总' : 'Row Total'} · ${m.label}` : isZh ? '行汇总' : 'Row Total'}</span>
                  {#if sortKey === '__total__' && sortDir === 'asc'}
                    <ArrowUp class="h-3 w-3" aria-hidden="true" />
                  {:else if sortKey === '__total__' && sortDir === 'desc'}
                    <ArrowDown class="h-3 w-3" aria-hidden="true" />
                  {:else}
                    <ArrowUpDown class="h-3 w-3 opacity-50" aria-hidden="true" />
                  {/if}
                </button>
              </th>
            {/each}
          {/if}
        </tr>
      </thead>
      <tbody class="divide-y divide-border tabular-nums">
        {#if visibleEntries.length === 0}
          <tr>
            <td
              colspan={matrixComputation.cols.length * displayedMeasures.length + (showRowTotals ? displayedMeasures.length + 1 : 1)}
              class="p-6 text-center text-muted-foreground"
            >
              {isZh ? '暂无透视数据' : 'No pivot data'}
            </td>
          </tr>
        {:else}
          {#if visibleSlice.topPad > 0}
            <tr aria-hidden="true" style={`height: ${visibleSlice.topPad}px;`}>
              <td colspan={matrixComputation.cols.length * displayedMeasures.length + (showRowTotals ? displayedMeasures.length + 1 : 1)}></td>
            </tr>
          {/if}
          {#each visibleSlice.items as entry (entry.kind + ':' + entry.key)}
            {#if entry.kind === 'group'}
              {@const isCollapsed = collapsedGroups.has(entry.key)}
              <tr class="bg-muted/35 font-semibold hover:bg-muted/50 transition-colors" data-pivot-group={entry.key}>
                <td class="p-2.5 font-semibold text-foreground border-e border-border">
                  <button
                    type="button"
                    data-pivot-toggle-group={entry.key}
                    aria-expanded={!isCollapsed}
                    class="inline-flex items-center gap-1.5 text-start hover:text-primary"
                    onclick={() => toggleGroup(entry.key)}
                  >
                    {#if isCollapsed}
                      <ChevronRight class="h-3.5 w-3.5" aria-hidden="true" />
                    {:else}
                      <ChevronDown class="h-3.5 w-3.5" aria-hidden="true" />
                    {/if}
                    <span>{entry.label}</span>
                    <span class="text-[10px] font-normal text-muted-foreground tabular-nums">({entry.childCount})</span>
                  </button>
                </td>
                {#each matrixComputation.cols as colKey (colKey)}
                  {@const cellData = entry.cols[colKey] ?? { val: 0, records: [], measureVals: {} }}
                  {#each displayedMeasures as m (m.id)}
                    {@const mVal = cellData.measureVals[m.id] ?? cellData.val}
                    <td
                      class="p-2.5 text-end border-e border-border cursor-pointer tabular-nums"
                      onclick={() => onCellClick?.({ rowKey: entry.key, colKey, value: mVal, records: cellData.records })}
                    >
                      {formatMeasureValue(mVal, m)}
                    </td>
                  {/each}
                {/each}
                {#if showRowTotals}
                  {#each displayedMeasures as m (m.id)}
                    <td class="p-2.5 text-end font-semibold text-foreground bg-muted/40 tabular-nums">
                      {formatMeasureValue(entry.measureTotals[m.id] ?? entry.rowTotal, m)}
                    </td>
                  {/each}
                {/if}
              </tr>
            {:else}
              <tr class="hover:bg-muted/40 transition-colors" data-pivot-row={entry.key}>
                <td class="p-2.5 font-medium text-foreground border-e border-border bg-muted/10 {entry.indent ? 'ps-6' : ''}">
                  {entry.key}
                </td>
                {#each matrixComputation.cols as colKey (colKey)}
                  {@const cellData = matrixComputation.grid[entry.key]?.[colKey] ?? { val: 0, records: [], measureVals: {} }}
                  {#each displayedMeasures as m (m.id)}
                    {@const mVal = cellData.measureVals[m.id] ?? cellData.val}
                    <td
                      class="p-2.5 text-end border-e border-border transition-colors cursor-pointer tabular-nums {getHeatmapClass(mVal)}"
                      onclick={() => onCellClick?.({ rowKey: entry.key, colKey, value: mVal, records: cellData.records })}
                    >
                      {formatMeasureValue(mVal, m)}
                    </td>
                  {/each}
                {/each}
                {#if showRowTotals}
                  {#each displayedMeasures as m (m.id)}
                    <td class="p-2.5 text-end font-semibold text-foreground bg-muted/30 tabular-nums">
                      {formatMeasureValue(matrixComputation.rowMeasureTotals[entry.key]?.[m.id] ?? matrixComputation.rowTotals[entry.key] ?? 0, m)}
                    </td>
                  {/each}
                {/if}
              </tr>
            {/if}
          {/each}
          {#if visibleSlice.bottomPad > 0}
            <tr aria-hidden="true" style={`height: ${visibleSlice.bottomPad}px;`}>
              <td colspan={matrixComputation.cols.length * displayedMeasures.length + (showRowTotals ? displayedMeasures.length + 1 : 1)}></td>
            </tr>
          {/if}
        {/if}
      </tbody>
      {#if showColTotals && matrixComputation.rows.length > 0}
        <tfoot class="tabular-nums">
          <tr class="border-t-2 border-border bg-muted/60 font-semibold text-foreground">
            <td class="p-2.5 border-e border-border">{isZh ? '列汇总' : 'Col Total'}</td>
            {#each matrixComputation.cols as colKey (colKey)}
              {#each displayedMeasures as m (m.id)}
                <td class="p-2.5 text-end border-e border-border tabular-nums">
                  {formatMeasureValue(matrixComputation.colMeasureTotals[colKey]?.[m.id] ?? matrixComputation.colTotals[colKey] ?? 0, m)}
                </td>
              {/each}
            {/each}
            {#if showRowTotals}
              {#each displayedMeasures as m (m.id)}
                <td class="p-2.5 text-end text-primary font-bold bg-primary/10 tabular-nums">
                  {formatMeasureValue(matrixComputation.grandMeasureTotals[m.id] ?? matrixComputation.grandTotal, m)}
                </td>
              {/each}
            {/if}
          </tr>
        </tfoot>
      {/if}
    </table>
  </div>
</div>
