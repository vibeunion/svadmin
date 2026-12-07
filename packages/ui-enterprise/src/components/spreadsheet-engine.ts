import {
  toCsv,
  type SpreadsheetCellFormat,
  type SpreadsheetWorkbook,
} from '@svadmin/core';

export interface SheetData {
  id: string;
  name: string;
  rows: number;
  cols: number;
  cells: Record<string, string>; // e.g. "A1": "100", "A2": "=SUM(A1:A1)"
  formats?: Record<string, SpreadsheetCellFormat>;
}

export interface SpreadsheetLimits {
  maxRows: number;
  maxCols: number;
  maxCells: number;
  maxSheets: number;
  maxCellLength: number;
  maxFormulaLength: number;
  maxFormulaDepth: number;
  maxRangeCells: number;
  maxFormulaSteps: number;
}

export interface SpreadsheetHistoryEntry {
  data: string;
  activeSheetId: string;
}

export interface CellRangeBounds {
  firstCol: number;
  lastCol: number;
  firstRow: number;
  lastRow: number;
}

export const DEFAULT_SPREADSHEET_LIMITS: SpreadsheetLimits = {
  maxRows: 1000,
  maxCols: 100,
  maxCells: 10_000,
  maxSheets: 32,
  maxCellLength: 10_000,
  maxFormulaLength: 1000,
  maxFormulaDepth: 32,
  maxRangeCells: 10_000,
  maxFormulaSteps: 50_000,
};

export function resolveSpreadsheetLimits(overrides: Partial<SpreadsheetLimits>): SpreadsheetLimits {
  const positive = (value: number | undefined, fallback: number) =>
    typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? Math.min(value, fallback) : fallback;
  return {
    maxRows: positive(overrides.maxRows, DEFAULT_SPREADSHEET_LIMITS.maxRows),
    maxCols: positive(overrides.maxCols, DEFAULT_SPREADSHEET_LIMITS.maxCols),
    maxCells: positive(overrides.maxCells, DEFAULT_SPREADSHEET_LIMITS.maxCells),
    maxSheets: positive(overrides.maxSheets, DEFAULT_SPREADSHEET_LIMITS.maxSheets),
    maxCellLength: positive(overrides.maxCellLength, DEFAULT_SPREADSHEET_LIMITS.maxCellLength),
    maxFormulaLength: positive(overrides.maxFormulaLength, DEFAULT_SPREADSHEET_LIMITS.maxFormulaLength),
    maxFormulaDepth: positive(overrides.maxFormulaDepth, DEFAULT_SPREADSHEET_LIMITS.maxFormulaDepth),
    maxRangeCells: positive(overrides.maxRangeCells, DEFAULT_SPREADSHEET_LIMITS.maxRangeCells),
    maxFormulaSteps: positive(overrides.maxFormulaSteps, DEFAULT_SPREADSHEET_LIMITS.maxFormulaSteps),
  };
}

export function snapshotSheets(value: SheetData[]): SheetData[] {
  return value.map((sheet) => ({
    ...sheet,
    cells: { ...sheet.cells },
    ...(sheet.formats
      ? {
          formats: Object.fromEntries(Object.entries(sheet.formats).map(([key, format]) => [key, { ...format }])),
        }
      : {}),
  }));
}

export function fingerprintSheets(value: SheetData[]): string {
  return JSON.stringify(value);
}

export function getColName(index: number): string {
  let result = '';
  let current = index;
  while (current >= 0) {
    result = String.fromCharCode((current % 26) + 65) + result;
    current = Math.floor(current / 26) - 1;
  }
  return result;
}

export function colNameToIndex(col: string): number {
  let idx = 0;
  for (let i = 0; i < col.length; i++) {
    idx = idx * 26 + (col.charCodeAt(i) - 64);
    if (!Number.isSafeInteger(idx)) throw new Error('limit');
  }
  return idx - 1;
}

export function parseCellKey(key: string): { col: string; row: number } | null {
  const match = key.match(/^([A-Z]+)([1-9]\d*)$/);
  if (!match || !match[1] || !match[2]) return null;
  const row = Number(match[2]);
  if (!Number.isSafeInteger(row)) throw new Error('limit');
  return { col: match[1], row };
}

interface EvaluationState {
  depth: number;
  steps: number;
  cache: Map<string, number | string>;
}

interface SpreadsheetReference {
  sheet?: string;
  cell: string;
}

function normalizeCellReference(value: string): string {
  const match = value.match(/^\$?([A-Z]+)\$?([1-9]\d*)$/);
  if (!match || !match[1] || !match[2]) throw new Error('reference');
  return `${match[1]}${match[2]}`;
}

export function evaluateFormula(options: {
  formula: string;
  visiting: Set<string>;
  state: EvaluationState;
  limits: SpreadsheetLimits;
  sheets: readonly SheetData[];
  currentSheet: SheetData | undefined;
  resolveSheet: (name: string | undefined) => Record<string, string> | undefined;
}): number | string {
  const { formula, visiting, state, limits, sheets, currentSheet, resolveSheet } = options;
  if (!formula.startsWith('=')) return formula;
  if (formula.length > limits.maxFormulaLength) return '#LIMIT!';
  state.depth += 1;
  if (state.depth > limits.maxFormulaDepth) {
    state.depth -= 1;
    return '#LIMIT!';
  }

  // 空白是分隔符，不能把 “1 2” 拼成 “12”。
  const source = formula.slice(1);
  let cursor = 0;
  const consumeStep = (cost = 1) => {
    state.steps += cost;
    if (state.steps > limits.maxFormulaSteps) throw new Error('limit');
  };
  const skipSpace = () => {
    while (cursor < source.length && /\s/.test(source[cursor] ?? '')) cursor++;
  };

  function readNumber(): number {
    const start = cursor;
    while (cursor < source.length && /[\d.]/.test(source[cursor] ?? '')) cursor += 1;
    const result = Number(source.slice(start, cursor));
    if (!Number.isFinite(result) || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(source.slice(start, cursor))) throw new Error('number');
    return result;
  }

  function readCellReference(): SpreadsheetReference {
    const start = cursor;
    if (source[cursor] === "'") {
      cursor += 1;
      const sheetStart = cursor;
      while (cursor < source.length && source[cursor] !== "'") cursor += 1;
      if (source[cursor] !== "'" || source[cursor + 1] !== '!') throw new Error('reference');
      const sheet = source.slice(sheetStart, cursor);
      cursor += 2;
      const cellStart = cursor;
      if (source[cursor] === '$') cursor += 1;
      while (cursor < source.length && /[A-Za-z]/.test(source[cursor] ?? '')) cursor += 1;
      if (source[cursor] === '$') cursor += 1;
      while (cursor < source.length && /\d/.test(source[cursor] ?? '')) cursor += 1;
      return { sheet, cell: source.slice(cellStart, cursor).toUpperCase() };
    }
    const sheetMatch = source.slice(cursor).match(/^([A-Za-z_][A-Za-z0-9_]*)!/);
    if (sheetMatch) {
      const sheet = sheetMatch[1];
      if (!sheet) throw new Error('reference');
      cursor += sheetMatch[0].length;
      const cellStart = cursor;
      if (source[cursor] === '$') cursor += 1;
      while (cursor < source.length && /[A-Za-z]/.test(source[cursor] ?? '')) cursor += 1;
      if (source[cursor] === '$') cursor += 1;
      while (cursor < source.length && /\d/.test(source[cursor] ?? '')) cursor += 1;
      return { sheet, cell: source.slice(cellStart, cursor).toUpperCase() };
    }
    if (source[cursor] === '$') cursor += 1;
    while (cursor < source.length && /[A-Za-z]/.test(source[cursor] ?? '')) cursor += 1;
    if (source[cursor] === '$') cursor += 1;
    while (cursor < source.length && /\d/.test(source[cursor] ?? '')) cursor += 1;
    return { cell: source.slice(start, cursor).toUpperCase() };
  }

  function cellValue(reference: SpreadsheetReference): number {
    consumeStep();
    const targetCells = resolveSheet(reference.sheet);
    const key = normalizeCellReference(reference.cell);
    const targetSheetKey = reference.sheet === undefined ? '__current__' : reference.sheet.toLowerCase();
    const visitKey = `${targetSheetKey}!${key}`;
    const targetCell = parseCellKey(key);
    const targetSheet =
      reference.sheet === undefined
        ? currentSheet
        : sheets.find(
            (sheet) =>
              sheet.id.toLowerCase() === reference.sheet?.toLowerCase() ||
              sheet.name.toLowerCase() === reference.sheet?.toLowerCase(),
          );
    if (
      !targetCells ||
      !targetCell ||
      !targetSheet ||
      targetCell.row > targetSheet.rows ||
      colNameToIndex(targetCell.col) >= targetSheet.cols
    ) {
      throw new Error('reference');
    }
    if (visiting.has(visitKey)) throw new Error('cycle');
    const raw = targetCells[key] ?? '';
    if (raw.startsWith('=')) {
      const next = new Set(visiting);
      next.add(visitKey);
      const cacheKey = `${targetSheetKey}!${key}`;
      const computed =
        state.cache.get(cacheKey) ??
        evaluateFormula({
          formula: raw,
          visiting: next,
          state,
          limits,
          sheets,
          currentSheet,
          resolveSheet,
        });
      state.cache.set(cacheKey, computed);
      if (typeof computed !== 'number') {
        throw new Error(computed === '#CYCLE!' ? 'cycle' : computed === '#LIMIT!' ? 'limit' : 'value');
      }
      return computed;
    }
    consumeStep(raw.length);
    const result = Number(raw);
    return Number.isFinite(result) ? result : 0;
  }

  function readRange(): number[] {
    skipSpace();
    const start = readCellReference();
    skipSpace();
    if (source[cursor] !== ':') throw new Error('range');
    cursor += 1;
    skipSpace();
    const end = readCellReference();
    if (start.sheet !== end.sheet) throw new Error('range');
    const startCell = parseCellKey(normalizeCellReference(start.cell));
    const endCell = parseCellKey(normalizeCellReference(end.cell));
    if (!startCell || !endCell) throw new Error('range');
    const firstCol = Math.min(colNameToIndex(startCell.col), colNameToIndex(endCell.col));
    const lastCol = Math.max(colNameToIndex(startCell.col), colNameToIndex(endCell.col));
    const firstRow = Math.min(startCell.row, endCell.row);
    const lastRow = Math.max(startCell.row, endCell.row);
    const area = (lastCol - firstCol + 1) * (lastRow - firstRow + 1);
    if (!Number.isSafeInteger(area) || area > limits.maxRangeCells) throw new Error('limit');
    const targetSheet =
      start.sheet === undefined
        ? currentSheet
        : sheets.find(
            (sheet) =>
              sheet.id.toLowerCase() === start.sheet?.toLowerCase() ||
              sheet.name.toLowerCase() === start.sheet?.toLowerCase(),
          );
    if (!targetSheet || lastRow > targetSheet.rows || lastCol >= targetSheet.cols) throw new Error('reference');
    const values: number[] = [];
    for (let col = firstCol; col <= lastCol; col += 1) {
      for (let row = firstRow; row <= lastRow; row += 1) {
        consumeStep();
        if (values.length >= limits.maxRangeCells) throw new Error('limit');
        values.push(
          cellValue({
            ...(start.sheet === undefined ? {} : { sheet: start.sheet }),
            cell: `${getColName(col)}${row}`,
          }),
        );
      }
    }
    return values;
  }

  function readPrimary(): number {
    consumeStep();
    skipSpace();
    state.depth += 1;
    try {
      if (state.depth > limits.maxFormulaDepth) throw new Error('limit');
      return readAtom();
    } finally {
      state.depth -= 1;
    }
  }

  function readAtom(): number {
    if (source[cursor] === '(') {
      cursor += 1;
      const result = readExpression();
      skipSpace();
      if (source[cursor] !== ')') throw new Error('parenthesis');
      cursor += 1;
      return result;
    }
    if (source[cursor] === '-' || source[cursor] === '+') {
      const sign = source[cursor++] === '-' ? -1 : 1;
      return sign * readPrimary();
    }
    if (/[0-9.]/.test(source[cursor] ?? '')) return readNumber();

    const identifier = readCellReference();
    skipSpace();
    if (identifier.cell === 'IF' && identifier.sheet === undefined && source[cursor] === '(') {
      cursor += 1;
      const condition = readExpression();
      skipSpace();
      if (source[cursor] !== ',') throw new Error('function');
      cursor += 1;
      const whenTrue = readExpression();
      skipSpace();
      if (source[cursor] !== ',') throw new Error('function');
      cursor += 1;
      const whenFalse = readExpression();
      skipSpace();
      if (source[cursor] !== ')') throw new Error('function');
      cursor += 1;
      return condition !== 0 ? whenTrue : whenFalse;
    }
    if (
      ['SUM', 'AVG', 'COUNT', 'MIN', 'MAX'].includes(identifier.cell) &&
      source[cursor] === '(' &&
      identifier.sheet === undefined
    ) {
      cursor += 1;
      const values = readRange();
      skipSpace();
      if (source[cursor] !== ')') throw new Error('function');
      cursor += 1;
      if (identifier.cell === 'SUM') return values.reduce((sum, value) => sum + value, 0);
      if (identifier.cell === 'AVG') return values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
      if (identifier.cell === 'COUNT') return values.length;
      if (identifier.cell === 'MIN') return values.length > 0 ? Math.min(...values) : 0;
      return values.length > 0 ? Math.max(...values) : 0;
    }
    return cellValue(identifier);
  }

  function readTerm(): number {
    let result = readPrimary();
    skipSpace();
    while (source[cursor] === '*' || source[cursor] === '/') {
      const operator = source[cursor++];
      const next = readPrimary();
      if (operator === '/' && next === 0) throw new Error('division');
      result = operator === '*' ? result * next : result / next;
      skipSpace();
    }
    return result;
  }

  function readExpression(): number {
    let result = readTerm();
    skipSpace();
    while (source[cursor] === '+' || source[cursor] === '-') {
      const operator = source[cursor++];
      const next = readTerm();
      result = operator === '+' ? result + next : result - next;
      skipSpace();
    }
    return result;
  }

  try {
    state.steps += formula.length;
    if (state.steps > limits.maxFormulaSteps) throw new Error('limit');
    const result = readExpression();
    if (cursor !== source.length || !Number.isFinite(result)) return '#VALUE!';
    return result;
  } catch (error) {
    return error instanceof Error && error.message === 'cycle'
      ? '#CYCLE!'
      : error instanceof Error && error.message === 'limit'
        ? '#LIMIT!'
        : '#VALUE!';
  } finally {
    state.depth -= 1;
  }
}

export function evaluateSheetCells(options: {
  cells: Record<string, string> | null;
  sheets: readonly SheetData[];
  currentSheet: SheetData | undefined;
  limits: SpreadsheetLimits;
}): Map<string, number | string> {
  const { cells, sheets, currentSheet, limits } = options;
  const values = new Map<string, number | string>();
  if (!cells) return values;
  const sheetCells = new Map<string, Record<string, string>>();
  const sheetNames = new Map<string, string>();
  for (const sheet of sheets) {
    sheetCells.set(sheet.id.toLowerCase(), sheet.cells);
    sheetNames.set(sheet.id.toLowerCase(), sheet.id);
    sheetNames.set(sheet.name.toLowerCase(), sheet.id);
  }
  const resolveSheet = (name: string | undefined): Record<string, string> | undefined => {
    if (name === undefined) return cells;
    const sheetId = sheetNames.get(name.toLowerCase());
    return sheetId === undefined ? undefined : sheetCells.get(sheetId.toLowerCase());
  };
  // 同一数据快照共享预算和依赖缓存，禁止为每个单元格重新启动昂贵计算。
  const state: EvaluationState = { depth: 0, steps: 0, cache: values };
  for (const [key, raw] of Object.entries(cells)) {
    if (!values.has(`__current__!${key}`)) {
      const computed = evaluateFormula({
        formula: raw,
        visiting: new Set([`__current__!${key}`]),
        state,
        limits,
        sheets,
        currentSheet,
        resolveSheet,
      });
      values.set(`__current__!${key}`, computed);
      values.set(key, computed);
    }
  }
  return values;
}

export function formatRenderedCellValue(
  computed: number | string,
  format: SpreadsheetCellFormat,
  locale: string,
): string {
  const value =
    typeof computed === 'number'
      ? computed
      : format.numberFormat !== undefined &&
          format.numberFormat !== 'general' &&
          /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(computed)
        ? Number(computed)
        : computed;
  if (typeof value !== 'number' || !Number.isFinite(value)) return String(computed);
  const decimals = format.decimalPlaces;
  const options =
    decimals === undefined || !Number.isInteger(decimals) || decimals < 0 || decimals > 20
      ? { maximumFractionDigits: 2 }
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals };
  return value.toLocaleString(locale, {
    ...options,
    style: format.numberFormat === 'percent' ? 'percent' : 'decimal',
  });
}

export function computeRangeBounds(startKey: string, endKey: string): CellRangeBounds | null {
  const start = parseCellKey(startKey);
  const end = parseCellKey(endKey);
  if (!start || !end) return null;
  const startCol = colNameToIndex(start.col);
  const endCol = colNameToIndex(end.col);
  return {
    firstCol: Math.min(startCol, endCol),
    lastCol: Math.max(startCol, endCol),
    firstRow: Math.min(start.row, end.row),
    lastRow: Math.max(start.row, end.row),
  };
}

export function collectSelectedKeys(startKey: string, endKey: string): string[] {
  const bounds = computeRangeBounds(startKey, endKey);
  if (!bounds) return [];
  const keys: string[] = [];
  for (let row = bounds.firstRow; row <= bounds.lastRow; row += 1) {
    for (let col = bounds.firstCol; col <= bounds.lastCol; col += 1) {
      keys.push(`${getColName(col)}${row}`);
    }
  }
  return keys;
}

export function isCellInRangeBounds(key: string, startKey: string, endKey: string): boolean {
  const cell = parseCellKey(key);
  const bounds = computeRangeBounds(startKey, endKey);
  if (!cell || !bounds) return false;
  const col = colNameToIndex(cell.col);
  return cell.row >= bounds.firstRow && cell.row <= bounds.lastRow && col >= bounds.firstCol && col <= bounds.lastCol;
}

export function translateFormula(
  value: string,
  rowOffset: number,
  colOffset: number,
  gridRows: number,
  gridCols: number,
): string {
  if (!value.startsWith('=')) return value;
  return value.replace(
    /(?<![A-Z0-9_$])(\$?)([A-Z]+)(\$?)([1-9]\d*)\b/gi,
    (_match, columnAbsolute: string, letters: string, rowAbsolute: string, digits: string) => {
      const row = Number(digits);
      const col = colNameToIndex(letters.toUpperCase());
      const nextRow = rowAbsolute ? row : row + rowOffset;
      const nextCol = columnAbsolute ? col : col + colOffset;
      if (nextRow < 1 || nextRow > gridRows || nextCol < 0 || nextCol >= gridCols) throw new Error('reference');
      return `${columnAbsolute ? '$' : ''}${getColName(nextCol)}${rowAbsolute ? '$' : ''}${nextRow}`;
    },
  );
}

export function parseFillNumber(value: string): { value: number; precision: number } | undefined {
  if (!/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value)) return undefined;
  const number = Number(value);
  if (!Number.isFinite(number)) return undefined;
  return { value: number, precision: value.includes('.') ? value.length - value.indexOf('.') - 1 : 0 };
}

export function fillNumberSequence(
  bounds: CellRangeBounds,
  cells: Record<string, string>,
): { first: number; step: number; precision: number } | undefined {
  const vertical = bounds.firstCol === bounds.lastCol && bounds.lastRow - bounds.firstRow >= 1;
  const horizontal = bounds.firstRow === bounds.lastRow && bounds.lastCol - bounds.firstCol >= 1;
  if (!vertical && !horizontal) return undefined;
  const firstKey = `${getColName(bounds.firstCol)}${bounds.firstRow}`;
  const secondKey = vertical
    ? `${getColName(bounds.firstCol)}${bounds.firstRow + 1}`
    : `${getColName(bounds.firstCol + 1)}${bounds.firstRow}`;
  const first = parseFillNumber(cells[firstKey] ?? '');
  const second = parseFillNumber(cells[secondKey] ?? '');
  if (!first || !second) return undefined;
  return {
    first: first.value,
    step: second.value - first.value,
    precision: Math.max(first.precision, second.precision),
  };
}

export function computeFillCellValues(options: {
  bounds: CellRangeBounds;
  cells: Record<string, string>;
  gridRows: number;
  gridCols: number;
}): Map<string, string> {
  const { bounds, cells, gridRows, gridCols } = options;
  const originKey = `${getColName(bounds.firstCol)}${bounds.firstRow}`;
  const origin = cells[originKey] ?? '';
  const sequence = fillNumberSequence(bounds, cells);
  const values = new Map<string, string>();
  for (let row = bounds.firstRow; row <= bounds.lastRow; row += 1) {
    for (let col = bounds.firstCol; col <= bounds.lastCol; col += 1) {
      const key = `${getColName(col)}${row}`;
      const offset = bounds.firstCol === bounds.lastCol ? row - bounds.firstRow : col - bounds.firstCol;
      const translated = translateFormula(origin, row - bounds.firstRow, col - bounds.firstCol, gridRows, gridCols);
      if (sequence && !origin.startsWith('=')) {
        const value = sequence.first + sequence.step * offset;
        if (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER || sequence.precision > 20) {
          throw new Error('sequence');
        }
        values.set(
          key,
          offset < 2
            ? cells[key] ?? ''
            : sequence.precision > 0
              ? value.toFixed(sequence.precision)
              : String(value),
        );
      } else {
        values.set(key, translated);
      }
    }
  }
  return values;
}

export function workbookFitsLimits(workbook: SpreadsheetWorkbook, limits: SpreadsheetLimits): boolean {
  return (
    workbook.sheets.length <= limits.maxSheets &&
    workbook.sheets.every(
      (sheet) =>
        sheet.rows <= limits.maxRows &&
        sheet.cols <= limits.maxCols &&
        sheet.rows * sheet.cols <= limits.maxCells &&
        Object.values(sheet.cells).every((value) => value.length <= limits.maxCellLength),
    )
  );
}

export function buildSheetExportCsv(
  sheet: SheetData,
  evaluatedCells: ReadonlyMap<string, number | string>,
): string {
  const records: Record<string, unknown>[] = [];
  for (let r = 1; r <= sheet.rows; r++) {
    const row: Record<string, unknown> = {};
    for (let c = 0; c < sheet.cols; c++) {
      const k = `${getColName(c)}${r}`;
      const computed = evaluatedCells.get(k) ?? '';
      // 文本先中和公式前缀，数值保留机器可读精度；CSV 引号由公共编码器负责。
      row[getColName(c)] =
        typeof computed === 'string' && (/^[\t\r\n]/.test(computed) || /^\s*[=+@-]/.test(computed))
          ? `'${computed}`
          : computed;
    }
    records.push(row);
  }
  // 公共编码器包含表头；工作表导出只保留原有数据行。
  return toCsv(records).split('\n').slice(1).join('\n');
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  try {
    anchor.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}

export interface SpreadsheetViewProps {
  sheets?: SheetData[];
  activeSheetId?: string;
  scopeKey?: string;
  readonly?: boolean;
  onchange?: (sheets: SheetData[]) => void;
  onexport?: (csv: string) => void;
  onworkbookexport?: (json: string) => void;
  onxlsxexport?: (bytes: Uint8Array) => void | Promise<void>;
  xlsxexporter?: (workbook: SpreadsheetWorkbook) => Promise<Uint8Array | undefined>;
  xlsximporter?: (bytes: Uint8Array, limits: SpreadsheetLimits, signal: AbortSignal) => Promise<unknown>;
  limits?: Partial<SpreadsheetLimits>;
  class?: string;
}

export function createDefaultSpreadsheetSheets(): SheetData[] {
  return [
    {
      id: 'sheet1',
      name: 'Financial Summary',
      rows: 8,
      cols: 6,
      cells: {
        A1: 'Category',
        B1: 'Q1',
        C1: 'Q2',
        D1: 'Q3',
        E1: 'Q4',
        F1: 'Total',
        A2: 'Revenue',
        B2: '12000',
        C2: '15000',
        D2: '18000',
        E2: '21000',
        F2: '=SUM(B2:E2)',
        A3: 'Cost',
        B3: '4000',
        C3: '5000',
        D3: '6000',
        E3: '7000',
        F3: '=SUM(B3:E3)',
      },
    },
  ];
}
