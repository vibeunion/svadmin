/**
 * 零依赖、有界且符合 RFC 4180 的 CSV / TSV 解析与序列化器。
 *
 * 替代 `papaparse`，避免 `@svadmin/core` 携带外部解析器及其 `@types/*` 依赖。
 */

export interface DelimitedParseOptions {
  readonly delimiter?: ',' | '\t';
  readonly skipEmptyLines?: boolean;
  readonly maxRows?: number;
  readonly strictQuotes?: boolean;
}

export interface DelimitedParseResult {
  readonly rows: string[][];
  readonly hasError: boolean;
  readonly truncated: boolean;
}

export interface DelimitedSerializeOptions {
  readonly delimiter?: ',' | '\t';
  readonly quotes?: boolean;
  readonly newline?: '\n' | '\r\n';
}

/**
 * 单遍索引扫描解析 CSV/TSV 文本。
 * - 支持引号字段内的分隔符、换行与 `""` 转义；
 * - 结尾换行符不会产生幽灵空行；
 * - 当 `strictQuotes` 为 `true` 时，未闭合引号或闭合引号后紧跟非分隔符文本会置位 `hasError`；
 * - 超过 `maxRows` 时立即截断并置位 `truncated`。
 */
export function parseDelimitedRows(
  text: string,
  options: DelimitedParseOptions = {},
): DelimitedParseResult {
  if (text.length === 0) {
    return { rows: [], hasError: false, truncated: false };
  }

  const delimiter = options.delimiter ?? ',';
  const skipEmpty = options.skipEmptyLines === true;
  const strictQuotes = options.strictQuotes !== false;
  const maxRows = options.maxRows;

  const rows: string[][] = [];
  let hasError = false;
  let i = 0;
  const n = text.length;

  while (i < n) {
    const currentRow: string[] = [];
    let rowHadQuotedField = false;

    while (true) {
      let field = '';

      if (text[i] === '"') {
        rowHadQuotedField = true;
        i += 1;
        let closed = false;

        while (i < n) {
          const ch = text[i];
          if (ch === '"') {
            if (i + 1 < n && text[i + 1] === '"') {
              field += '"';
              i += 2;
            } else {
              i += 1;
              closed = true;
              break;
            }
          } else {
            field += ch ?? '';
            i += 1;
          }
        }

        if (!closed) {
          hasError = true;
        } else if (i < n && text[i] !== delimiter && text[i] !== '\r' && text[i] !== '\n') {
          if (strictQuotes) {
            hasError = true;
          }
          const trailingStart = i;
          while (i < n && text[i] !== delimiter && text[i] !== '\r' && text[i] !== '\n') {
            i += 1;
          }
          if (!strictQuotes) {
            field += text.slice(trailingStart, i);
          }
        }
      } else {
        const start = i;
        while (i < n && text[i] !== delimiter && text[i] !== '\r' && text[i] !== '\n') {
          i += 1;
        }
        field = text.slice(start, i);
        if (strictQuotes && field.includes('"')) {
          hasError = true;
        }
      }

      currentRow.push(field);

      if (i < n && text[i] === delimiter) {
        i += 1;
        if (i === n) {
          currentRow.push('');
          break;
        }
        continue;
      }

      if (i < n && text[i] === '\r') {
        i += 1;
        if (i < n && text[i] === '\n') {
          i += 1;
        }
      } else if (i < n && text[i] === '\n') {
        i += 1;
      }
      break;
    }

    const isBlankLine = !rowHadQuotedField && currentRow.length === 1 && currentRow[0] === '';
    if (!(skipEmpty && isBlankLine)) {
      if (maxRows !== undefined && rows.length >= maxRows) {
        return { rows, hasError, truncated: true };
      }
      rows.push(currentRow);
    }
  }

  return { rows, hasError, truncated: false };
}

/** 序列化单个 CSV/TSV 字段，按 RFC 4180 转义双引号并按需加引号包裹。 */
export function serializeDelimitedField(
  value: string,
  options: DelimitedSerializeOptions = {},
): string {
  const delimiter = options.delimiter ?? ',';
  const forceQuotes = options.quotes === true;
  const needsQuotes = forceQuotes
    || value.includes('"')
    || value.includes(delimiter)
    || value.includes('\n')
    || value.includes('\r')
    || value.startsWith(' ')
    || value.endsWith(' ');

  if (!needsQuotes) {
    return value;
  }
  return `"${value.replaceAll('"', '""')}"`;
}

/** 序列化二维字符串数组为 CSV/TSV 文本。 */
export function serializeDelimitedRows(
  rows: readonly (readonly string[])[],
  options: DelimitedSerializeOptions = {},
): string {
  const delimiter = options.delimiter ?? ',';
  const newline = options.newline ?? '\n';
  return rows
    .map((row) => row.map((cell) => serializeDelimitedField(cell, options)).join(delimiter))
    .join(newline);
}
