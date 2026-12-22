import type { Snippet } from 'svelte';
import { resolveValueEnumEntry, valueEnumToOptions, type FieldDefinition, type ValueEnumMap } from '@svadmin/core';
import type { AutoTableSummaryColumn } from './auto-table-request.js';
import { parseWidthPx } from './data-table-helpers.js';

export interface EditableRowForm {
  getFieldValue: (field: string) => unknown;
  setFieldValue: (field: string, value: unknown) => void;
  setFieldsValue: (values: Record<string, unknown>) => void;
  getFieldsValue: () => Record<string, unknown>;
}

export interface EditableDynamicPropContext {
  rowKey: string | number;
  rowIndex: number;
  entity: Record<string, unknown>;
}

export interface EditableTableColumn {
  key: string;
  label: string;
  type?: FieldDefinition['type'];
  valueType?: FieldDefinition['type'];
  options?: Array<{ label: string; value: string | number }>;
  valueEnum?: ValueEnumMap;
  required?: boolean;
  min?: number;
  max?: number;
  pattern?: RegExp | string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  fixed?: 'left' | 'right';
  readonly?: boolean;
  editable?: boolean | ((text: unknown, record: Record<string, unknown>, index: number) => boolean);
  fieldProps?: Record<string, unknown> | ((form: EditableRowForm, config: EditableDynamicPropContext) => Record<string, unknown>);
  formItemProps?: Record<string, unknown> | ((form: EditableRowForm, config: EditableDynamicPropContext) => Record<string, unknown>);
  render?: Snippet<[{ value: unknown; row: Record<string, unknown>; index: number }]>;
  renderFormItem?: Snippet<[{ column: EditableTableColumn; row: Record<string, unknown>; value: unknown; onchange: (next: unknown) => void }]>;
  validate?: (value: unknown, row: Record<string, unknown>) => string | null;
  /** Error display mode: `'inline'` (default) or `'popover'` (portaled badge immune to virtual container `overflow: hidden` clipping). */
  errorType?: 'inline' | 'popover' | undefined;
}

export interface EditableTableEditor {
  rows: Record<string, unknown>[];
  errors?: Readonly<Record<string, string>>;
  saving?: boolean;
  failure?: string | null;
  onCell?: (rowIndex: number, key: string, value: unknown) => void;
  onSubmit?: () => void | Promise<void>;
  onRetry?: () => void | Promise<void>;
  onAdd?: () => void;
  onDelete?: (rowIndex: number) => void;
  onReorder?: (fromIndex: number, toIndex: number, rows: Record<string, unknown>[]) => void;
}

export interface EditableRecordCreatorProps {
  position?: 'top' | 'bottom';
  record?: () => Record<string, unknown>;
  text?: string;
}

export interface EditableActionRenderContext {
  row: Record<string, unknown>;
  rowIndex: number;
  key: string | number;
  isEditing: boolean;
  save: () => Promise<void>;
  cancel: () => void;
  edit: () => void;
  remove: () => void;
}

export interface EditableStickyMetaItem {
  sticky: 'left' | 'right' | false;
  edge?: 'left' | 'right' | undefined;
  style?: string | undefined;
}

export interface EditableSummaryCell {
  key: string;
  text: string | number;
  align?: 'left' | 'center' | 'right' | undefined;
  colSpan?: number | undefined;
  sticky: 'left' | 'right' | false;
  edge?: 'left' | 'right' | undefined;
  style?: string | undefined;
}

export const NATIVE_EDITABLE_INLINE_TYPES = new Set([
  undefined, 'text', 'string', 'select', 'boolean', 'number', 'currency', 'percent',
  'date', 'datetime', 'color', 'email', 'url',
]);

const NUMERIC_COL_TYPES = new Set(['number', 'currency', 'money', 'percent']);

export function unwrapRichSelectValue(val: unknown): string | number | '' {
  if (val === undefined || val === null) return '';
  if (typeof val === 'object' && !Array.isArray(val) && 'value' in val) {
    return (val as { value: string | number }).value;
  }
  return typeof val === 'string' || typeof val === 'number' ? val : String(val);
}

export function getEditableRowId(row: Record<string, unknown>, rowKey: string, rowIndex: number): string | number {
  const candidate = row[rowKey];
  return typeof candidate === 'string' || typeof candidate === 'number' ? candidate : rowIndex;
}

export function createEditableRowForm(
  rowIndex: number,
  getRows: () => readonly Record<string, unknown>[],
  onUpdateCell: (rowIdx: number, colKey: string, val: unknown) => void,
): EditableRowForm {
  return {
    getFieldValue(field: string) {
      return getRows()[rowIndex]?.[field];
    },
    setFieldValue(field: string, value: unknown) {
      onUpdateCell(rowIndex, field, value);
    },
    setFieldsValue(values: Record<string, unknown>) {
      for (const [k, v] of Object.entries(values)) {
        onUpdateCell(rowIndex, k, v);
      }
    },
    getFieldsValue() {
      return { ...(getRows()[rowIndex] ?? {}) };
    },
  };
}

export function resolveEditableDynamicProps(
  col: EditableTableColumn,
  row: Record<string, unknown>,
  rowIndex: number,
  rowKeyVal: string | number,
  rowForm: EditableRowForm,
): { fieldProps: Record<string, unknown>; formItemProps: Record<string, unknown> } {
  const ctx: EditableDynamicPropContext = { rowKey: rowKeyVal, rowIndex, entity: row };
  const resolvedFieldProps = typeof col.fieldProps === 'function' ? col.fieldProps(rowForm, ctx) : (col.fieldProps ?? {});
  const resolvedFormItemProps = typeof col.formItemProps === 'function' ? col.formItemProps(rowForm, ctx) : (col.formItemProps ?? {});
  return {
    fieldProps: resolvedFieldProps && typeof resolvedFieldProps === 'object' ? resolvedFieldProps : {},
    formItemProps: resolvedFormItemProps && typeof resolvedFormItemProps === 'object' ? resolvedFormItemProps : {},
  };
}

export function resolveEditableColumnOptions(
  col: EditableTableColumn,
  fieldProps?: Record<string, unknown>,
): Array<{ label: string; value: string | number; disabled?: boolean }> | undefined {
  const fpOptions = fieldProps?.['options'];
  if (Array.isArray(fpOptions)) {
    return fpOptions as Array<{ label: string; value: string | number; disabled?: boolean }>;
  }
  if (col.options) return col.options;
  if (col.valueEnum) return valueEnumToOptions(col.valueEnum);
  return undefined;
}

export function resolveEditableValueEnumDisplay(col: EditableTableColumn, value: unknown) {
  if (!col.valueEnum) return null;
  return resolveValueEnumEntry(col.valueEnum, value);
}

export function isEditableColumnCellEditable(
  col: EditableTableColumn,
  row: Record<string, unknown>,
  rowIndex: number,
  fieldProps?: Record<string, unknown>,
): boolean {
  if (col.readonly) return false;
  if (fieldProps?.['disabled'] === true || fieldProps?.['readOnly'] === true) return false;
  if (typeof col.editable === 'function') return col.editable(row[col.key], row, rowIndex);
  if (col.editable === false) return false;
  return true;
}

export function validateEditableRowSync(
  columns: readonly EditableTableColumn[],
  row: Record<string, unknown>,
  rowIndex: number,
  rowKey: string,
  prevErrors: Readonly<Record<string, string>>,
  messages: { required: (label: string) => string; min: (m: number) => string; max: (m: number) => string; pattern: string },
  getRowForm: (idx: number) => EditableRowForm,
): { valid: boolean; errors: Record<string, string> } {
  const idVal = getEditableRowId(row, rowKey, rowIndex);
  const idKey = String(idVal);
  const nextErrors = { ...prevErrors };
  let valid = true;
  const rowForm = getRowForm(rowIndex);

  for (const col of columns) {
    const cellKey = `${idKey}:${col.key}`;
    const val = row[col.key];
    const { fieldProps, formItemProps } = resolveEditableDynamicProps(col, row, rowIndex, idVal, rowForm);
    const isReq = col.required === true || formItemProps['required'] === true;
    const minVal = typeof fieldProps['min'] === 'number' ? fieldProps['min'] : col.min;
    const maxVal = typeof fieldProps['max'] === 'number' ? fieldProps['max'] : col.max;
    const colType = col.valueType ?? col.type;
    let msg: string | null = null;
    if (isReq && (val === undefined || val === null || (typeof val === 'string' && val.trim() === ''))) {
      msg = messages.required(col.label);
    } else if (val !== undefined && val !== null && val !== '') {
      if (NUMERIC_COL_TYPES.has(colType ?? '')) {
        const num = Number(val);
        if (minVal !== undefined && num < minVal) msg = messages.min(minVal);
        else if (maxVal !== undefined && num > maxVal) msg = messages.max(maxVal);
      } else if (col.pattern !== undefined) {
        const rawRe = col.pattern instanceof RegExp ? col.pattern : new RegExp(col.pattern);
        const re = new RegExp(rawRe.source, rawRe.flags.replace('g', ''));
        if (!re.test(String(val))) msg = messages.pattern;
      }
    }
    if (!msg && col.validate) msg = col.validate(val, row);
    if (msg) {
      nextErrors[cellKey] = msg;
      valid = false;
    } else {
      Reflect.deleteProperty(nextErrors, cellKey);
    }
  }
  return { valid, errors: nextErrors };
}

export function computeEditableStickyMeta(
  columns: readonly EditableTableColumn[],
  opts: { hasLeadingDragCol: boolean },
): EditableStickyMetaItem[] {
  const meta: EditableStickyMetaItem[] = columns.map((col) => ({
    sticky: col.fixed ?? false,
    ...(col.width ? { style: `width:${col.width};` } : {}),
  }));
  let leftOffset = opts.hasLeadingDragCol ? 32 : 0;
  const leftIndices = columns.map((c, idx) => (c.fixed === 'left' ? idx : -1)).filter((i) => i >= 0);
  leftIndices.forEach((colIdx, pos) => {
    const col = columns[colIdx];
    if (!col) return;
    const wPx = parseWidthPx(col.width, 120);
    const wPart = col.width ? `width:${col.width};` : '';
    meta[colIdx] = {
      sticky: 'left',
      ...(pos === leftIndices.length - 1 ? { edge: 'left' as const } : {}),
      style: `${wPart}inset-inline-start:${leftOffset}px;--svadmin-sticky-offset:${leftOffset}px;`,
    };
    leftOffset += wPx;
  });

  let rightOffset = 0;
  const rightIndices = columns.map((c, idx) => (c.fixed === 'right' ? idx : -1)).filter((i) => i >= 0);
  for (let i = rightIndices.length - 1; i >= 0; i -= 1) {
    const colIdx = rightIndices[i];
    const col = colIdx !== undefined ? columns[colIdx] : undefined;
    if (colIdx === undefined || !col) continue;
    const wPx = parseWidthPx(col.width, 120);
    const wPart = col.width ? `width:${col.width};` : '';
    meta[colIdx] = {
      sticky: 'right',
      ...(i === 0 ? { edge: 'right' as const } : {}),
      style: `${wPart}inset-inline-end:${rightOffset}px;--svadmin-sticky-offset:${rightOffset}px;`,
    };
    rightOffset += wPx;
  }
  return meta;
}

export function resolveEditableSummaryCells(
  summaryColumns: readonly AutoTableSummaryColumn[],
  columns: readonly EditableTableColumn[],
  stickyMeta: readonly EditableStickyMetaItem[],
  rows: Record<string, unknown>[],
  opts: { hasLeadingDragCol: boolean; hasActionsCol: boolean },
): EditableSummaryCell[] {
  const cells: EditableSummaryCell[] = [];
  if (opts.hasLeadingDragCol) {
    cells.push({ key: '_drag', text: '', sticky: false });
  }
  const summaryMap = new Map(summaryColumns.map((sc) => [sc.key, sc]));
  let skip = 0;
  for (let i = 0; i < columns.length; i += 1) {
    if (skip > 0) {
      skip -= 1;
      continue;
    }
    const col = columns[i];
    if (!col) continue;
    const sc = summaryMap.get(col.key);
    const colSpan = Math.max(1, sc?.colSpan ?? 1);
    if (colSpan > 1) skip = colSpan - 1;
    const colSticky = stickyMeta[i];
    cells.push({
      key: col.key,
      text: sc?.render ? sc.render(rows) : '',
      align: sc?.align ?? col.align,
      ...(colSpan > 1 ? { colSpan } : {}),
      sticky: colSticky?.sticky ?? false,
      edge: colSticky?.edge,
      style: colSticky?.style,
    });
  }
  if (opts.hasActionsCol) {
    cells.push({ key: '_actions', text: '', sticky: false });
  }
  return cells;
}

export interface EditableCellCoord {
  readonly rowIndex: number;
  readonly colIndex: number;
}

export interface EditableCellRange {
  readonly start: EditableCellCoord;
  readonly end: EditableCellCoord;
}

export function normalizeEditableCellRange(range: EditableCellRange): {
  readonly minRow: number;
  readonly maxRow: number;
  readonly minCol: number;
  readonly maxCol: number;
} {
  return {
    minRow: Math.min(range.start.rowIndex, range.end.rowIndex),
    maxRow: Math.max(range.start.rowIndex, range.end.rowIndex),
    minCol: Math.min(range.start.colIndex, range.end.colIndex),
    maxCol: Math.max(range.start.colIndex, range.end.colIndex),
  };
}

export function isEditableCellInRange(
  range: EditableCellRange | null | undefined,
  rowIndex: number,
  colIndex: number,
): boolean {
  if (!range) return false;
  const { minRow, maxRow, minCol, maxCol } = normalizeEditableCellRange(range);
  return rowIndex >= minRow && rowIndex <= maxRow && colIndex >= minCol && colIndex <= maxCol;
}

export function serializeEditableRangeToTsv(
  rows: readonly Record<string, unknown>[],
  columns: readonly EditableTableColumn[],
  range: EditableCellRange,
): string {
  const { minRow, maxRow, minCol, maxCol } = normalizeEditableCellRange(range);
  const outRows: string[] = [];
  for (let r = minRow; r <= maxRow; r += 1) {
    const row = rows[r];
    if (!row) continue;
    const cells: string[] = [];
    for (let c = minCol; c <= maxCol; c += 1) {
      const col = columns[c];
      if (!col) continue;
      const raw = row[col.key];
      const str = raw === null || raw === undefined ? '' : String(raw);
      if (str.includes('\t') || str.includes('\n') || str.includes('"')) {
        cells.push(`"${str.replaceAll('"', '""')}"`);
      } else {
        cells.push(str);
      }
    }
    outRows.push(cells.join('\t'));
  }
  return outRows.join('\n');
}

/**
 * 解析电子表格剪贴板（Excel / 飞书表格 / Google Sheets / Numbers）中的 TSV 矩形矩阵文本，
 * 完整支持 RFC-4180 双引号包裹的跨行单元格与转义双引号（`""`）。
 */
export function parseTsvClipboardMatrix(tsv: string): string[][] {
  if (!tsv) return [];
  const normalized = tsv.replace(/\r\n/gu, '\n').replace(/\r/gu, '\n');
  const trimmed = normalized.endsWith('\n') ? normalized.slice(0, -1) : normalized;
  if (!trimmed) return [];

  const matrix: string[][] = [];
  let currentRow: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (inQuotes) {
      if (ch === '"') {
        if (trimmed[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch ?? '';
      }
    } else if (ch === '"' && cell.length === 0) {
      inQuotes = true;
    } else if (ch === '\t') {
      currentRow.push(cell);
      cell = '';
    } else if (ch === '\n') {
      currentRow.push(cell);
      matrix.push(currentRow);
      currentRow = [];
      cell = '';
    } else {
      cell += ch ?? '';
    }
  }
  currentRow.push(cell);
  matrix.push(currentRow);
  return matrix;
}

export function coerceEditablePastedCellValue(
  rawCell: string,
  col: EditableTableColumn,
): unknown {
  const colType = col.valueType ?? col.type;
  const trimmed = rawCell.trim();
  if (NUMERIC_COL_TYPES.has(colType ?? '')) {
    if (trimmed === '') return null;
    const cleaned = trimmed.replace(/[,$%¥€£\s]/gu, '');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : rawCell;
  }
  if (colType === 'boolean') {
    const lower = trimmed.toLowerCase();
    if (['true', '1', 'yes', 'y', '是'].includes(lower)) return true;
    if (['false', '0', 'no', 'n', '否'].includes(lower)) return false;
  }
  return rawCell;
}

export function applyTsvMatrixToEditableRows(options: {
  readonly rows: readonly Record<string, unknown>[];
  readonly columns: readonly EditableTableColumn[];
  readonly startRowIndex: number;
  readonly startColIndex: number;
  readonly matrix: readonly (readonly string[])[];
  readonly autoAppendRows?: boolean;
  readonly maxLength?: number;
  readonly rowKey?: string;
}): {
  readonly nextRows: Record<string, unknown>[];
  readonly appliedCells: Array<{ rowIndex: number; colKey: string; value: unknown }>;
  readonly appendedRowCount: number;
} {
  const {
    rows,
    columns,
    startRowIndex,
    startColIndex,
    matrix,
    autoAppendRows = false,
    maxLength,
    rowKey = 'id',
  } = options;
  const nextRows = rows.map((row) => ({ ...row }));
  const appliedCells: Array<{ rowIndex: number; colKey: string; value: unknown }> = [];
  let appendedRowCount = 0;

  for (let rOffset = 0; rOffset < matrix.length; rOffset += 1) {
    const targetRowIdx = startRowIndex + rOffset;
    const matrixRow = matrix[rOffset];
    if (!matrixRow) continue;

    if (targetRowIdx >= nextRows.length) {
      if (!autoAppendRows) continue;
      if (maxLength !== undefined && nextRows.length >= maxLength) continue;
      const blank: Record<string, unknown> = {
        [rowKey]: `paste-${Date.now()}-${targetRowIdx}`,
      };
      for (const c of columns) {
        if (c.key !== rowKey) blank[c.key] = '';
      }
      nextRows.push(blank);
      appendedRowCount += 1;
    }

    const targetRow = nextRows[targetRowIdx];
    if (!targetRow) continue;

    for (let cOffset = 0; cOffset < matrixRow.length; cOffset += 1) {
      const targetColIdx = startColIndex + cOffset;
      const targetCol = columns[targetColIdx];
      const rawText = matrixRow[cOffset];
      if (!targetCol || rawText === undefined) continue;
      if (!isEditableColumnCellEditable(targetCol, targetRow, targetRowIdx)) continue;
      const coerced = coerceEditablePastedCellValue(rawText, targetCol);
      targetRow[targetCol.key] = coerced;
      appliedCells.push({ rowIndex: targetRowIdx, colKey: targetCol.key, value: coerced });
    }
  }

  return { nextRows, appliedCells, appendedRowCount };
}
