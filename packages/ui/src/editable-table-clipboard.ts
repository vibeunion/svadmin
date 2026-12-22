/**
 * Horizon-14: EditableTable 电子表格 N×M 矩阵剪贴板粘贴解析与写回。
 * 支持 TSV / CSV（含 RFC-4180 双引号、转义引号与跨行单元格），按列类型强制转换并输出单元格级校验错误。
 */

export interface EditableClipboardColumn {
  readonly key: string;
  readonly label?: string | undefined;
  readonly type?: string | undefined;
  readonly valueType?: string | undefined;
  readonly options?: ReadonlyArray<{ readonly label: string; readonly value: string | number }> | undefined;
  readonly valueEnum?: Readonly<Record<string, unknown>> | undefined;
  readonly readonly?: boolean | undefined;
  readonly editable?:
    | boolean
    | ((text: unknown, record: Record<string, unknown>, index: number) => boolean)
    | undefined;
}
export interface MatrixPasteCellError {
  readonly rowIndex: number;
  readonly colKey: string;
  readonly rawValue: string;
  readonly message: string;
}
export interface MatrixPasteAppliedCell {
  readonly rowIndex: number;
  readonly colKey: string;
  readonly value: unknown;
}
export interface ApplyMatrixPasteOptions {
  readonly rows: readonly Record<string, unknown>[];
  readonly columns: readonly EditableClipboardColumn[];
  readonly matrix: readonly (readonly string[])[];
  readonly startRowIndex: number;
  readonly startColumnKey: string;
  readonly allowPasteAppendRows?: boolean | undefined;
  readonly maxLength?: number | undefined;
  readonly rowKey?: string | undefined;
}
export interface ApplyMatrixPasteResult {
  readonly nextRows: Record<string, unknown>[];
  readonly appliedCells: MatrixPasteAppliedCell[];
  readonly appendedRowCount: number;
  readonly errors: MatrixPasteCellError[];
}
export interface ResolveMatrixClipboardPasteOptions {
  readonly event: {
    preventDefault: () => void;
    clipboardData?: { getData: (format: string) => string } | null | undefined;
  };
  readonly rows: readonly Record<string, unknown>[];
  readonly columns: readonly EditableClipboardColumn[];
  readonly startRowIndex: number;
  readonly startColumnKey: string;
  readonly allowPasteAppendRows?: boolean | undefined;
  readonly maxLength?: number | undefined;
  readonly rowKey?: string | undefined;
}
/** 供 EditableTable `onpaste` 直接调用的矩阵剪贴板解析入口；单格文本返回 `null` 保留原生粘贴。 */
export function resolveMatrixClipboardPaste(
  options: ResolveMatrixClipboardPasteOptions,
): ApplyMatrixPasteResult | null {
  const rawText = options.event.clipboardData?.getData('text/plain') ?? '';
  const matrix = parseClipboardMatrixTSV(rawText);
  if (matrix.length === 0 || (matrix.length === 1 && (matrix[0]?.length ?? 0) <= 1)) return null;
  if (!options.startColumnKey) return null;
  options.event.preventDefault();
  const outcome = applyMatrixPasteToEditableRows({
    rows: options.rows,
    columns: options.columns,
    matrix,
    startRowIndex: options.startRowIndex,
    startColumnKey: options.startColumnKey,
    allowPasteAppendRows: options.allowPasteAppendRows ?? true,
    ...(options.maxLength !== undefined ? { maxLength: options.maxLength } : {}),
    ...(options.rowKey !== undefined ? { rowKey: options.rowKey } : {}),
  });
  return outcome.appliedCells.length > 0 || outcome.errors.length > 0 ? outcome : null;
}
function detectClipboardDelimiter(input: string): '\t' | ',' {
  const firstLineEnd = input.indexOf('\n');
  const firstLine = firstLineEnd === -1 ? input : input.slice(0, firstLineEnd);
  return firstLine.includes('\t') ? '\t' : ',';
}
/**
 * 解析 Excel / 飞书表格 / Google Sheets / CSV 剪贴板文本为二维字符串矩阵。
 * 自动识别制表符（TSV）或逗号（CSV），并支持跨行引号单元格。
 */
export function parseClipboardMatrixTSV(clipboardText: string): string[][] {
  if (!clipboardText) return [];
  const normalized = clipboardText.replace(/\r\n/gu, '\n').replace(/\r/gu, '\n');
  const trimmed = normalized.endsWith('\n') ? normalized.slice(0, -1) : normalized;
  if (!trimmed) return [];

  const delimiter = detectClipboardDelimiter(trimmed);
  const matrix: string[][] = [];
  let row: string[] = [];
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
      continue;
    }
    if (ch === '"' && cell.length === 0) {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      matrix.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch ?? '';
    }
  }
  row.push(cell);
  matrix.push(row);
  return matrix;
}
function isNumericType(type: string | undefined): boolean {
  return type === 'number' || type === 'currency' || type === 'money' || type === 'percent';
}
function resolveOptionEntries(
  col: EditableClipboardColumn,
): Array<{ label: string; value: string | number }> {
  if (col.options && col.options.length > 0) return [...col.options];
  if (col.valueEnum && typeof col.valueEnum === 'object') {
    const entries: Array<{ label: string; value: string | number }> = [];
    for (const [key, entry] of Object.entries(col.valueEnum)) {
      if (typeof entry === 'string') {
        entries.push({ label: entry, value: key });
      } else if (entry && typeof entry === 'object') {
        const text = (entry as { text?: unknown; label?: unknown }).text
          ?? (entry as { text?: unknown; label?: unknown }).label;
        if (typeof text === 'string') entries.push({ label: text, value: key });
      }
    }
    return entries;
  }
  return [];
}
function coercePastedCell(
  rawCell: string,
  col: EditableClipboardColumn,
):
  | { ok: true; value: unknown }
  | { ok: false; message: string } {
  const type = col.valueType ?? col.type;
  const trimmed = rawCell.trim();

  if (isNumericType(type)) {
    if (trimmed === '') return { ok: true, value: null };
    const cleaned = trimmed.replace(/[,$¥€£\s]/gu, '');
    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed)) return { ok: false, message: `Invalid number: ${rawCell}` };
    return { ok: true, value: parsed };
  }

  if (type === 'boolean') {
    const lower = trimmed.toLowerCase();
    if (['true', '1', 'yes', 'y', '是', '√'].includes(lower)) return { ok: true, value: true };
    if (['false', '0', 'no', 'n', '否', '×'].includes(lower)) return { ok: true, value: false };
    if (trimmed === '') return { ok: true, value: false };
    return { ok: false, message: `Invalid boolean: ${rawCell}` };
  }

  if (type === 'select' || (col.options && col.options.length > 0) || col.valueEnum) {
    const entries = resolveOptionEntries(col);
    if (entries.length > 0) {
      if (trimmed === '') return { ok: true, value: '' };
      const exact = entries.find((entry) => String(entry.label) === trimmed || String(entry.value) === trimmed);
      if (exact) return { ok: true, value: exact.value };
      const lower = trimmed.toLowerCase();
      const insensitive = entries.find(
        (entry) => String(entry.label).toLowerCase() === lower || String(entry.value).toLowerCase() === lower,
      );
      if (insensitive) return { ok: true, value: insensitive.value };
      return { ok: false, message: `Invalid option: ${rawCell}` };
    }
    return { ok: true, value: rawCell };
  }

  if (type === 'date' || type === 'datetime') {
    if (trimmed === '') return { ok: true, value: '' };
    const timestamp = Date.parse(trimmed);
    if (Number.isNaN(timestamp)) return { ok: false, message: `Invalid date: ${rawCell}` };
    return { ok: true, value: trimmed };
  }

  return { ok: true, value: rawCell };
}
function isCellEditable(
  col: EditableClipboardColumn,
  row: Record<string, unknown>,
  rowIndex: number,
): boolean {
  if (col.readonly) return false;
  if (typeof col.editable === 'function') return col.editable(row[col.key], row, rowIndex);
  if (col.editable === false) return false;
  return true;
}
function createBlankPastedRow(
  columns: readonly EditableClipboardColumn[],
  rowKey: string,
  rowIndex: number,
): Record<string, unknown> {
  const row: Record<string, unknown> = {
    [rowKey]: `paste-${Date.now()}-${rowIndex}-${Math.random().toString(36).slice(2, 5)}`,
  };
  for (const col of columns) {
    if (col.key === rowKey) continue;
    const type = col.valueType ?? col.type;
    row[col.key] = isNumericType(type) ? null : type === 'boolean' ? false : '';
  }
  return row;
}
/**
 * 将解析后的矩阵粘贴写入可编辑行数据，自动按列类型强制转换并返回校验错误。
 */
export function applyMatrixPasteToEditableRows(options: ApplyMatrixPasteOptions): ApplyMatrixPasteResult {
  const {
    rows,
    columns,
    matrix,
    startRowIndex,
    startColumnKey,
    allowPasteAppendRows = true,
    maxLength,
    rowKey = 'id',
  } = options;

  const nextRows = rows.map((row) => ({ ...row }));
  const appliedCells: MatrixPasteAppliedCell[] = [];
  const errors: MatrixPasteCellError[] = [];
  let appendedRowCount = 0;

  const startColIndex = columns.findIndex((col) => col.key === startColumnKey);
  if (startColIndex < 0 || matrix.length === 0) {
    return { nextRows, appliedCells, appendedRowCount, errors };
  }

  const safeStartRow = Math.max(0, startRowIndex);

  for (let rOffset = 0; rOffset < matrix.length; rOffset += 1) {
    const targetRowIdx = safeStartRow + rOffset;
    const matrixRow = matrix[rOffset];
    if (!matrixRow) continue;

    if (targetRowIdx >= nextRows.length) {
      if (!allowPasteAppendRows) continue;
      if (maxLength !== undefined && nextRows.length >= maxLength) continue;
      nextRows.push(createBlankPastedRow(columns, rowKey, targetRowIdx));
      appendedRowCount += 1;
    }

    const targetRow = nextRows[targetRowIdx];
    if (!targetRow) continue;

    for (let cOffset = 0; cOffset < matrixRow.length; cOffset += 1) {
      const targetCol = columns[startColIndex + cOffset];
      const rawText = matrixRow[cOffset];
      if (!targetCol || rawText === undefined) continue;
      if (!isCellEditable(targetCol, targetRow, targetRowIdx)) continue;

      const coerced = coercePastedCell(rawText, targetCol);
      if (!coerced.ok) {
        errors.push({
          rowIndex: targetRowIdx,
          colKey: targetCol.key,
          rawValue: rawText,
          message: coerced.message,
        });
        continue;
      }
      targetRow[targetCol.key] = coerced.value;
      appliedCells.push({ rowIndex: targetRowIdx, colKey: targetCol.key, value: coerced.value });
    }
  }

  return { nextRows, appliedCells, appendedRowCount, errors };
}
