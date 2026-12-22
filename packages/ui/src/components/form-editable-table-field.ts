import type { FieldDefinition } from '@svadmin/core';
import type { EditableTableColumn } from './editable-table-helpers.js';

export interface FormEditableTableError {
  readonly rowIndex: number;
  readonly rowNumber: number;
  readonly rowKey: string | number;
  readonly columnKey: string;
  readonly label: string;
  readonly message: string;
  readonly descriptor: string;
}

export type EditableTableRowsValidator = (
  rows: readonly Record<string, unknown>[],
  columns: readonly EditableTableColumn[],
) => string | Readonly<Record<string, string>> | null | undefined;

export interface ValidateEditableTableRowsOptions {
  readonly rowKey?: string | undefined;
  readonly required?: boolean | undefined;
  readonly fieldLabel?: string | undefined;
  readonly validateRows?: EditableTableRowsValidator | undefined;
}

export interface ValidateEditableTableRowsResult {
  readonly valid: boolean;
  readonly errors: readonly FormEditableTableError[];
  readonly message: string | undefined;
  readonly cellErrors: Readonly<Record<string, string>>;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function resolveEditableTableFieldColumns(field: FieldDefinition): EditableTableColumn[] {
  const raw = field as unknown as Record<string, unknown>;
  const fieldProps = asRecord(raw['fieldProps']);
  const candidates = [
    raw['columns'],
    raw['editableColumns'],
    fieldProps?.['columns'],
    asRecord(raw['props'])?.['columns'],
  ];
  for (const candidate of candidates) {
    if (!Array.isArray(candidate)) continue;
    const columns: EditableTableColumn[] = [];
    for (const entry of candidate) {
      const rec = asRecord(entry);
      if (!rec || typeof rec['key'] !== 'string' || !rec['key']) continue;
      const key = rec['key'];
      const label = typeof rec['label'] === 'string' ? rec['label'] : key;
      columns.push({ ...(rec as unknown as EditableTableColumn), key, label });
    }
    if (columns.length > 0) return columns;
  }
  return [];
}

export function resolveEditableTableFieldRowKey(field: FieldDefinition): string {
  const raw = field as unknown as Record<string, unknown>;
  const fieldProps = asRecord(raw['fieldProps']);
  const candidate = raw['rowKey'] ?? fieldProps?.['rowKey'];
  return typeof candidate === 'string' && candidate.length > 0 ? candidate : 'id';
}

export function resolveEditableTableRowsValidator(
  field: FieldDefinition,
  explicit?: EditableTableRowsValidator | undefined,
): EditableTableRowsValidator | undefined {
  if (explicit) return explicit;
  const raw = field as unknown as Record<string, unknown>;
  const fieldProps = asRecord(raw['fieldProps']);
  const candidate = raw['validateRows'] ?? fieldProps?.['validateRows'];
  return typeof candidate === 'function' ? (candidate as EditableTableRowsValidator) : undefined;
}

function isMissingRequired(value: unknown): boolean {
  return value === undefined
    || value === null
    || (typeof value === 'string' && value.trim() === '');
}

function rowKeyValue(
  row: Record<string, unknown>,
  rowIndex: number,
  rowKey: string,
): string | number {
  const candidate = row[rowKey];
  return typeof candidate === 'string' || typeof candidate === 'number' ? candidate : rowIndex;
}

function parseValidatorKey(
  key: string,
  rows: readonly Record<string, unknown>[],
  rowKey: string,
): { rowIndex: number; columnKey: string } | undefined {
  const separators = [':', '.', '|'];
  for (const separator of separators) {
    const idx = key.indexOf(separator);
    if (idx <= 0) continue;
    const prefix = key.slice(0, idx);
    const columnKey = key.slice(idx + 1);
    if (!columnKey) continue;
    const numeric = Number(prefix);
    if (Number.isInteger(numeric) && numeric >= 0) {
      const rowIndex = numeric >= 1 && numeric <= rows.length && rows[numeric - 1]
        ? numeric - 1
        : numeric;
      if (rowIndex >= 0 && rowIndex < Math.max(rows.length, 1)) return { rowIndex, columnKey };
    }
    const byKey = rows.findIndex((row, rowIndex) => String(rowKeyValue(row, rowIndex, rowKey)) === prefix);
    if (byKey >= 0) return { rowIndex: byKey, columnKey };
  }
  const numeric = Number(key);
  if (Number.isInteger(numeric) && numeric >= 0 && numeric < rows.length) return { rowIndex: numeric, columnKey: '' };
  return undefined;
}

export function validateEditableTableRows(
  columns: readonly EditableTableColumn[],
  rows: readonly Record<string, unknown>[],
  options: ValidateEditableTableRowsOptions = {},
): ValidateEditableTableRowsResult {
  const rowKey = options.rowKey ?? 'id';
  const errors: FormEditableTableError[] = [];
  const cellErrors: Record<string, string> = {};
  const fieldLabel = options.fieldLabel ?? 'Rows';

  function pushError(
    rowIndex: number,
    columnKey: string,
    label: string,
    message: string,
  ): void {
    const safeRowIndex = Math.max(0, rowIndex);
    const row = rows[safeRowIndex] ?? {};
    const rowNumber = safeRowIndex + 1;
    const descriptor = `Row ${rowNumber} - ${label}: ${message}`;
    const entry: FormEditableTableError = {
      rowIndex: safeRowIndex,
      rowNumber,
      rowKey: rowKeyValue(row, safeRowIndex, rowKey),
      columnKey,
      label,
      message,
      descriptor,
    };
    errors.push(entry);
    if (columnKey) cellErrors[`${safeRowIndex}.${columnKey}`] = message;
  }

  if (options.required && rows.length === 0) {
    const firstColumn = columns[0];
    pushError(0, firstColumn?.key ?? 'rows', fieldLabel, 'required');
  }

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex] ?? {};
    for (const column of columns) {
      const value = row[column.key];
      const label = column.label || column.key;
      let message: string | undefined;
      if (column.required && isMissingRequired(value)) {
        message = 'required';
      } else if (!isMissingRequired(value)) {
        const numericTypes = new Set(['number', 'currency', 'money', 'percent']);
        const type = column.valueType ?? column.type;
        if (numericTypes.has(type ?? '')) {
          const num = Number(value);
          if (column.min !== undefined && Number.isFinite(num) && num < column.min) {
            message = `must be greater than or equal to ${column.min}`;
          } else if (column.max !== undefined && Number.isFinite(num) && num > column.max) {
            message = `must be less than or equal to ${column.max}`;
          }
        }
        if (!message && column.pattern !== undefined) {
          const raw = column.pattern instanceof RegExp ? column.pattern : new RegExp(column.pattern);
          const regex = new RegExp(raw.source, raw.flags.replace('g', ''));
          if (!regex.test(String(value))) message = 'invalid format';
        }
      }
      if (!message && column.validate) {
        const verdict = column.validate(value, row);
        if (typeof verdict === 'string' && verdict.length > 0) message = verdict;
      }
      if (message) pushError(rowIndex, column.key, label, message);
    }
  }

  const validator = options.validateRows;
  if (validator) {
    const verdict = validator(rows, columns);
    if (typeof verdict === 'string' && verdict.trim()) {
      pushError(0, columns[0]?.key ?? 'rows', fieldLabel, verdict.trim());
    } else if (verdict && typeof verdict === 'object') {
      for (const [rawKey, rawMessage] of Object.entries(verdict)) {
        const message = typeof rawMessage === 'string' ? rawMessage.trim() : '';
        if (!message) continue;
        const parsed = parseValidatorKey(rawKey, rows, rowKey);
        const rowIndex = parsed?.rowIndex ?? 0;
        const columnKey = parsed?.columnKey ?? '';
        const column = columns.find((candidate) => candidate.key === columnKey);
        const label = column?.label || columnKey || fieldLabel;
        pushError(rowIndex, columnKey, label, message);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    message: errors[0]?.descriptor,
    cellErrors,
  };
}

export function formatEditableTableErrorDescriptor(error: FormEditableTableError): string {
  return error.descriptor;
}

export function validateEditableTableFields(
  fields: readonly FieldDefinition[],
  values: Record<string, unknown>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if ((field.type as string) !== 'editable-table') continue;
    const columns = resolveEditableTableFieldColumns(field);
    const rawRows = values[field.key];
    const rows = Array.isArray(rawRows)
      ? rawRows.filter(
          (entry): entry is Record<string, unknown> =>
            typeof entry === 'object' && entry !== null && !Array.isArray(entry),
        )
      : [];
    const result = validateEditableTableRows(columns, rows, {
      rowKey: resolveEditableTableFieldRowKey(field),
      required: field.required,
      fieldLabel: field.label || field.key,
      validateRows: resolveEditableTableRowsValidator(field),
    });
    if (!result.valid && result.message) errors[field.key] = result.message;
  }
  return errors;
}
