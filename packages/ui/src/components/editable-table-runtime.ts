import type { Snippet } from 'svelte';
import type { SemanticSlotResolver, SemanticSlotsFor } from '../semantic-anatomy.js';
import type { AutoTableSummaryColumn } from './auto-table-request.js';
import { resolveMatrixClipboardPaste } from '../editable-table-clipboard.js';
import {
  applyTsvMatrixToEditableRows,
  createEditableRowForm,
  getEditableRowId,
  isEditableColumnCellEditable,
  parseTsvClipboardMatrix,
  validateEditableRowSync,
  type EditableActionRenderContext,
  type EditableRecordCreatorProps,
  type EditableTableColumn,
  type EditableTableEditor,
} from './editable-table-helpers.js';

export interface EditableTableProps {
  title?: string;
  columns: EditableTableColumn[];
  data?: Record<string, unknown>[];
  rowKey?: string;
  allowAdd?: boolean;
  allowDelete?: boolean;
  maxLength?: number | undefined;
  onlyAddOneLineAlertMessage?: string | undefined;
  onlyOneLineEditorAlertMessage?: string | undefined;
  editableMode?: 'always' | 'single' | 'multiple' | 'cell';
  cellTrigger?: 'click' | 'dblclick';
  editableKeys?: Array<string | number>;
  recordCreatorProps?: EditableRecordCreatorProps | false;
  draggableRows?: boolean;
  dragSortKey?: string | undefined;
  actionRender?: Snippet<[EditableActionRenderContext]> | undefined;
  summary?: Snippet<[{ data: Record<string, unknown>[]; columns: EditableTableColumn[] }]> | undefined;
  summaryColumns?: readonly AutoTableSummaryColumn[] | undefined;
  onchange?: (data: Record<string, unknown>[]) => void;
  onsave?: (data: Record<string, unknown>[]) => void | Promise<void>;
  onRowSave?: (rowKey: string | number, row: Record<string, unknown>, index: number) => void | Promise<void>;
  onRowCancel?: (rowKey: string | number, row: Record<string, unknown>, index: number) => void;
  onRowReorder?: (fromIndex: number, toIndex: number, data: Record<string, unknown>[]) => void | Promise<void>;
  validateRow?: (
    rowKey: string | number,
    row: Record<string, unknown>,
    index: number,
  ) => Record<string, string> | string | undefined | Promise<Record<string, string> | string | undefined>;
  rangeSelection?: boolean;
  autoAppendOnPaste?: boolean;
  /** 开启 N×M 电子表格矩阵粘贴（默认 `true`）。 */
  enableMatrixPaste?: boolean | undefined;
  /** 开启大数据量虚拟滚动窗口裁剪（支持 1,000~10,000+ 行可编辑数据）。 */
  virtual?: boolean | undefined;
  /** 虚拟滚动单行基准高度（px，默认 `44`）。 */
  virtualRowHeight?: number | undefined;
  /** 虚拟滚动视口高度（px，默认 `420`）。 */
  virtualViewportHeight?: number | undefined;
  /** 虚拟滚动上下预渲染缓冲行数（默认 `4`）。 */
  virtualOverscan?: number | undefined;
  /** 开启有界撤销/重做历史栈（默认 `true`，外部 `editor` 控制器下自动跳过）。 */
  history?: boolean | undefined;
  /** 历史栈最大深度（默认 `50`）。 */
  maxHistory?: number | undefined;
  editor?: EditableTableEditor;
  classNames?: SemanticSlotResolver<SemanticSlotsFor<'EditableTable'>> | undefined;
  styles?: SemanticSlotResolver<SemanticSlotsFor<'EditableTable'>> | undefined;
  style?: string;
  class?: string;
}

export interface EditableClipboardPasteOutcome {
  readonly nextRows: Record<string, unknown>[];
  readonly appliedCells: ReadonlyArray<{ rowIndex: number; colKey: string; value: unknown }>;
  readonly matrixErrors: ReadonlyArray<{ rowIndex: number; colKey: string; message: string }>;
}

/** 统一的单元格粘贴入口：优先 N×M 矩阵粘贴，否则回退单列 TSV 解析。 */
export function resolveEditableClipboardPaste(options: {
  event: ClipboardEvent;
  rows: Record<string, unknown>[];
  columns: EditableTableColumn[];
  startRowIdx: number;
  startColIdx: number;
  enableMatrixPaste: boolean;
  autoAppendRows: boolean;
  rowKey: string;
  maxLength: number | undefined;
}): EditableClipboardPasteOutcome | null {
  const { event, rows, columns, startRowIdx, startColIdx, enableMatrixPaste, autoAppendRows, rowKey, maxLength } = options;
  const startColKey = columns[startColIdx]?.key;
  if (enableMatrixPaste && startColKey) {
    const pasted = resolveMatrixClipboardPaste({
      event,
      rows,
      columns,
      startRowIndex: startRowIdx,
      startColumnKey: startColKey,
      allowPasteAppendRows: autoAppendRows,
      ...(maxLength !== undefined ? { maxLength } : {}),
      rowKey,
    });
    if (!pasted) return null;
    return { nextRows: pasted.nextRows, appliedCells: pasted.appliedCells, matrixErrors: pasted.errors };
  }
  const pasted = resolveEditableTsvClipboardPaste({
    event, rows, columns, startRowIdx, startColIdx, autoAppendRows, rowKey, maxLength,
  });
  if (!pasted) return null;
  return { nextRows: pasted.nextRows, appliedCells: pasted.appliedCells, matrixErrors: [] };
}

export interface EditableValidationMessages {
  readonly required: (label: string) => string;
  readonly min: (m: number) => string;
  readonly max: (m: number) => string;
  readonly pattern: string;
}

/**
 * 对整表重新执行同步校验（撤销/重做后调用），同时清理已被删除行的陈旧错误键。
 */
export function revalidateEditableRowsSync(options: {
  readonly rows: readonly Record<string, unknown>[];
  readonly columns: readonly EditableTableColumn[];
  readonly rowKey: string;
  readonly messages: EditableValidationMessages;
  readonly initialErrors?: Readonly<Record<string, string>> | undefined;
}): { valid: boolean; errors: Record<string, string> } {
  const { rows, columns, rowKey, messages } = options;
  const errors: Record<string, string> = { ...(options.initialErrors ?? {}) };
  const liveKeys = new Set<string>();
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (row) liveKeys.add(String(getEditableRowId(row, rowKey, i)));
  }
  for (const key of Object.keys(errors)) {
    const sep = key.indexOf(':');
    if (sep < 0) continue;
    if (!liveKeys.has(key.slice(0, sep))) Reflect.deleteProperty(errors, key);
  }
  const mutableView = rows as Record<string, unknown>[];
  const noopUpdate = () => {};
  let current: Record<string, string> = errors;
  let valid = true;
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row) continue;
    const result = validateEditableRowSync(columns, row, i, rowKey, current, messages, (idx) =>
      createEditableRowForm(idx, () => mutableView, noopUpdate),
    );
    current = result.errors;
    if (!result.valid) valid = false;
  }
  return { valid, errors: current };
}

export function applyExternalEditableRowValidation(options: {
  syncValid: boolean;
  idKey: string;
  verdict: Record<string, string> | string | undefined;
  validationErrors: Record<string, string>;
  rowLevelErrors: Record<string, string>;
}): {
  valid: boolean;
  validationErrors: Record<string, string>;
  rowLevelErrors: Record<string, string>;
} {
  const { syncValid, idKey, verdict, validationErrors, rowLevelErrors } = options;
  const nextRowErrors = { ...rowLevelErrors };
  Reflect.deleteProperty(nextRowErrors, idKey);
  if (typeof verdict === 'string' && verdict) {
    nextRowErrors[idKey] = verdict;
    return { valid: false, validationErrors, rowLevelErrors: nextRowErrors };
  }
  if (verdict && typeof verdict === 'object') {
    const nextErrors = { ...validationErrors };
    let hasCellErr = false;
    for (const [fieldKey, errMsg] of Object.entries(verdict)) {
      if (errMsg) {
        nextErrors[`${idKey}:${fieldKey}`] = errMsg;
        hasCellErr = true;
      }
    }
    return {
      valid: syncValid && !hasCellErr,
      validationErrors: nextErrors,
      rowLevelErrors: nextRowErrors,
    };
  }
  return { valid: syncValid, validationErrors, rowLevelErrors: nextRowErrors };
}

export function stripEditableErrorsForRow(
  idKey: string,
  validationErrors: Record<string, string>,
  rowLevelErrors: Record<string, string>,
): {
  validationErrors: Record<string, string>;
  rowLevelErrors: Record<string, string>;
} {
  const nextCellErrors: Record<string, string> = {};
  for (const [k, v] of Object.entries(validationErrors)) {
    if (!k.startsWith(`${idKey}:`)) nextCellErrors[k] = v;
  }
  if (idKey in rowLevelErrors) {
    const { [idKey]: _drop, ...rest } = rowLevelErrors;
    return { validationErrors: nextCellErrors, rowLevelErrors: rest };
  }
  return { validationErrors: nextCellErrors, rowLevelErrors };
}

export function focusEditableTableCellControl(targetRowKey: string | number, targetColKey: string): void {
  queueMicrotask(() => {
    if (typeof document === 'undefined') return;
    const selector = `[data-editable-cell="${CSS.escape(`${String(targetRowKey)}:${targetColKey}`)}"]`;
    const host = document.querySelector<HTMLElement>(selector);
    const focusable = host?.querySelector<HTMLElement>('input, select, textarea, button, [tabindex="0"]');
    (focusable ?? host)?.focus();
  });
}

export function findNextEditableTableCell(options: {
  rows: readonly Record<string, unknown>[];
  columns: readonly EditableTableColumn[];
  rowKey: string;
  currentRowIndex: number;
  currentColIndex: number;
  direction: 'next' | 'prev' | 'down' | 'up';
}): { rowKey: string | number; colKey: string; prevValue: unknown } | null {
  const { rows, columns, rowKey, currentRowIndex, currentColIndex, direction } = options;
  if (rows.length === 0 || columns.length === 0) return null;
  const isEditableTarget = (rIdx: number, cIdx: number): boolean => {
    const row = rows[rIdx];
    const col = columns[cIdx];
    if (!row || !col || col.readonly === true) return false;
    return isEditableColumnCellEditable(col, row, rIdx, {});
  };
  if (direction === 'down' || direction === 'up') {
    const step = direction === 'down' ? 1 : -1;
    for (let r = currentRowIndex + step; r >= 0 && r < rows.length; r += step) {
      if (isEditableTarget(r, currentColIndex)) {
        const nextRow = rows[r];
        const nextCol = columns[currentColIndex];
        if (!nextRow || !nextCol) continue;
        const nextKey = getEditableRowId(nextRow, rowKey, r);
        return { rowKey: nextKey, colKey: nextCol.key, prevValue: nextRow[nextCol.key] };
      }
    }
    return null;
  }
  const total = rows.length * columns.length;
  const startLinear = currentRowIndex * columns.length + currentColIndex;
  const step = direction === 'next' ? 1 : -1;
  for (let offset = 1; offset < total; offset += 1) {
    const linear = startLinear + step * offset;
    if (linear < 0 || linear >= total) break;
    const r = Math.floor(linear / columns.length);
    const c = linear % columns.length;
    if (isEditableTarget(r, c)) {
      const nextRow = rows[r];
      const nextCol = columns[c];
      if (!nextRow || !nextCol) continue;
      const nextKey = getEditableRowId(nextRow, rowKey, r);
      return { rowKey: nextKey, colKey: nextCol.key, prevValue: nextRow[nextCol.key] };
    }
  }
  return null;
}

export function applyCancelEditableTableRow(options: {
  row: Record<string, unknown>;
  rowIndex: number;
  sKey: string;
  unsavedNewRowKeys: Record<string, boolean>;
  rowSnapshots: Record<string, Record<string, unknown>>;
  editor: EditableTableEditor | undefined;
  data: Record<string, unknown>[];
}): {
  unsavedNewRowKeys: Record<string, boolean>;
  nextData?: Record<string, unknown>[];
} {
  const { row, rowIndex, sKey, unsavedNewRowKeys, rowSnapshots, editor, data } = options;
  if (unsavedNewRowKeys[sKey]) {
    const { [sKey]: _drop, ...rest } = unsavedNewRowKeys;
    if (editor) {
      editor.onDelete?.(rowIndex);
      return { unsavedNewRowKeys: rest };
    }
    return { unsavedNewRowKeys: rest, nextData: data.filter((_, idx) => idx !== rowIndex) };
  }
  const snapshot = rowSnapshots[sKey];
  if (snapshot) {
    if (editor) {
      for (const fieldKey of new Set([...Object.keys(row), ...Object.keys(snapshot)])) {
        if (row[fieldKey] !== snapshot[fieldKey]) {
          editor.onCell?.(rowIndex, fieldKey, snapshot[fieldKey]);
        }
      }
      return { unsavedNewRowKeys };
    }
    const next = [...data];
    next[rowIndex] = snapshot;
    return { unsavedNewRowKeys, nextData: next };
  }
  return { unsavedNewRowKeys };
}

export function mergeMatrixPasteErrors(
  validationErrors: Record<string, string>,
  pasted: {
    nextRows: readonly Record<string, unknown>[];
    errors: ReadonlyArray<{ rowIndex: number; colKey: string; message: string }>;
  },
  getRowId: (row: Record<string, unknown>, rowIndex: number) => string | number,
): Record<string, string> {
  if (pasted.errors.length === 0) return validationErrors;
  const nextErrors = { ...validationErrors };
  for (const err of pasted.errors) {
    const idKey = String(getRowId(pasted.nextRows[err.rowIndex] ?? {}, err.rowIndex));
    nextErrors[`${idKey}:${err.colKey}`] = err.message;
  }
  return nextErrors;
}

export function resolveEditableTsvClipboardPaste(options: {
  event: ClipboardEvent;
  rows: Record<string, unknown>[];
  columns: EditableTableColumn[];
  startRowIdx: number;
  startColIdx: number;
  autoAppendRows: boolean;
  rowKey: string;
  maxLength: number | undefined;
}) {
  const rawTsv = options.event.clipboardData?.getData('text/plain') ?? '';
  const matrix = parseTsvClipboardMatrix(rawTsv);
  if (matrix.length === 0 || (matrix.length === 1 && (matrix[0]?.length ?? 0) <= 1)) return null;
  options.event.preventDefault();
  const outcome = applyTsvMatrixToEditableRows({
    rows: options.rows,
    columns: options.columns,
    startRowIndex: options.startRowIdx,
    startColIndex: options.startColIdx,
    matrix,
    autoAppendRows: options.autoAppendRows,
    rowKey: options.rowKey,
    ...(options.maxLength !== undefined ? { maxLength: options.maxLength } : {}),
  });
  return outcome.appliedCells.length > 0 ? outcome : null;
}

export function fillDownEditableColumnRange(options: {
  rows: readonly Record<string, unknown>[];
  columns: readonly EditableTableColumn[];
  startRowIndex: number;
  endRowIndex: number;
  startColIndex: number;
  endColIndex?: number;
}): {
  nextRows: Record<string, unknown>[];
  appliedCells: Array<{ rowIndex: number; colKey: string; value: unknown }>;
} {
  const r0 = Math.max(0, Math.min(options.startRowIndex, options.endRowIndex));
  const r1 = Math.min(options.rows.length - 1, Math.max(options.startRowIndex, options.endRowIndex));
  const c0 = Math.max(0, Math.min(options.startColIndex, options.endColIndex ?? options.startColIndex));
  const c1 = Math.min(options.columns.length - 1, Math.max(options.startColIndex, options.endColIndex ?? options.startColIndex));
  if (r1 <= r0 || r0 >= options.rows.length || c0 >= options.columns.length) {
    return { nextRows: [...options.rows], appliedCells: [] };
  }
  const sourceRow = options.rows[r0];
  if (!sourceRow) return { nextRows: [...options.rows], appliedCells: [] };
  const nextRows = options.rows.map((r) => ({ ...r }));
  const appliedCells: Array<{ rowIndex: number; colKey: string; value: unknown }> = [];
  for (let colIdx = c0; colIdx <= c1; colIdx += 1) {
    const col = options.columns[colIdx];
    if (!col) continue;
    const seedVal = sourceRow[col.key];
    for (let rowIdx = r0 + 1; rowIdx <= r1; rowIdx += 1) {
      const targetRow = nextRows[rowIdx];
      if (!targetRow || !isEditableColumnCellEditable(col, targetRow, rowIdx)) continue;
      targetRow[col.key] = seedVal;
      appliedCells.push({ rowIndex: rowIdx, colKey: col.key, value: seedVal });
    }
  }
  return { nextRows, appliedCells };
}

export function buildNewEditableTableRow(options: {
  columns: readonly EditableTableColumn[];
  rowKey: string;
  recordCreatorProps: EditableRecordCreatorProps | false | undefined;
}): Record<string, unknown> {
  const { columns, rowKey, recordCreatorProps } = options;
  const newRow: Record<string, unknown> =
    typeof recordCreatorProps === 'object' && recordCreatorProps.record
      ? recordCreatorProps.record()
      : { [rowKey]: `row_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
  if (!(rowKey in newRow)) {
    newRow[rowKey] = `row_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  }
  for (const col of columns) {
    if (col.key in newRow) continue;
    if (col.type === 'number' || col.type === 'currency' || col.type === 'percent') newRow[col.key] = null;
    else if (col.type === 'boolean') newRow[col.key] = false;
    else newRow[col.key] = '';
  }
  return newRow;
}

export function reorderEditableTableRows(
  rows: readonly Record<string, unknown>[],
  fromIndex: number,
  toIndex: number,
): Record<string, unknown>[] | null {
  if (fromIndex === toIndex || toIndex < 0 || toIndex >= rows.length) return null;
  const next = [...rows];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) return null;
  next.splice(toIndex, 0, moved);
  return next;
}
