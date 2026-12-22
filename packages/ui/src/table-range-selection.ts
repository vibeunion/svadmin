/**
 * Spreadsheet Rectangular Cell Range Selection, Live Aggregations & Clipboard Serializer
 * (`@svadmin/ui` — Horizon-7 `h7-6`).
 *
 * Powers `<AutoTable cellRangeSelection>` drag/Shift rectangular selection, live status-bar
 * numeric aggregations (Count / Numeric Count / Sum / Avg / Min / Max without IEEE-754 drift),
 * and header-aware TSV / Markdown clipboard serialization.
 */

import type { GridCellRange } from './virtual-window.js';

export interface NormalizedTableCellRange {
  readonly startRow: number;
  readonly endRow: number;
  readonly startCol: number;
  readonly endCol: number;
  readonly rowCount: number;
  readonly colCount: number;
  readonly cellCount: number;
}

export function normalizeTableCellRange(
  range: GridCellRange,
  maxRows?: number,
  maxCols?: number,
): NormalizedTableCellRange {
  const rowCap = maxRows !== undefined ? Math.max(0, maxRows - 1) : Number.MAX_SAFE_INTEGER;
  const colCap = maxCols !== undefined ? Math.max(0, maxCols - 1) : Number.MAX_SAFE_INTEGER;
  const r1 = Math.max(0, Math.min(range.anchor.rowIndex, rowCap));
  const r2 = Math.max(0, Math.min(range.focus.rowIndex, rowCap));
  const c1 = Math.max(0, Math.min(range.anchor.colIndex, colCap));
  const c2 = Math.max(0, Math.min(range.focus.colIndex, colCap));
  const startRow = Math.min(r1, r2);
  const endRow = Math.max(r1, r2);
  const startCol = Math.min(c1, c2);
  const endCol = Math.max(c1, c2);
  const rowCount = endRow - startRow + 1;
  const colCount = endCol - startCol + 1;
  return {
    startRow,
    endRow,
    startCol,
    endCol,
    rowCount,
    colCount,
    cellCount: rowCount * colCount,
  };
}

export interface TableRangeAggregationSummary {
  readonly cellCount: number;
  readonly nonEmptyCount: number;
  readonly numericCount: number;
  readonly sum: number | null;
  readonly avg: number | null;
  readonly min: number | null;
  readonly max: number | null;
}

function parseFiniteCellNumber(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/^[$¥€£]\s*/u, '').replace(/,/gu, '');
    if (!cleaned || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/u.test(cleaned)) return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function roundCleanFloat(value: number): number {
  return Number(value.toPrecision(12));
}

export function computeTableRangeAggregations(
  records: readonly Record<string, unknown>[],
  columnIds: readonly string[],
  range: GridCellRange | null | undefined,
): TableRangeAggregationSummary | null {
  if (!range || records.length === 0 || columnIds.length === 0) return null;
  const norm = normalizeTableCellRange(range, records.length, columnIds.length);
  let nonEmptyCount = 0;
  let numericCount = 0;
  let sum = 0;
  let compensation = 0;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;

  for (let r = norm.startRow; r <= norm.endRow; r += 1) {
    const record = records[r];
    if (!record) continue;
    for (let c = norm.startCol; c <= norm.endCol; c += 1) {
      const colId = columnIds[c];
      if (!colId) continue;
      const val = record[colId];
      if (val !== null && val !== undefined && String(val).trim() !== '') {
        nonEmptyCount += 1;
      }
      const num = parseFiniteCellNumber(val);
      if (num !== null) {
        numericCount += 1;
        // Kahan summation to suppress binary floating-point drift on decimal columns
        const y = num - compensation;
        const t = sum + y;
        compensation = t - sum - y;
        sum = t;
        if (num < min) min = num;
        if (num > max) max = num;
      }
    }
  }

  return {
    cellCount: norm.cellCount,
    nonEmptyCount,
    numericCount,
    sum: numericCount > 0 ? roundCleanFloat(sum) : null,
    avg: numericCount > 0 ? roundCleanFloat(sum / numericCount) : null,
    min: numericCount > 0 ? min : null,
    max: numericCount > 0 ? max : null,
  };
}

export interface TableRangeColumnMeta {
  readonly id: string;
  readonly label?: string | undefined;
}

export interface SerializeTableRangeOptions {
  readonly format?: 'tsv' | 'markdown' | undefined;
  readonly includeHeaders?: boolean | undefined;
}

function escapeTsvCell(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  return String(raw).replace(/\r?\n|\t/gu, ' ').trim();
}

function escapeMarkdownCell(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  return String(raw).replace(/\r?\n/gu, ' ').replace(/\|/gu, '\\|').trim();
}

export function serializeTableRangeClipboard(
  records: readonly Record<string, unknown>[],
  columns: readonly TableRangeColumnMeta[],
  range: GridCellRange,
  options?: SerializeTableRangeOptions,
): string {
  if (records.length === 0 || columns.length === 0) return '';
  const norm = normalizeTableCellRange(range, records.length, columns.length);
  const format = options?.format ?? 'tsv';
  const includeHeaders = options?.includeHeaders ?? (format === 'markdown');
  const slicedCols = columns.slice(norm.startCol, norm.endCol + 1);

  if (format === 'markdown') {
    const headerRow = `| ${slicedCols.map((c) => escapeMarkdownCell(c.label ?? c.id)).join(' | ')} |`;
    const dividerRow = `| ${slicedCols.map(() => '---').join(' | ')} |`;
    const bodyRows: string[] = [];
    for (let r = norm.startRow; r <= norm.endRow; r += 1) {
      const rec = records[r] ?? {};
      bodyRows.push(`| ${slicedCols.map((c) => escapeMarkdownCell(rec[c.id])).join(' | ')} |`);
    }
    return [headerRow, dividerRow, ...bodyRows].join('\n');
  }

  const lines: string[] = [];
  if (includeHeaders) {
    lines.push(slicedCols.map((c) => escapeTsvCell(c.label ?? c.id)).join('\t'));
  }
  for (let r = norm.startRow; r <= norm.endRow; r += 1) {
    const rec = records[r] ?? {};
    lines.push(slicedCols.map((c) => escapeTsvCell(rec[c.id])).join('\t'));
  }
  return lines.join('\n');
}
