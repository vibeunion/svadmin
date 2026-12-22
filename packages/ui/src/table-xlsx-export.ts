/**
 * 零依赖企业级 OOXML `.xlsx` 样式化多工作表导出引擎（ECMA-376 PKZIP STORE + CRC32）。
 * 支持多 Sheet、表头冻结窗格、分组表头与数据单元格合并（rowSpan/colSpan）、列宽自适应、
 * 货币/百分比/日期数字格式、公式汇总行（含预计算缓存值）以及电子表格公式注入防护。
 */
import type { AutoTableColumnGroup, AutoTableCellSpanContext, AutoTableCellSpanResult } from './components/auto-table-enhancements.js';
import { computeCellSpanMatrix } from './components/auto-table-enhancements.js';
import type { AutoTableColumnStateValue } from './components/auto-table-types.js';
import {
  formatTableExportCell,
  protectSpreadsheetCell,
  resolveVisibleExportColumns,
  type ResolvedExportColumn,
  type TableExportFieldSpec,
  type TableExportSummaryColumn,
} from './table-export.js';
import type { FieldDefinition } from '@svadmin/core';

export interface TableXlsxMergeRange {
  /** 0-based 起始行（含表头偏移后的工作表绝对行索引） */
  startRow: number;
  /** 0-based 起始列 */
  startCol: number;
  /** 0-based 结束行（含） */
  endRow: number;
  /** 0-based 结束列（含） */
  endCol: number;
}

export interface TableXlsxSheetSpec {
  /** 工作表名称（最长 31 字符，自动去重与非法字符清洗） */
  sheetName?: string | undefined;
  rows: readonly Record<string, unknown>[];
  fields: readonly TableExportFieldSpec[];
  columnsState?: Readonly<Record<string, AutoTableColumnStateValue>> | undefined;
  columnOrder?: readonly string[] | undefined;
  columnVisibility?: Readonly<Record<string, boolean>> | undefined;
  columnGroups?: readonly AutoTableColumnGroup[] | undefined;
  cellSpan?: ((ctx: AutoTableCellSpanContext) => AutoTableCellSpanResult | undefined) | undefined;
  summaryColumns?: readonly TableExportSummaryColumn[] | undefined;
  summaryLabel?: string | undefined;
  /** 汇总行是否写入真实 Excel 公式（如 `SUM(C2:C10)`）并附带预计算 `<v>` 值，默认 `true` */
  useFormulaSummary?: boolean | undefined;
  /** 是否冻结表头行，默认 `true` */
  freezeHeader?: boolean | undefined;
  /** 是否根据表头与单元格文本宽度自动计算列宽，默认 `true` */
  autoColumnWidth?: boolean | undefined;
  columnEmptyText?: string | false | undefined;
  neutralizeFormulas?: boolean | undefined;
}

export interface BuildMultiSheetXlsxOptions {
  sheets: readonly TableXlsxSheetSpec[];
}

interface ZipFileEntry {
  name: string;
  data: Uint8Array;
}

const utf8Encoder = new TextEncoder();

const CRC32_LOOKUP = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32Bytes(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    const b = bytes[i] ?? 0;
    crc = ((CRC32_LOOKUP[(crc ^ b) & 0xff] ?? 0) ^ (crc >>> 8)) >>> 0;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function packZipStore(entries: readonly ZipFileEntry[]): Uint8Array {
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  let centralBytes = 0;

  for (const entry of entries) {
    const nameBytes = utf8Encoder.encode(entry.name);
    const payload = entry.data;
    const crc = crc32Bytes(payload);
    const len = payload.byteLength;

    const lh = new Uint8Array(30 + nameBytes.byteLength);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, len, true);
    lv.setUint32(22, len, true);
    lv.setUint16(26, nameBytes.byteLength, true);
    lv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);
    locals.push(lh, payload);

    const ch = new Uint8Array(46 + nameBytes.byteLength);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, len, true);
    cv.setUint32(24, len, true);
    cv.setUint16(28, nameBytes.byteLength, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);
    centrals.push(ch);

    offset += lh.byteLength + len;
    centralBytes += ch.byteLength;
  }

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralBytes, true);
  ev.setUint32(16, offset, true);

  const out = new Uint8Array(offset + centralBytes + eocd.byteLength);
  let pos = 0;
  for (const part of locals) {
    out.set(part, pos);
    pos += part.byteLength;
  }
  for (const part of centrals) {
    out.set(part, pos);
    pos += part.byteLength;
  }
  out.set(eocd, pos);
  return out;
}

function escapeXml(value: string): string {
  let cleaned = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      (code >= 0x20 && code <= 0xd7ff) ||
      (code >= 0xe000 && code <= 0xfffd)
    ) {
      cleaned += value[i] ?? '';
    }
  }
  return cleaned
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/** 0-based 列索引转 Excel 列字母（0 -> A, 25 -> Z, 26 -> AA）。 */
export function toExcelColumnLetter(colIndex: number): string {
  let out = '';
  let n = colIndex + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

export function toExcelCellRef(rowIndex: number, colIndex: number): string {
  return `${toExcelColumnLetter(colIndex)}${rowIndex + 1}`;
}

function sanitizeUniqueSheetName(raw: string | undefined, index: number, used: Set<string>): string {
  const base = ((raw ?? `Sheet${index + 1}`)
    .replace(/[\\/*?:[\]]/g, '_')
    .replace(/^'+|'+$/g, '')
    .trim() || `Sheet${index + 1}`).slice(0, 31);
  let candidate = base;
  let seq = 2;
  while (used.has(candidate.toLowerCase())) {
    const suffix = `_${seq}`;
    candidate = `${base.slice(0, Math.max(1, 31 - suffix.length))}${suffix}`;
    seq += 1;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

function estimateDisplayWidth(text: string): number {
  let width = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    width += code > 0x2e7f ? 2.1 : 1.05;
  }
  return Math.ceil(width);
}

/**
 * 样式索引约定（与 `buildWorkbookStylesXml` 一一对应）：
 * 0 = 默认正文；1 = 加粗底纹表头；2 = 加粗汇总文本；
 * 3 = 货币数字 `#,##0.00`；4 = 百分比 `0.00%`；5 = ISO 日期 `yyyy-mm-dd`；
 * 6 = 加粗汇总货币；7 = 加粗汇总百分比。
 */
const STYLE_DEFAULT = 0;
const STYLE_HEADER = 1;
const STYLE_SUMMARY_TEXT = 2;
const STYLE_CURRENCY = 3;
const STYLE_PERCENT = 4;
const STYLE_DATE = 5;
const STYLE_SUMMARY_CURRENCY = 6;
const STYLE_SUMMARY_PERCENT = 7;

function buildWorkbookStylesXml(): string {
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="3">' +
    '<numFmt numFmtId="164" formatCode="#,##0.00"/>' +
    '<numFmt numFmtId="165" formatCode="0.00%"/>' +
    '<numFmt numFmtId="166" formatCode="yyyy-mm-dd"/>' +
    '</numFmts>' +
    '<fonts count="2">' +
    '<font><sz val="11"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="11"/><name val="Calibri"/></font>' +
    '</fonts>' +
    '<fills count="4">' +
    '<fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF2F3F5"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFAFAFB"/><bgColor indexed="64"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="3">' +
    '<border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left/><right/><top/><bottom style="thin"><color rgb="FFD9D9D9"/></bottom><diagonal/></border>' +
    '<border><left/><right/><top style="thin"><color rgb="FFD9D9D9"/></top><bottom/><diagonal/></border>' +
    '</borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="8">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right"/></xf>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right"/></xf>' +
    '<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="164" fontId="1" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>' +
    '<xf numFmtId="165" fontId="1" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>'
  );
}

function inlineStrCell(ref: string, text: string, styleIdx = STYLE_DEFAULT): string {
  const escaped = escapeXml(text);
  const preserve = /^\s|\s$/.test(text) ? ' xml:space="preserve"' : '';
  const sAttr = styleIdx > 0 ? ` s="${styleIdx}"` : '';
  return `<c r="${ref}" t="inlineStr"${sAttr}><is><t${preserve}>${escaped}</t></is></c>`;
}

function numericCell(ref: string, num: number, styleIdx = STYLE_DEFAULT, formula?: string): string {
  const sAttr = styleIdx > 0 ? ` s="${styleIdx}"` : '';
  const fNode = formula ? `<f>${escapeXml(formula)}</f>` : '';
  return `<c r="${ref}"${sAttr}>${fNode}<v>${num}</v></c>`;
}

function parseIsoDateToExcelSerial(raw: unknown): number | null {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.getTime() / 86_400_000 + 25569;
  }
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    const ms = Date.parse(`${raw.trim()}T00:00:00.000Z`);
    if (Number.isFinite(ms)) return ms / 86_400_000 + 25569;
  }
  return null;
}

interface HeaderGridBuildResult {
  headerRowsCount: number;
  headerRowsXml: string[];
  merges: TableXlsxMergeRange[];
}

function buildSheetHeaderRows(
  columns: readonly ResolvedExportColumn[],
  columnGroups: readonly AutoTableColumnGroup[] | undefined,
  neutralize: boolean,
): HeaderGridBuildResult {
  const colIndexByKey = new Map<string, number>();
  columns.forEach((col, idx) => colIndexByKey.set(col.field.key, idx));

  if (!columnGroups || columnGroups.length === 0) {
    const cells = columns.map((col, cIdx) => inlineStrCell(toExcelCellRef(0, cIdx), col.header, STYLE_HEADER));
    return {
      headerRowsCount: 1,
      headerRowsXml: [`<row r="1" ht="22" customHeight="1">${cells.join('')}</row>`],
      merges: [],
    };
  }

  // 构建 2 层分组表头（父分组行 + 叶子列行），未归组列纵向合并 2 行
  const parentTitleByCol = new Map<number, string>();
  const merges: TableXlsxMergeRange[] = [];

  function collectLeafIndices(group: AutoTableColumnGroup): number[] {
    const indices: number[] = [];
    for (const child of group.children) {
      if (typeof child === 'string') {
        const idx = colIndexByKey.get(child);
        if (idx !== undefined) indices.push(idx);
      } else {
        indices.push(...collectLeafIndices(child));
      }
    }
    return indices;
  }

  for (const grp of columnGroups) {
    const indices = collectLeafIndices(grp).sort((a, b) => a - b);
    const first = indices[0];
    const last = indices[indices.length - 1];
    if (first === undefined || last === undefined) continue;
    const isContiguous = last - first + 1 === indices.length;
    const safeLabel = neutralize ? String(protectSpreadsheetCell(grp.label)) : grp.label;
    if (isContiguous) {
      for (const idx of indices) parentTitleByCol.set(idx, safeLabel);
      if (last > first) {
        merges.push({ startRow: 0, startCol: first, endRow: 0, endCol: last });
      }
    }
  }

  if (parentTitleByCol.size === 0) {
    const cells = columns.map((col, cIdx) => inlineStrCell(toExcelCellRef(0, cIdx), col.header, STYLE_HEADER));
    return {
      headerRowsCount: 1,
      headerRowsXml: [`<row r="1" ht="22" customHeight="1">${cells.join('')}</row>`],
      merges: [],
    };
  }

  const row0Cells: string[] = [];
  const row1Cells: string[] = [];
  columns.forEach((col, cIdx) => {
    const grpLabel = parentTitleByCol.get(cIdx);
    if (grpLabel !== undefined) {
      row0Cells.push(inlineStrCell(toExcelCellRef(0, cIdx), grpLabel, STYLE_HEADER));
      row1Cells.push(inlineStrCell(toExcelCellRef(1, cIdx), col.header, STYLE_HEADER));
    } else {
      row0Cells.push(inlineStrCell(toExcelCellRef(0, cIdx), col.header, STYLE_HEADER));
      row1Cells.push(inlineStrCell(toExcelCellRef(1, cIdx), '', STYLE_HEADER));
      merges.push({ startRow: 0, startCol: cIdx, endRow: 1, endCol: cIdx });
    }
  });

  return {
    headerRowsCount: 2,
    headerRowsXml: [
      `<row r="1" ht="22" customHeight="1">${row0Cells.join('')}</row>`,
      `<row r="2" ht="22" customHeight="1">${row1Cells.join('')}</row>`,
    ],
    merges,
  };
}

function computeSummaryNumericAndFormula(
  rows: readonly Record<string, unknown>[],
  spec: TableExportSummaryColumn,
  colIndex: number,
  firstDataExcelRow: number,
  lastDataExcelRow: number,
  allowFormula: boolean,
): { kind: 'number'; value: number; formula?: string | undefined } | { kind: 'text'; value: string } {
  if ('render' in spec) {
    const rendered = spec.render([...rows]);
    if (typeof rendered === 'number' && Number.isFinite(rendered)) {
      return { kind: 'number', value: rendered };
    }
    return { kind: 'text', value: String(rendered) };
  }

  const nums: number[] = [];
  for (const r of rows) {
    const raw = r[spec.key];
    const n = typeof raw === 'number' ? raw : Number(raw);
    if (raw !== null && raw !== undefined && raw !== '' && Number.isFinite(n)) nums.push(n);
  }
  let val = 0;
  if (spec.type === 'count') val = rows.length;
  else if (nums.length > 0) {
    if (spec.type === 'sum') val = nums.reduce((a, b) => a + b, 0);
    else if (spec.type === 'avg') val = nums.reduce((a, b) => a + b, 0) / nums.length;
    else if (spec.type === 'min') val = Math.min(...nums);
    else if (spec.type === 'max') val = Math.max(...nums);
  }
  if (spec.precision !== undefined) {
    val = Number(val.toFixed(spec.precision));
  }
  if (spec.prefix || spec.suffix) {
    return { kind: 'text', value: `${spec.prefix ?? ''}${val}${spec.suffix ?? ''}` };
  }

  const colLetter = toExcelColumnLetter(colIndex);
  const rangeRef = `${colLetter}${firstDataExcelRow}:${colLetter}${lastDataExcelRow}`;
  const fnName =
    spec.type === 'sum'
      ? 'SUM'
      : spec.type === 'avg'
        ? 'AVERAGE'
        : spec.type === 'min'
          ? 'MIN'
          : spec.type === 'max'
            ? 'MAX'
            : 'COUNTA';

  return {
    kind: 'number',
    value: val,
    ...(allowFormula && lastDataExcelRow >= firstDataExcelRow ? { formula: `${fnName}(${rangeRef})` } : {}),
  };
}

function buildStyledWorksheetXml(spec: TableXlsxSheetSpec): string {
  const neutralize = spec.neutralizeFormulas ?? true;
  const wrapStr = (val: string): string => (neutralize ? String(protectSpreadsheetCell(val)) : val);

  const columns = resolveVisibleExportColumns(spec.fields, {
    columnsState: spec.columnsState,
    columnOrder: spec.columnOrder,
    columnVisibility: spec.columnVisibility,
    neutralizeFormulas: neutralize,
  });

  if (columns.length === 0) {
    return (
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData/></worksheet>'
    );
  }

  const headerBuild = buildSheetHeaderRows(columns, spec.columnGroups, neutralize);
  const headerOffset = headerBuild.headerRowsCount;
  const merges: TableXlsxMergeRange[] = [...headerBuild.merges];
  const colMaxWidths = columns.map((c) => Math.max(10, estimateDisplayWidth(c.header) + 3));

  // 计算数据区单元格合并矩阵（支持 autoRowSpan / 自定义 cellSpan）
  const leafIds = columns.map((c) => c.field.key);
  const fieldsByKey = new Map<string, FieldDefinition>(
    columns.map((c) => [
      c.field.key,
      { key: c.field.key, label: c.field.label, type: (c.field.type ?? 'text') as FieldDefinition['type'] },
    ]),
  );
  const spanMatrix = computeCellSpanMatrix(spec.rows, leafIds, fieldsByKey, spec.cellSpan);
  for (let rIdx = 0; rIdx < spec.rows.length; rIdx += 1) {
    for (let cIdx = 0; cIdx < leafIds.length; cIdx += 1) {
      const colId = leafIds[cIdx] ?? '';
      const span = spanMatrix.get(`${rIdx}:${colId}`);
      if (span && !span.covered && (span.rowSpan > 1 || span.colSpan > 1)) {
        merges.push({
          startRow: headerOffset + rIdx,
          startCol: cIdx,
          endRow: headerOffset + rIdx + span.rowSpan - 1,
          endCol: cIdx + span.colSpan - 1,
        });
      }
    }
  }

  const bodyRowsXml: string[] = [];
  for (let rIdx = 0; rIdx < spec.rows.length; rIdx += 1) {
    const row = spec.rows[rIdx] ?? {};
    const sheetRowIdx = headerOffset + rIdx;
    const cellsXml: string[] = [];

    for (let cIdx = 0; cIdx < columns.length; cIdx += 1) {
      const col = columns[cIdx];
      if (!col) continue;
      const ref = toExcelCellRef(sheetRowIdx, cIdx);
      const span = spanMatrix.get(`${rIdx}:${col.field.key}`);
      if (span?.covered) {
        continue;
      }

      const rawVal = row[col.field.key];
      const effectiveType = col.field.valueType ?? col.field.type;

      // 优先保留真实数值样式（货币、百分比、日期、数字），无自定义 exportFormatter 与枚举覆盖时写入数值类型
      const hasEnumOrFormatter = Boolean(
        col.field.exportFormatter || col.field.valueEnum || (col.field.options && col.field.options.length > 0),
      );

      if (!hasEnumOrFormatter && (effectiveType === 'currency' || effectiveType === 'money')) {
        const num = typeof rawVal === 'number' ? rawVal : Number(rawVal);
        if (rawVal !== null && rawVal !== undefined && rawVal !== '' && Number.isFinite(num)) {
          colMaxWidths[cIdx] = Math.max(colMaxWidths[cIdx] ?? 10, num.toFixed(2).length + 4);
          cellsXml.push(numericCell(ref, num, STYLE_CURRENCY));
          continue;
        }
      }

      if (!hasEnumOrFormatter && effectiveType === 'percent') {
        const num = typeof rawVal === 'number' ? rawVal : Number(rawVal);
        if (rawVal !== null && rawVal !== undefined && rawVal !== '' && Number.isFinite(num)) {
          const ratio = Math.abs(num) > 1 ? num / 100 : num;
          colMaxWidths[cIdx] = Math.max(colMaxWidths[cIdx] ?? 10, 10);
          cellsXml.push(numericCell(ref, ratio, STYLE_PERCENT));
          continue;
        }
      }

      if (!hasEnumOrFormatter && effectiveType === 'date') {
        const serial = parseIsoDateToExcelSerial(rawVal);
        if (serial !== null) {
          colMaxWidths[cIdx] = Math.max(colMaxWidths[cIdx] ?? 10, 13);
          cellsXml.push(numericCell(ref, serial, STYLE_DATE));
          continue;
        }
      }

      const formatted = formatTableExportCell(rawVal, col.field, row, rIdx, spec.columnEmptyText);
      if (formatted === null || formatted === undefined || formatted === '') continue;
      if (typeof formatted === 'number' && Number.isFinite(formatted)) {
        colMaxWidths[cIdx] = Math.max(colMaxWidths[cIdx] ?? 10, String(formatted).length + 3);
        cellsXml.push(numericCell(ref, formatted, STYLE_DEFAULT));
      } else if (typeof formatted === 'boolean') {
        cellsXml.push(`<c r="${ref}" t="b"><v>${formatted ? 1 : 0}</v></c>`);
      } else {
        const safeText = wrapStr(String(formatted));
        colMaxWidths[cIdx] = Math.max(colMaxWidths[cIdx] ?? 10, Math.min(60, estimateDisplayWidth(safeText) + 3));
        cellsXml.push(inlineStrCell(ref, safeText, STYLE_DEFAULT));
      }
    }

    bodyRowsXml.push(`<row r="${sheetRowIdx + 1}">${cellsXml.join('')}</row>`);
  }

  // 汇总行（支持真实 Excel 公式 + 预计算值）
  if (spec.summaryColumns && spec.summaryColumns.length > 0 && spec.rows.length > 0) {
    const summaryByKey = new Map(spec.summaryColumns.map((s) => [s.key, s]));
    const summarySheetRowIdx = headerOffset + spec.rows.length;
    const firstDataExcelRow = headerOffset + 1;
    const lastDataExcelRow = headerOffset + spec.rows.length;
    const allowFormula = spec.useFormulaSummary !== false;
    const summaryCells: string[] = [];

    columns.forEach((col, cIdx) => {
      const ref = toExcelCellRef(summarySheetRowIdx, cIdx);
      const item = summaryByKey.get(col.field.key);
      const effectiveType = col.field.valueType ?? col.field.type;
      if (item) {
        const res = computeSummaryNumericAndFormula(
          spec.rows,
          item,
          cIdx,
          firstDataExcelRow,
          lastDataExcelRow,
          allowFormula,
        );
        if (res.kind === 'number') {
          const sIdx =
            effectiveType === 'currency' || effectiveType === 'money'
              ? STYLE_SUMMARY_CURRENCY
              : effectiveType === 'percent'
                ? STYLE_SUMMARY_PERCENT
                : STYLE_SUMMARY_TEXT;
          const outVal =
            effectiveType === 'percent' && !res.formula && Math.abs(res.value) > 1 ? res.value / 100 : res.value;
          summaryCells.push(numericCell(ref, outVal, sIdx, res.formula));
        } else {
          summaryCells.push(inlineStrCell(ref, wrapStr(res.value), STYLE_SUMMARY_TEXT));
        }
      } else if (cIdx === 0) {
        summaryCells.push(inlineStrCell(ref, wrapStr(spec.summaryLabel ?? 'Total'), STYLE_SUMMARY_TEXT));
      } else {
        summaryCells.push(inlineStrCell(ref, '', STYLE_SUMMARY_TEXT));
      }
    });

    bodyRowsXml.push(`<row r="${summarySheetRowIdx + 1}" ht="20" customHeight="1">${summaryCells.join('')}</row>`);
  }

  const freezeXml =
    spec.freezeHeader !== false
      ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${headerOffset}" topLeftCell="A${headerOffset + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
      : '';

  const colsXml =
    spec.autoColumnWidth !== false
      ? `<cols>${colMaxWidths
          .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${Math.min(60, Math.max(10, w))}" customWidth="1"/>`)
          .join('')}</cols>`
      : '';

  const mergesXml =
    merges.length > 0
      ? `<mergeCells count="${merges.length}">${merges
          .map((m) => `<mergeCell ref="${toExcelCellRef(m.startRow, m.startCol)}:${toExcelCellRef(m.endRow, m.endCol)}"/>`)
          .join('')}</mergeCells>`
      : '';

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    freezeXml +
    colsXml +
    `<sheetData>${headerBuild.headerRowsXml.join('')}${bodyRowsXml.join('')}</sheetData>` +
    mergesXml +
    '</worksheet>'
  );
}

/**
 * 构建包含一个或多个样式化工作表的标准 OOXML `.xlsx` 字节流（`Uint8Array`）。
 */
export function buildStyledMultiSheetXlsxBytes(options: BuildMultiSheetXlsxOptions): Uint8Array {
  const specs = options.sheets.length > 0 ? options.sheets : [{ sheetName: 'Sheet1', rows: [], fields: [] }];
  const usedNames = new Set<string>();
  const resolvedSheets = specs.map((spec, idx) => ({
    name: sanitizeUniqueSheetName(spec.sheetName, idx, usedNames),
    xml: buildStyledWorksheetXml(spec),
    sheetId: idx + 1,
    relId: `rId${idx + 1}`,
    partPath: `xl/worksheets/sheet${idx + 1}.xml`,
    relTarget: `worksheets/sheet${idx + 1}.xml`,
  }));

  const stylesRelId = `rId${resolvedSheets.length + 1}`;

  const contentTypesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    resolvedSheets
      .map(
        (s) =>
          `<Override PartName="/${s.partPath}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
      )
      .join('') +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '</Types>';

  const rootRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  const workbookXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheets>${resolvedSheets
      .map((s) => `<sheet name="${escapeXml(s.name)}" sheetId="${s.sheetId}" r:id="${s.relId}"/>`)
      .join('')}</sheets>` +
    '</workbook>';

  const workbookRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    resolvedSheets
      .map(
        (s) =>
          `<Relationship Id="${s.relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="${s.relTarget}"/>`,
      )
      .join('') +
    `<Relationship Id="${stylesRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    '</Relationships>';

  const entries: ZipFileEntry[] = [
    { name: '[Content_Types].xml', data: utf8Encoder.encode(contentTypesXml) },
    { name: '_rels/.rels', data: utf8Encoder.encode(rootRelsXml) },
    { name: 'xl/workbook.xml', data: utf8Encoder.encode(workbookXml) },
    { name: 'xl/_rels/workbook.xml.rels', data: utf8Encoder.encode(workbookRelsXml) },
    { name: 'xl/styles.xml', data: utf8Encoder.encode(buildWorkbookStylesXml()) },
    ...resolvedSheets.map((s) => ({ name: s.partPath, data: utf8Encoder.encode(s.xml) })),
  ];

  return packZipStore(entries);
}

/** 单工作表便捷序列化函数：直接输出样式化 `.xlsx` 二进制字节流。 */
export function serializeTableExportXlsx(spec: TableXlsxSheetSpec): Uint8Array {
  return buildStyledMultiSheetXlsxBytes({ sheets: [spec] });
}

/** 浏览器端触发样式化 `.xlsx` 文件下载（纯 Node SSR 下安全跳过）。 */
export function downloadTableExportXlsx(bytes: Uint8Array, fileName = 'export.xlsx'): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return;
  }
  const safeName = fileName.toLowerCase().endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  const blob = new Blob([copy], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeName;
  anchor.rel = 'noopener';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
