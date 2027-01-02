// Pure export formatting helpers with no Svelte rune or browser API dependencies except downloadData.
// These helpers can be tested directly with bun:test.

import { serializeDelimitedField, serializeDelimitedRows } from './delimited-text';
import {
  downloadExportArtifact,
  safeArtifactUrl,
  snapshotExportTaskResult,
  type ExportFormat,
  type ExportTaskResult,
} from './export-task-contract';
import {
  collectRecordFieldNames,
  escapeXmlText,
  toXlsxBytes,
  type ToXlsxBytesOptions,
} from './ooxml-xlsx';
import { toPdfBytes, type ToPdfBytesOptions } from './pdf-export';

export {
  downloadExportArtifact,
  safeArtifactUrl,
  snapshotExportTaskResult,
  toXlsxBytes,
  toPdfBytes,
};
export type { ExportFormat, ExportTaskResult, ToXlsxBytesOptions, ToPdfBytesOptions };

/** 电子表格公式注入前缀检测：含可选前导空白后的 `=`, `+`, `-`, `@`, `\t`, `\r`。 */
const CSV_FORMULA_INJECTION_RE = /^\s*[=+\-@\t\r]/;

function neutralizeCsvFormula(value: string): string {
  return CSV_FORMULA_INJECTION_RE.test(value) ? `'${value}` : value;
}

/** Escapes a CSV field via the zero-dependency RFC 4180 serializer and prevents spreadsheet formula injection. */
export function escapeCsvField(fieldValue: string): string {
  if (fieldValue === '') return '';
  const safeValue = neutralizeCsvFormula(fieldValue);
  return serializeDelimitedField(safeValue, { delimiter: ',' });
}

/** Converts records to a CSV string using the zero-dependency RFC 4180 serializer and union of all record keys. */
export function toCsv(records: Record<string, unknown>[]): string {
  if (records.length === 0) return '';
  const fieldNames = collectRecordFieldNames(records);
  if (fieldNames.length === 0) return '';

  const fields = fieldNames.map(neutralizeCsvFormula);
  const data = records.map((record) =>
    fieldNames.map((fieldName) => {
      const rawFieldValue = record[fieldName];
      if (rawFieldValue === null || rawFieldValue === undefined) return '';
      if (typeof rawFieldValue === 'number') {
        // 原生有限数值（含负数如 -42）保持数值文本，不做公式单引号转义
        return Number.isFinite(rawFieldValue) ? String(rawFieldValue) : '';
      }
      if (typeof rawFieldValue === 'boolean') return String(rawFieldValue);
      const serialized = typeof rawFieldValue === 'object'
        ? JSON.stringify(rawFieldValue)
        : String(rawFieldValue);
      return neutralizeCsvFormula(serialized);
    }),
  );

  return serializeDelimitedRows([fields, ...data], { delimiter: ',', newline: '\n' });
}

/** Converts records to a formatted JSON string. */
export function toJson(records: Record<string, unknown>[]): string {
  return JSON.stringify(records, null, 2);
}

/**
 * 按完整 Unicode 码点清理非法 XML 1.0 控制字符并转义 XML 实体（保留 Emoji 与 CJK 扩展区代理对）。
 */
export function escapeXml(xmlValue: string): string {
  return escapeXmlText(xmlValue);
}

/**
 * Generates a SpreadsheetML XML document preserving full Unicode surrogate pairs and all record keys.
 */
export function toXlsx(records: Record<string, unknown>[]): string {
  if (records.length === 0) return '';
  const fieldNames = collectRecordFieldNames(records);
  if (fieldNames.length === 0) return '';

  const headerCells = fieldNames.map(fieldName => `<Cell><Data ss:Type="String">${escapeXml(fieldName)}</Data></Cell>`).join('');
  const dataRows = records.map(record =>
    `<Row>${fieldNames.map(fieldName => {
      const fieldValue = record[fieldName];
      if (fieldValue === null || fieldValue === undefined) return '<Cell><Data ss:Type="String"></Data></Cell>';
      if (typeof fieldValue === 'number' && Number.isFinite(fieldValue)) return `<Cell><Data ss:Type="Number">${fieldValue}</Data></Cell>`;
      if (typeof fieldValue === 'boolean') return `<Cell><Data ss:Type="Boolean">${fieldValue ? 1 : 0}</Data></Cell>`;
      const serializedValue = typeof fieldValue === 'object' ? JSON.stringify(fieldValue) : String(fieldValue);
      return `<Cell><Data ss:Type="String">${escapeXml(serializedValue)}</Data></Cell>`;
    }).join('')}</Row>`
  ).join('\n');

  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="Export">
  <Table>
   <Row>${headerCells}</Row>
${dataRows}
  </Table>
 </Worksheet>
</Workbook>`;
}

function toExactArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

/**
 * Downloads records in the requested format.
 * Requires the browser document API, which must be mocked in Node or bun:test.
 */
export function downloadData(
  records: Record<string, unknown>[],
  resource: string,
  format: ExportFormat = 'csv',
): void {
  if (records.length === 0) return;
  if (typeof document === 'undefined') return;

  let blob: Blob;
  let extension: string;

  switch (format) {
    case 'json':
      blob = new Blob(['\uFEFF' + toJson(records)], { type: 'application/json;charset=utf-8;' });
      extension = 'json';
      break;
    case 'xlsx':
      blob = new Blob([toExactArrayBuffer(toXlsxBytes(records, { sheetName: resource }))], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      extension = 'xlsx';
      break;
    case 'pdf':
      blob = new Blob([toExactArrayBuffer(toPdfBytes(records, { title: resource }))], {
        type: 'application/pdf',
      });
      extension = 'pdf';
      break;
    case 'csv':
    default:
      blob = new Blob(['\uFEFF' + toCsv(records)], { type: 'text/csv;charset=utf-8;' });
      extension = 'csv';
      break;
  }

  const url = URL.createObjectURL(blob);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.href = url;
  downloadAnchor.download = `${resource}_export.${extension}`;
  downloadAnchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
