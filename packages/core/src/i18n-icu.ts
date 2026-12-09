/**
 * Lightweight zero-dependency ICU MessageFormat formatter.
 * Supports `{var}`, `{count, plural, offset:N =0 {...} one {...} other {...}}`,
 * `{rank, selectordinal, ...}`, `{key, select, ...}`, `{x, number}`, `{x, date}`,
 * `{x, time}`, nested expressions, `#` / `{#}` substitution, and `''` / `'...'` quoting.
 */

export type IcuParamValue = string | number | boolean | Date;

const pluralRulesCache = new Map<string, Intl.PluralRules>();
const numberFormatCache = new Map<string, Intl.NumberFormat>();
const dateTimeFormatCache = new Map<string, Intl.DateTimeFormat>();

function getPluralRules(locale: string, type: 'cardinal' | 'ordinal' = 'cardinal'): Intl.PluralRules {
  const cacheKey = `${locale}::${type}`;
  let cached = pluralRulesCache.get(cacheKey);
  if (!cached) {
    try {
      cached = new Intl.PluralRules(locale, { type });
    } catch {
      cached = new Intl.PluralRules('en', { type });
    }
    pluralRulesCache.set(cacheKey, cached);
  }
  return cached;
}

function getNumberFormatter(locale: string, style?: string): Intl.NumberFormat {
  const normalizedStyle = (style ?? '').trim();
  const cacheKey = `${locale}::${normalizedStyle}`;
  let formatter = numberFormatCache.get(cacheKey);
  if (!formatter) {
    let options: Intl.NumberFormatOptions | undefined;
    if (normalizedStyle === 'integer') {
      options = { maximumFractionDigits: 0 };
    } else if (normalizedStyle === 'percent') {
      options = { style: 'percent' };
    } else if (normalizedStyle === 'currency') {
      options = { style: 'currency', currency: 'USD' };
    } else if (normalizedStyle.startsWith('currency/')) {
      options = { style: 'currency', currency: normalizedStyle.slice('currency/'.length).trim() || 'USD' };
    }
    try {
      formatter = new Intl.NumberFormat(locale, options);
    } catch {
      formatter = new Intl.NumberFormat('en', options);
    }
    numberFormatCache.set(cacheKey, formatter);
  }
  return formatter;
}

function formatNumber(locale: string, value: number, style?: string): string {
  return getNumberFormatter(locale, style).format(value);
}

function formatDateOrTime(
  locale: string,
  kind: 'date' | 'time',
  raw: IcuParamValue,
  style?: string,
): string {
  if (typeof raw === 'boolean') return String(raw);
  const date = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(date.getTime())) return String(raw);

  const normalizedStyle = (style ?? '').trim();
  const validStyles = new Set(['short', 'medium', 'long', 'full']);
  const resolvedStyle = validStyles.has(normalizedStyle)
    ? (normalizedStyle as 'short' | 'medium' | 'long' | 'full')
    : undefined;
  const cacheKey = `${locale}::${kind}::${resolvedStyle ?? 'default'}`;
  let formatter = dateTimeFormatCache.get(cacheKey);
  if (!formatter) {
    const options: Intl.DateTimeFormatOptions = kind === 'date'
      ? (resolvedStyle ? { dateStyle: resolvedStyle } : {})
      : { timeStyle: resolvedStyle ?? 'medium' };
    try {
      formatter = new Intl.DateTimeFormat(locale, options);
    } catch {
      formatter = new Intl.DateTimeFormat('en', options);
    }
    dateTimeFormatCache.set(cacheKey, formatter);
  }
  return formatter.format(date);
}

function isIcuSyntaxChar(ch: string | undefined): boolean {
  return ch === '{' || ch === '}' || ch === '#';
}

/** Find matching closing brace for `{` starting at `openIndex`, respecting ICU apostrophe quoting. */
function findMatchingBrace(input: string, openIndex: number): number {
  let depth = 0;
  let inQuotes = false;
  for (let i = openIndex; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === '\'') {
      if (input[i + 1] === '\'') {
        i += 1;
        continue;
      }
      if (inQuotes) {
        inQuotes = false;
        continue;
      }
      if (isIcuSyntaxChar(input[i + 1])) {
        inQuotes = true;
        continue;
      }
      continue;
    }
    if (inQuotes) continue;
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function splitTopLevelCommas(body: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  let inQuotes = false;
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (ch === '\'') {
      if (body[i + 1] === '\'') {
        i += 1;
        continue;
      }
      if (inQuotes) {
        inQuotes = false;
        continue;
      }
      if (isIcuSyntaxChar(body[i + 1])) {
        inQuotes = true;
      }
      continue;
    }
    if (inQuotes) continue;
    if (ch === '{') depth += 1;
    else if (ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(body.slice(start, i));
      start = i + 1;
      if (parts.length === 2) break;
    }
  }
  parts.push(body.slice(start));
  return parts;
}

function parsePluralCases(casesSource: string): { offset: number; cases: Record<string, string> } {
  let source = casesSource.trimStart();
  let offset = 0;
  const offsetMatch = /^offset\s*:\s*(-?\d+(?:\.\d+)?)\s*/.exec(source);
  if (offsetMatch?.[1]) {
    const parsed = Number(offsetMatch[1]);
    if (Number.isFinite(parsed)) offset = parsed;
    source = source.slice(offsetMatch[0].length);
  }
  return { offset, cases: parseIcuCases(source) };
}

function parseIcuCases(casesSource: string): Record<string, string> {
  const result: Record<string, string> = {};
  let index = 0;
  const len = casesSource.length;

  while (index < len) {
    while (index < len && /\s/.test(casesSource[index] ?? '')) index += 1;
    if (index >= len) break;

    const keyStart = index;
    while (index < len && !/\s|\{/.test(casesSource[index] ?? '')) index += 1;
    const selector = casesSource.slice(keyStart, index);
    while (index < len && /\s/.test(casesSource[index] ?? '')) index += 1;
    if (!selector || casesSource[index] !== '{') break;

    const closeIdx = findMatchingBrace(casesSource, index);
    if (closeIdx === -1) break;
    result[selector] = casesSource.slice(index + 1, closeIdx);
    index = closeIdx + 1;
  }

  return result;
}

function evaluatePattern(
  template: string,
  locale: string,
  params: Record<string, IcuParamValue>,
  poundValue?: string,
): string {
  let out = '';
  let i = 0;
  let inQuotes = false;

  while (i < template.length) {
    const ch = template[i];

    if (ch === '\'') {
      if (template[i + 1] === '\'') {
        out += '\'';
        i += 2;
        continue;
      }
      if (inQuotes) {
        inQuotes = false;
        i += 1;
        continue;
      }
      if (isIcuSyntaxChar(template[i + 1])) {
        inQuotes = true;
        i += 1;
        continue;
      }
      out += '\'';
      i += 1;
      continue;
    }

    if (inQuotes) {
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '#' && poundValue !== undefined) {
      out += poundValue;
      i += 1;
      continue;
    }
    if (ch !== '{') {
      out += ch;
      i += 1;
      continue;
    }

    const closeIdx = findMatchingBrace(template, i);
    if (closeIdx === -1) {
      out += template.slice(i);
      break;
    }

    const inner = template.slice(i + 1, closeIdx);
    const trimmedInner = inner.trim();
    if (trimmedInner === '#' && poundValue !== undefined) {
      out += poundValue;
      i = closeIdx + 1;
      continue;
    }

    const parts = splitTopLevelCommas(inner);
    const firstPart = parts[0] ?? '';
    if (parts.length === 1) {
      const key = firstPart.trim();
      const val = params[key];
      out += val === undefined ? `{${inner}}` : String(val);
      i = closeIdx + 1;
      continue;
    }

    const key = firstPart.trim();
    const kind = (parts[1] ?? '').trim();
    const rest = parts[2] ?? '';

    if (kind === 'plural' || kind === 'selectordinal') {
      const { offset, cases } = parsePluralCases(rest);
      const raw = params[key];
      const num = typeof raw === 'number' ? raw : Number(raw ?? 0);
      const exactKey = `=${num}`;
      const adjusted = Number.isFinite(num) ? num - offset : 0;
      const ruleType = kind === 'selectordinal' ? 'ordinal' : 'cardinal';
      const category = Number.isFinite(num)
        ? getPluralRules(locale, ruleType).select(adjusted)
        : 'other';
      const chosen =
        cases[exactKey] ?? cases[category] ?? cases['other'] ?? '';
      const formattedNum = Number.isFinite(num)
        ? formatNumber(locale, adjusted)
        : String(raw ?? '');
      out += evaluatePattern(chosen, locale, params, formattedNum);
      i = closeIdx + 1;
      continue;
    }

    if (kind === 'select') {
      const cases = parseIcuCases(rest);
      const rawKey = String(params[key] ?? '');
      const chosen = cases[rawKey] ?? cases['other'] ?? '';
      out += evaluatePattern(chosen, locale, params, poundValue);
      i = closeIdx + 1;
      continue;
    }

    if (kind === 'number') {
      const raw = params[key];
      if (raw === undefined) {
        out += `{${inner}}`;
      } else if (typeof raw === 'boolean' || raw instanceof Date) {
        out += String(raw);
      } else {
        const num = typeof raw === 'number' ? raw : Number(raw);
        out += Number.isFinite(num) ? formatNumber(locale, num, rest) : String(raw);
      }
      i = closeIdx + 1;
      continue;
    }

    if (kind === 'date' || kind === 'time') {
      const raw = params[key];
      out += raw === undefined
        ? `{${inner}}`
        : formatDateOrTime(locale, kind, raw, rest);
      i = closeIdx + 1;
      continue;
    }

    // Fallback for plain placeholder if unrecognized formatter
    const val = params[key];
    out += val === undefined ? `{${inner}}` : String(val);
    i = closeIdx + 1;
  }

  return out;
}

/**
 * Format an ICU message string against a locale and parameter map.
 */
export function formatIcuMessage(
  template: string,
  locale: string,
  params?: Record<string, IcuParamValue>,
): string {
  if (!template.includes('{') && !template.includes('\'')) return template;
  return evaluatePattern(template, locale, params ?? {});
}
