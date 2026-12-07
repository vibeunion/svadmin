import {
  invalidImportPreviewFailure,
  parseCSV,
  toCsv,
  type FieldDefinition,
  type ImportPreviewResult,
} from '@svadmin/core';
import { parseContractCreateInput } from '@svadmin/core/resource-contract';

/** 仅用于标记文件读取或 JSON 语法异常，避免把浏览器原始诊断展示给用户。 */
export class ImportFileReadError extends Error {}

export async function readImportFileText(file: File): Promise<string> {
  try {
    return await file.text();
  } catch {
    throw new ImportFileReadError();
  }
}

export function parseImportJsonText(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new ImportFileReadError();
  }
}

export function parseImportFileRecords(options: {
  fileName: string;
  cleanText: string;
  maxRows: number;
  limitMessage: string;
}): { headers: string[]; rows: unknown[][] } {
  const { fileName, cleanText, maxRows, limitMessage } = options;
  const lower = fileName.toLowerCase();

  if (lower.endsWith('.json')) {
    const json: unknown = parseImportJsonText(cleanText);
    if (Array.isArray(json) && json.length > maxRows) throw new Error(limitMessage);
    if (
      !Array.isArray(json) ||
      json.length === 0 ||
      json.some((item) => typeof item !== 'object' || item === null || Array.isArray(item))
    ) {
      throw new Error('The JSON file must contain a non-empty array of records.');
    }
    const records = json as Record<string, unknown>[];
    if (records.length > maxRows) throw new Error(limitMessage);
    const keys = [...new Set(records.flatMap((item) => Object.keys(item)))];
    if (keys.length === 0) throw new Error('The import file has no columns.');
    return {
      headers: keys,
      rows: records.map((item) => keys.map((key) => item[key])),
    };
  }

  if (lower.endsWith('.csv')) {
    const rows = parseCSV(cleanText);
    const firstRow = rows[0];
    if (!firstRow || firstRow.length === 0 || firstRow.every((cell) => !cell.trim())) {
      throw new Error('The CSV file has no header row.');
    }
    if (firstRow.some((header) => !header.trim()) || new Set(firstRow).size !== firstRow.length) {
      throw new Error('CSV column names must be non-empty and unique.');
    }
    const records = rows.slice(1).filter((r: string[]) => r.some((cell: string) => cell.trim().length > 0));
    if (records.length === 0) throw new Error('The import file has no records.');
    if (records.length > maxRows) throw new Error(limitMessage);
    if (records.some((row) => row.length !== firstRow.length)) {
      throw new Error('The CSV file contains rows with inconsistent column counts.');
    }
    return { headers: firstRow, rows: records };
  }

  throw new Error('Only CSV and JSON files are supported.');
}

export function buildAutoColumnMapping(
  headers: readonly string[],
  availableFields: readonly FieldDefinition[],
): Record<string, string> {
  const initialMapping: Record<string, string> = {};
  for (const h of headers) {
    const normalized = h.toLowerCase().trim().replace(/[-_]/g, '');
    const match = availableFields.find(
      (f) =>
        f.key.toLowerCase().replace(/[-_]/g, '') === normalized ||
        f.label.toLowerCase().replace(/[-_]/g, '') === normalized,
    );
    initialMapping[h] = match ? match.key : '';
  }
  return initialMapping;
}

export function mapImportRecordRow(options: {
  row: Record<string, unknown>;
  rawHeaders: readonly string[];
  columnMapping: Readonly<Record<string, string>>;
  availableFields: readonly FieldDefinition[];
  isCsvFile: boolean;
}): Record<string, unknown> {
  const { row, rawHeaders, columnMapping, availableFields, isCsvFile } = options;
  const record: Record<string, unknown> = {};
  rawHeaders.forEach((header) => {
    const targetFieldKey = columnMapping[header];
    if (!targetFieldKey) return;
    const fieldDef = availableFields.find((f) => f.key === targetFieldKey);
    let val: unknown = row[header];
    if (typeof val === 'string') {
      if (fieldDef?.type === 'number' || fieldDef?.type === 'currency' || fieldDef?.type === 'percent') {
        const num = val.trim() === '' ? NaN : Number(val);
        val = val.trim() === '' ? undefined : Number.isFinite(num) ? num : val;
      } else if (fieldDef?.type === 'boolean') {
        const normalized = val.trim().toLowerCase();
        if (['true', '1', 'yes', '是'].includes(normalized)) val = true;
        else if (['false', '0', 'no', '否'].includes(normalized)) val = false;
      } else if (fieldDef?.type === 'select' && fieldDef.options && isCsvFile) {
        const matches = fieldDef.options.filter((option) => String(option.value) === val);
        const match = matches[0];
        if (matches.length !== 1 || !match || match.disabled) throw new Error('Invalid import option.');
        val = match.value;
      } else if (fieldDef?.type === 'json' && isCsvFile) {
        val = JSON.parse(val);
      }
    }
    if (val !== undefined) {
      Object.defineProperty(record, targetFieldKey, { value: val, enumerable: true });
    }
  });
  return record;
}

export function snapshotImportPreviewResult(result: ImportPreviewResult): ImportPreviewResult {
  const failedRows = result.failedRows.map((failure) =>
    Object.freeze({
      row: failure.row,
      error: failure.error,
    }),
  );
  Object.freeze(failedRows);
  return Object.freeze({
    totalRows: result.totalRows,
    importableRows: result.importableRows,
    failedRows,
  });
}

export function evaluateMappedImportRows(
  rawRows: readonly unknown[][],
  resourceContract: Parameters<typeof parseContractCreateInput>[0],
  mapSourceRow: (source: unknown[]) => Record<string, unknown>,
): ImportPreviewResult {
  const failedRows: ImportPreviewResult['failedRows'] = [];
  for (const [index, source] of rawRows.entries()) {
    try {
      parseContractCreateInput(resourceContract, mapSourceRow(source));
    } catch {
      failedRows.push(invalidImportPreviewFailure(index + 1));
    }
  }
  return snapshotImportPreviewResult({
    totalRows: rawRows.length,
    importableRows: rawRows.length - failedRows.length,
    failedRows,
  });
}

export function firstInvalidMappedImportRow(
  rawRows: readonly unknown[][],
  resourceContract: Parameters<typeof parseContractCreateInput>[0],
  mapSourceRow: (source: unknown[]) => Record<string, unknown>,
): number | undefined {
  for (const [index, source] of rawRows.entries()) {
    try {
      parseContractCreateInput(resourceContract, mapSourceRow(source));
    } catch {
      return index + 1;
    }
  }
  return undefined;
}

export function extractImportFailureRow(error: unknown, maxRows: number): number | undefined {
  try {
    if (typeof error !== 'object' || error === null) return undefined;
    const details: unknown = Object.getOwnPropertyDescriptor(error, 'details')?.value;
    if (typeof details !== 'object' || details === null) return undefined;
    const row: unknown = Object.getOwnPropertyDescriptor(details, 'row')?.value;
    return typeof row === 'number' && Number.isSafeInteger(row) && row >= 1 && row <= maxRows ? row : undefined;
  } catch {
    return undefined;
  }
}

export function formatImportFailureMessage(
  error: unknown,
  maxRows: number,
  t: (key: string, params?: Record<string, string | number>) => string,
  row?: number,
): string {
  let code: unknown;
  try {
    if (typeof error === 'object' && error !== null) {
      code = Object.getOwnPropertyDescriptor(error, 'code')?.value;
    }
  } catch {
    /* 错误对象属于不可信诊断来源。 */
  }
  if (code === 'IMPORT_LIMIT_EXCEEDED') return t('import.limit');
  if (code === 'INVALID_RESOURCE_INPUT') {
    const failedRow = row ?? extractImportFailureRow(error, maxRows);
    if (failedRow !== undefined) return t('import.invalidRow', { row: failedRow });
  }
  return t('common.operationFailed', { defaultValue: 'Import failed' });
}

export function downloadImportErrorCsv(
  failedRecords: readonly { row: Record<string, unknown>; error: string }[],
  resourceName: string,
): void {
  if (failedRecords.length === 0 || typeof document === 'undefined') return;
  const errorRows = failedRecords.map((f) => ({
    ...f.row,
    _error_reason: f.error,
  }));
  const csvContent = toCsv(errorRows);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeResourceName =
    resourceName
      .replace(/[^A-Za-z0-9._-]+/g, '-')
      .replace(/^[._-]+/, '')
      .slice(0, 100)
      .replace(/[._-]+$/, '') || 'resource';
  link.download = `${safeResourceName}-import-errors.csv`;
  try {
    link.click();
  } finally {
    // 浏览器需要在 click 返回后仍能读取对象 URL，延迟回收避免空下载。
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}
