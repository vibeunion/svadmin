/**
 * Virtualized Editable Table Windowing & Full-Dataset Off-Screen Schema Validation
 * (`@svadmin/ui` — Horizon-7 `h7-5`).
 *
 * Bridges `<VirtualTable>` high-volume windowing with `<EditableTable>` row/cell editing:
 * 1. Computes O(1) spacer-backed virtual row slices for 1,000~10,000+ editable rows;
 * 2. Validates 100% of in-memory rows (including off-screen unmounted rows) before `onsave`;
 * 3. Computes exact scroll offsets to bring the first off-screen invalid row into view and focus its cell.
 */

import {
  createEditableRowForm,
  getEditableRowId,
  validateEditableRowSync,
  type EditableTableColumn,
} from './components/editable-table-helpers.js';
import { applyExternalEditableRowValidation } from './components/editable-table-runtime.js';

export interface EditableVirtualWindowInput {
  readonly totalRows: number;
  readonly scrollTop: number;
  readonly viewportHeight: number;
  readonly rowHeight: number;
  readonly overscan?: number | undefined;
  readonly enabled: boolean;
}

export interface EditableVirtualWindowResult {
  readonly enabled: boolean;
  readonly startIndex: number;
  readonly endIndex: number;
  readonly topSpacerPx: number;
  readonly bottomSpacerPx: number;
  readonly totalHeightPx: number;
}

export function computeEditableVirtualWindow(
  input: EditableVirtualWindowInput,
): EditableVirtualWindowResult {
  const totalRows = Math.max(0, input.totalRows);
  const rowH = Math.max(24, input.rowHeight || 44);
  const viewportH = Math.max(rowH, input.viewportHeight || 420);
  const overscan = Math.max(1, input.overscan ?? 4);
  const totalHeightPx = totalRows * rowH;

  if (!input.enabled || totalRows === 0) {
    return {
      enabled: false,
      startIndex: 0,
      endIndex: totalRows,
      topSpacerPx: 0,
      bottomSpacerPx: 0,
      totalHeightPx,
    };
  }

  const clampedScrollTop = Math.max(0, Math.min(input.scrollTop || 0, Math.max(0, totalHeightPx - viewportH)));
  const rawStart = Math.floor(clampedScrollTop / rowH);
  const visibleCount = Math.ceil(viewportH / rowH);
  const startIndex = Math.max(0, rawStart - overscan);
  const endIndex = Math.min(totalRows, rawStart + visibleCount + overscan);
  const topSpacerPx = startIndex * rowH;
  const bottomSpacerPx = Math.max(0, (totalRows - endIndex) * rowH);

  return {
    enabled: true,
    startIndex,
    endIndex,
    topSpacerPx,
    bottomSpacerPx,
    totalHeightPx,
  };
}

export function computeEditableRowScrollOffset(
  rowIndex: number,
  rowHeight: number,
  viewportHeight: number,
  align: 'start' | 'center' = 'center',
): number {
  const safeRowH = Math.max(24, rowHeight || 44);
  const safeViewportH = Math.max(safeRowH, viewportHeight || 420);
  const rawOffset = Math.max(0, rowIndex) * safeRowH;
  if (align === 'start') return rawOffset;
  return Math.max(0, Math.round(rawOffset - (safeViewportH - safeRowH) / 2));
}

export interface ValidateAllEditableRowsOptions {
  readonly rows: readonly Record<string, unknown>[];
  readonly columns: readonly EditableTableColumn[];
  readonly rowKey?: string | undefined;
  readonly validateRow?: (
    rowKey: string | number,
    row: Record<string, unknown>,
    index: number,
  ) => Record<string, string> | string | undefined | Promise<Record<string, string> | string | undefined>;
  readonly messages?: {
    readonly required?: (label: string) => string;
    readonly min?: (min: number) => string;
    readonly max?: (max: number) => string;
    readonly pattern?: string;
  };
}

export interface ValidateAllEditableRowsReport {
  readonly valid: boolean;
  readonly invalidRowCount: number;
  readonly firstInvalidRowIndex: number | null;
  readonly firstInvalidRowKey: string | number | null;
  readonly firstInvalidColKey: string | null;
  readonly cellErrors: Record<string, string>;
  readonly rowErrors: Record<string, string>;
}

/**
 * Validates the entire in-memory dataset of an `<EditableTable>` (including rows currently
 * virtualized out of the DOM) and identifies the exact first invalid `(rowIndex, rowKey, colKey)`
 * so the table can programmatically scroll to and focus the offending cell.
 */
export async function validateAllEditableTableRows(
  options: ValidateAllEditableRowsOptions,
): Promise<ValidateAllEditableRowsReport> {
  const rowKeyProp = options.rowKey ?? 'id';
  const msgs = {
    required: options.messages?.required ?? ((label: string) => `${label} is required`),
    min: options.messages?.min ?? ((m: number) => `Minimum value is ${m}`),
    max: options.messages?.max ?? ((m: number) => `Maximum value is ${m}`),
    pattern: options.messages?.pattern ?? 'Invalid format',
  };

  let cellErrors: Record<string, string> = {};
  let rowErrors: Record<string, string> = {};
  let invalidRowCount = 0;
  let firstInvalidRowIndex: number | null = null;
  let firstInvalidRowKey: string | number | null;
  firstInvalidRowKey = null;
  let firstInvalidColKey: string | null = null;

  const noopUpdate = () => {};
  const mutableView = options.rows as Record<string, unknown>[];

  for (let i = 0; i < options.rows.length; i += 1) {
    const row = options.rows[i];
    if (!row) continue;
    const id = getEditableRowId(row, rowKeyProp, i);
    const idStr = String(id);
    const syncRes = validateEditableRowSync(
      options.columns as EditableTableColumn[],
      row,
      i,
      rowKeyProp,
      cellErrors,
      msgs,
      (idx) => createEditableRowForm(idx, () => mutableView, noopUpdate),
    );
    cellErrors = syncRes.errors;

    const verdict = options.validateRow ? await options.validateRow(id, row, i) : undefined;
    const merged = applyExternalEditableRowValidation({
      syncValid: syncRes.valid,
      idKey: idStr,
      verdict,
      validationErrors: cellErrors,
      rowLevelErrors: rowErrors,
    });
    cellErrors = merged.validationErrors;
    rowErrors = merged.rowLevelErrors;

    if (!merged.valid) {
      invalidRowCount += 1;
      if (firstInvalidRowIndex === null) {
        firstInvalidRowIndex = i;
        firstInvalidRowKey = id;
        for (const col of options.columns) {
          if (cellErrors[`${idStr}:${col.key}`]) {
            firstInvalidColKey = col.key;
            break;
          }
        }
      }
    }
  }

  return {
    valid: invalidRowCount === 0,
    invalidRowCount,
    firstInvalidRowIndex,
    firstInvalidRowKey,
    firstInvalidColKey,
    cellErrors,
    rowErrors,
  };
}
