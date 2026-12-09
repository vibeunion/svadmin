import type { PivotAggregation, PivotResult } from '@svadmin/core/pivot';

export interface MultiPivotMeasure {
  key: string;
  label: string;
  aggregator: PivotAggregation;
}

export interface MultiPivotRow {
  kind: 'group' | 'leaf';
  key: string;
  groupKey: string;
  label: string;
  childCount: number;
  cells: Record<string, Record<string, number>>;
  totals: Record<string, number>;
}

export interface MultiPivotModel {
  columns: string[];
  measures: MultiPivotMeasure[];
  groups: Array<{
    groupRow: MultiPivotRow;
    leaves: MultiPivotRow[];
  }>;
  colTotals: Record<string, Record<string, number>>;
  grandTotals: Record<string, number>;
}

function aggNumbers(nums: number[], fn: PivotAggregation): number {
  if (nums.length === 0) return 0;
  if (fn === 'count') return nums.length;
  if (fn === 'min') return Math.min(...nums);
  if (fn === 'max') return Math.max(...nums);
  const sum = nums.reduce((acc, v) => acc + v, 0);
  return fn === 'avg' ? sum / nums.length : sum;
}

export function buildMultiPivotModel(
  data: Record<string, unknown>[],
  rowFields: string[],
  columnField: string,
  measures: MultiPivotMeasure[],
): MultiPivotModel {
  const safeRowFields = rowFields.length > 0 ? rowFields : ['row'];
  const colSet = new Set<string>();
  const groupBuckets = new Map<string, Map<string, Record<string, unknown>[]>>();

  for (const item of data) {
    const colKey = String(item[columnField] ?? '—');
    colSet.add(colKey);
    const groupKey = String(item[safeRowFields[0] ?? 'row'] ?? '—');
    const leafKey = safeRowFields.map((f) => String(item[f] ?? '—')).join(' / ');
    let groupMap = groupBuckets.get(groupKey);
    if (!groupMap) {
      groupMap = new Map<string, Record<string, unknown>[]>();
      groupBuckets.set(groupKey, groupMap);
    }
    const leafList = groupMap.get(leafKey);
    if (leafList) leafList.push(item);
    else groupMap.set(leafKey, [item]);
  }

  const columns = Array.from(colSet).sort();

  const summarize = (records: Record<string, unknown>[]) => {
    const cells: Record<string, Record<string, number>> = {};
    for (const c of columns) {
      const colRecords = records.filter((r) => String(r[columnField] ?? '—') === c);
      const cellMap: Record<string, number> = {};
      for (const m of measures) {
        const nums = colRecords.map((r) => Number(r[m.key])).filter((v) => Number.isFinite(v));
        cellMap[m.key] = aggNumbers(nums, m.aggregator);
      }
      cells[c] = cellMap;
    }
    const totals: Record<string, number> = {};
    for (const m of measures) {
      const nums = records.map((r) => Number(r[m.key])).filter((v) => Number.isFinite(v));
      totals[m.key] = aggNumbers(nums, m.aggregator);
    }
    return { cells, totals };
  };

  const groups: MultiPivotModel['groups'] = [];
  for (const [groupKey, leafMap] of Array.from(groupBuckets.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
    const groupRecords: Record<string, unknown>[] = [];
    const leaves: MultiPivotRow[] = [];
    for (const [leafKey, recs] of Array.from(leafMap.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
      groupRecords.push(...recs);
      const summary = summarize(recs);
      leaves.push({
        kind: 'leaf',
        key: `leaf:${leafKey}`,
        groupKey,
        label: leafKey,
        childCount: 0,
        cells: summary.cells,
        totals: summary.totals,
      });
    }
    const gSummary = summarize(groupRecords);
    groups.push({
      groupRow: {
        kind: 'group',
        key: `group:${groupKey}`,
        groupKey,
        label: groupKey,
        childCount: leaves.length,
        cells: gSummary.cells,
        totals: gSummary.totals,
      },
      leaves,
    });
  }

  const colTotals: Record<string, Record<string, number>> = {};
  for (const c of columns) {
    const colRecords = data.filter((r) => String(r[columnField] ?? '—') === c);
    const cellMap: Record<string, number> = {};
    for (const m of measures) {
      const nums = colRecords.map((r) => Number(r[m.key])).filter((v) => Number.isFinite(v));
      cellMap[m.key] = aggNumbers(nums, m.aggregator);
    }
    colTotals[c] = cellMap;
  }

  const grandTotals: Record<string, number> = {};
  for (const m of measures) {
    const nums = data.map((r) => Number(r[m.key])).filter((v) => Number.isFinite(v));
    grandTotals[m.key] = aggNumbers(nums, m.aggregator);
  }

  return { columns, measures, groups, colTotals, grandTotals };
}

export function buildSinglePivotExportRows(
  pivot: PivotResult,
  rows: PivotResult['rows'],
  rowHeader: string,
  totalHeader: string,
): (string | number)[][] {
  const header: (string | number)[] = [rowHeader, ...pivot.columns.map((c) => c.label), totalHeader];
  const out: (string | number)[][] = [header];
  for (const row of rows) {
    const r: (string | number)[] = [row.label];
    for (const col of pivot.columns) {
      const val = pivot.cells.get(row.key)?.get(col.key);
      r.push(typeof val === 'number' ? val : '');
    }
    const rt = pivot.rowTotals.get(row.key);
    r.push(typeof rt === 'number' ? rt : '');
    out.push(r);
  }
  return out;
}
