// Pure utility functions — no Svelte runtime dependency
// Extracted to enable unit testing with bun test

import { parseDelimitedRows } from './delimited-text';
import type { Filter, Sort, CrudOperator } from './types';
import { schemaIssues } from './schema-validation';

// ─── Table Helpers ────────────────────────────────────────────

/**
 * Get the current filter value for a field from a filter array.
 */
export function getDefaultFilter(
  columnName: string,
  filters?: Filter[],
  operatorType: CrudOperator = 'eq',
): unknown | undefined {
  if (!filters) return undefined;
  const filter = filters.find((f) => {
    if ('field' in f) {
      return f.field === columnName && f.operator === operatorType;
    }
    return false;
  });
  return filter && 'value' in filter ? filter.value : undefined;
}

/**
 * Get the current sort order for a field from a sorter array.
 */
export function getDefaultSortOrder(
  columnName: string,
  sorters?: Sort[],
): 'asc' | 'desc' | undefined {
  if (!sorters) return undefined;
  const sortItem = sorters.find((item) => item.field === columnName);
  return sortItem?.order as 'asc' | 'desc' | undefined;
}

/**
 * Merge two filter arrays, deduplicating by field+operator.
 */
export function unionFilters(
  permanentFilter: Filter[],
  newFilters: Filter[],
  prevFilters: Filter[] = [],
): Filter[] {
  const compareFilters = (a: Filter, b: Filter): boolean => {
    if ('field' in a && 'field' in b) {
      return a.field === b.field && a.operator === b.operator;
    }
    return false;
  };

  const result = [...prevFilters];

  for (const newFilter of newFilters) {
    const idx = result.findIndex((f) => compareFilters(f, newFilter));
    if (idx >= 0) {
      result[idx] = newFilter;
    } else {
      result.push(newFilter);
    }
  }

  for (const perm of permanentFilter) {
    const idx = result.findIndex((f) => compareFilters(f, perm));
    if (idx >= 0) {
      result[idx] = perm;
    } else {
      result.push(perm);
    }
  }

  return result.filter((f) => !('value' in f && f.value === undefined));
}

/**
 * Merge two sorter arrays, deduplicating by field.
 */
export function unionSorters(
  permanentSorters: Sort[],
  newSorters: Sort[],
): Sort[] {
  const result = [...newSorters];

  for (const perm of permanentSorters) {
    const idx = result.findIndex((s) => s.field === perm.field);
    if (idx >= 0) {
      result[idx] = perm;
    } else {
      result.push(perm);
    }
  }

  return result;
}

/**
 * Convert a File to a base64 data URL string.
 */
export function file2Base64(file: File | { uid?: string } & Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file as Blob);
    reader.addEventListener('load', () => {
      resolve(reader.result as string);
    });
    reader.addEventListener('error', () => {
      reject(reader.error);
    });
  });
}

/**
 * 清理未加引号 CSV 单元格两侧的 ASCII 空格，同时完整保留引号字段内部的空白与制表符。
 */
function normalizeUnquotedCsvPadding(csv: string): string {
  let out = '';
  let i = 0;
  const n = csv.length;
  while (i < n) {
    while (i < n && csv[i] === ' ') {
      i += 1;
    }
    if (i < n && csv[i] === '"') {
      out += '"';
      i += 1;
      while (i < n) {
        const ch = csv[i] ?? '';
        out += ch;
        i += 1;
        if (ch === '"') {
          if (i < n && csv[i] === '"') {
            out += '"';
            i += 1;
          } else {
            break;
          }
        }
      }
      while (i < n && csv[i] === ' ') {
        i += 1;
      }
      if (i < n && (csv[i] === ',' || csv[i] === '\n' || csv[i] === '\r')) {
        const sep = csv[i] ?? '';
        out += sep;
        i += 1;
        if (sep === '\r' && i < n && csv[i] === '\n') {
          out += '\n';
          i += 1;
        }
      }
    } else {
      let raw = '';
      while (i < n && csv[i] !== ',' && csv[i] !== '\n' && csv[i] !== '\r') {
        raw += csv[i] ?? '';
        i += 1;
      }
      out += raw.replace(/^ +| +$/g, '');
      if (i < n) {
        const sep = csv[i] ?? '';
        out += sep;
        i += 1;
        if (sep === '\r' && i < n && csv[i] === '\n') {
          out += '\n';
          i += 1;
        }
      }
    }
  }
  return out;
}

/** Parse full CSV text via the zero-dependency RFC 4180 parser, stripping leading UTF-8 BOM and respecting quoted multi-line fields. */
export function parseCSV(text: string): string[][] {
  const withoutBom = text.startsWith('\uFEFF') ? text.slice(1) : text;
  if (withoutBom === '') return [];
  const normalized = normalizeUnquotedCsvPadding(withoutBom);
  return parseDelimitedRows(normalized, {
    delimiter: ',',
    skipEmptyLines: false,
    strictQuotes: false,
  }).rows.filter((row) => row.some((v) => v !== ''));
}

// ─── TypeBox Validator Helper ───────────────────────────────────

/**
 * TypeBox validator interface matching Compile or Value.Errors
 */
export type TypeBoxValidatorLike = {
  Check?: (value: unknown) => boolean;
  Errors: (value: unknown) => Iterable<{
    path?: string; instancePath?: string; keyword?: string;
    params?: Record<string, unknown>; message: string;
  }>;
};

/**
 * Creates a synchronous form validator function specifically optimized for TypeBox
 * compiled validators (from Compile) or TypeBox value checks.
 *
 * @example
 * ```ts
 * import { Type } from 'typebox';
 * import { Compile } from 'typebox/compile';
 * import { createTypeBoxValidator, useForm } from '@svadmin/core';
 *
 * const userSchema = Type.Object({
 *   name: Type.String({ minLength: 2 }),
 *   email: Type.String({ format: 'email' }),
 * });
 *
 * const compiledUser = Compile(userSchema);
 *
 * const form = useForm({
 *   resource: 'users',
 *   validate: createTypeBoxValidator(compiledUser),
 * });
 * ```
 */
export function createTypeBoxValidator(
  validator: TypeBoxValidatorLike
): (values: Record<string, unknown>) => Record<string, string> | null {
  return (values) => {
    if (validator.Check?.(values)) return null;

    const errors: Record<string, string> = {};
    for (const issue of schemaIssues(validator.Errors(values))) {
      const path = issue.path.replace(/^\//, '').replace(/\//g, '.');
      const key = path || '_root';
      if (!errors[key]) errors[key] = issue.message;
    }

    return Object.keys(errors).length > 0 ? errors : null;
  };
}
