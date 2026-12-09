import { getLocaleMetadata } from './locales/meta.js';

/**
 * Lightweight zero-dependency ICU MessageFormat formatter.
 * Supports `{var}`, `{count, plural, offset:N =0 {...} one {...} other {...}}`,
 * `{rank, selectordinal, ...}`, `{key, select, ...}`, `{x, number}`, `{x, currency}`,
 * `{x, date}`, `{x, time}`, `{x, relativeTime}`, `{x, list}`,
 * nested expressions, `#` / `{#}` substitution, and `''` / `'...'` quoting.
 */

export type IcuParamValue = string | number | boolean | Date | readonly string[];

export interface IcuFormatOptions {
  currency?: string;
}

const pluralRulesCache = new Map<string, Intl.PluralRules>();
const numberFormatCache = new Map<string, Intl.NumberFormat>();
const dateTimeFormatCache = new Map<string, Intl.DateTimeFormat>();
const relativeTimeFormatCache = new Map<string, Intl.RelativeTimeFormat>();
const listFormatCache = new Map<string, Intl.ListFormat>();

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

function resolveCurrencyCode(
  locale: string,
  explicit?: string,
  params?: Record<string, IcuParamValue>,
  options?: IcuFormatOptions,
): string {
  const cleanExplicit = explicit?.trim();
  if (cleanExplicit) return cleanExplicit.toUpperCase();
  if (options?.currency?.trim()) return options.currency.trim().toUpperCase();
  const paramCurrency = params?.['currency'];
  if (typeof paramCurrency === 'string' && paramCurrency.trim()) {
    return paramCurrency.trim().toUpperCase();
  }
  return getLocaleMetadata(locale).currency || 'USD';
}

function getNumberFormatter(
  locale: string,
  style?: string,
  params?: Record<string, IcuParamValue>,
  formatOptions?: IcuFormatOptions,
): Intl.NumberFormat {
  const normalizedStyle = (style ?? '').trim();
  let resolvedCurrency: string | undefined;
  let options: Intl.NumberFormatOptions | undefined;

  if (normalizedStyle === 'integer') {
    options = { maximumFractionDigits: 0 };
  } else if (normalizedStyle === 'percent') {
    options = { style: 'percent' };
  } else if (normalizedStyle === 'currency') {
    resolvedCurrency = resolveCurrencyCode(locale, undefined, params, formatOptions);
    options = { style: 'currency', currency: resolvedCurrency };
  } else if (normalizedStyle.startsWith('currency/') || normalizedStyle.startsWith('currency:')) {
    const code = normalizedStyle.slice('currency/'.length).trim();
    resolvedCurrency = resolveCurrencyCode(locale, code, params, formatOptions);
    options = { style: 'currency', currency: resolvedCurrency };
  }

  const cacheKey = `${locale}::${normalizedStyle}::${resolvedCurrency ?? ''}`;
  let formatter = numberFormatCache.get(cacheKey);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat(locale, options);
    } catch {
      formatter = new Intl.NumberFormat('en', options);
    }
    numberFormatCache.set(cacheKey, formatter);
  }
  return formatter;
}

function formatNumber(
  locale: string,
  value: number,
  style?: string,
  params?: Record<string, IcuParamValue>,
  options?: IcuFormatOptions,
): string {
  return getNumberFormatter(locale, style, params, options).format(value);
}

function formatDateOrTime(
  locale: string,
  kind: 'date' | 'time',
  raw: IcuParamValue,
  style?: string,
): string {
  if (typeof raw === 'boolean' || Array.isArray(raw)) return String(raw);
  const date = raw instanceof Date ? raw : new Date(raw as string | number);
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

const VALID_RTF_UNITS = new Set<Intl.RelativeTimeFormatUnit>([
  'year', 'years', 'quarter', 'quarters', 'month', 'months', 'week', 'weeks',
  'day', 'days', 'hour', 'hours', 'minute', 'minutes', 'second', 'seconds',
]);
const VALID_RTF_STYLES = new Set<Intl.RelativeTimeFormatStyle>(['long', 'short', 'narrow']);
const VALID_RTF_NUMERIC = new Set<Intl.RelativeTimeFormatNumeric>(['always', 'auto']);

function pickAutoRelativeUnit(diffMs: number): { value: number; unit: Intl.RelativeTimeFormatUnit } {
  const absSeconds = Math.abs(diffMs) / 1000;
  if (absSeconds < 60) return { value: Math.round(diffMs / 1000), unit: 'second' };
  const absMinutes = absSeconds / 60;
  if (absMinutes < 60) return { value: Math.round(diffMs / 60_000), unit: 'minute' };
  const absHours = absMinutes / 60;
  if (absHours < 24) return { value: Math.round(diffMs / 3_600_000), unit: 'hour' };
  const absDays = absHours / 24;
  if (absDays < 30) return { value: Math.round(diffMs / 86_400_000), unit: 'day' };
  const absMonths = absDays / 30;
  if (absMonths < 12) return { value: Math.round(diffMs / (86_400_000 * 30)), unit: 'month' };
  return { value: Math.round(diffMs / (86_400_000 * 365)), unit: 'year' };
}

function formatRelativeTime(locale: string, raw: IcuParamValue, styleSpec?: string): string {
  if (typeof raw === 'boolean' || Array.isArray(raw)) return String(raw);
  const tokens = (styleSpec ?? '')
    .split(/[/:,\s]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  let unit: Intl.RelativeTimeFormatUnit | undefined;
  let style: Intl.RelativeTimeFormatStyle = 'long';
  let numeric: Intl.RelativeTimeFormatNumeric = 'auto';

  for (const token of tokens) {
    if (VALID_RTF_UNITS.has(token as Intl.RelativeTimeFormatUnit)) {
      unit = token as Intl.RelativeTimeFormatUnit;
    } else if (VALID_RTF_STYLES.has(token as Intl.RelativeTimeFormatStyle)) {
      style = token as Intl.RelativeTimeFormatStyle;
    } else if (VALID_RTF_NUMERIC.has(token as Intl.RelativeTimeFormatNumeric)) {
      numeric = token as Intl.RelativeTimeFormatNumeric;
    }
  }

  let value: number;
  let resolvedUnit: Intl.RelativeTimeFormatUnit;
  if (raw instanceof Date) {
    const diffMs = raw.getTime() - Date.now();
    if (!unit) {
      const auto = pickAutoRelativeUnit(diffMs);
      value = auto.value;
      resolvedUnit = auto.unit;
    } else {
      resolvedUnit = unit;
      const divisors: Record<string, number> = {
        second: 1000, seconds: 1000,
        minute: 60_000, minutes: 60_000,
        hour: 3_600_000, hours: 3_600_000,
        day: 86_400_000, days: 86_400_000,
        week: 604_800_000, weeks: 604_800_000,
        month: 2_592_000_000, months: 2_592_000_000,
        quarter: 7_776_000_000, quarters: 7_776_000_000,
        year: 31_536_000_000, years: 31_536_000_000,
      };
      value = Math.round(diffMs / (divisors[unit] ?? 86_400_000));
    }
  } else {
    const num = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isFinite(num)) return String(raw);
    value = num;
    resolvedUnit = unit ?? 'day';
  }

  const cacheKey = `${locale}::${style}::${numeric}`;
  let formatter = relativeTimeFormatCache.get(cacheKey);
  if (!formatter) {
    try {
      formatter = new Intl.RelativeTimeFormat(locale, { style, numeric });
    } catch {
      formatter = new Intl.RelativeTimeFormat('en', { style, numeric });
    }
    relativeTimeFormatCache.set(cacheKey, formatter);
  }
  return formatter.format(value, resolvedUnit);
}

const VALID_LIST_TYPES = new Set<Intl.ListFormatType>(['conjunction', 'disjunction', 'unit']);
const VALID_LIST_STYLES = new Set<Intl.ListFormatStyle>(['long', 'short', 'narrow']);

function formatList(locale: string, raw: IcuParamValue, styleSpec?: string): string {
  const items = Array.isArray(raw)
    ? raw.map((item) => String(item))
    : typeof raw === 'string'
      ? raw.split(',').map((s) => s.trim()).filter(Boolean)
      : [String(raw)];

  const tokens = (styleSpec ?? '')
    .split(/[/:,\s]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  let type: Intl.ListFormatType = 'conjunction';
  let style: Intl.ListFormatStyle = 'long';
  for (const token of tokens) {
    if (VALID_LIST_TYPES.has(token as Intl.ListFormatType)) {
      type = token as Intl.ListFormatType;
    } else if (VALID_LIST_STYLES.has(token as Intl.ListFormatStyle)) {
      style = token as Intl.ListFormatStyle;
    }
  }

  const cacheKey = `${locale}::${type}::${style}`;
  let formatter = listFormatCache.get(cacheKey);
  if (!formatter) {
    try {
      formatter = new Intl.ListFormat(locale, { type, style });
    } catch {
      formatter = new Intl.ListFormat('en', { type, style });
    }
    listFormatCache.set(cacheKey, formatter);
  }
  return formatter.format(items);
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
  formatOptions?: IcuFormatOptions,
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
      if (raw === undefined) {
        // Preserve `{key}` when parameter is omitted so legacy `.replace('{count}', ...)` callers work seamlessly.
        const fallbackCase = cases['other'] ?? Object.values(cases)[0] ?? '';
        out += evaluatePattern(fallbackCase, locale, params, formatOptions, `{${key}}`);
        i = closeIdx + 1;
        continue;
      }
      const num = typeof raw === 'number' ? raw : Number(raw);
      const exactKey = `=${num}`;
      const adjusted = Number.isFinite(num) ? num - offset : 0;
      const ruleType = kind === 'selectordinal' ? 'ordinal' : 'cardinal';
      const category = Number.isFinite(num)
        ? getPluralRules(locale, ruleType).select(adjusted)
        : 'other';
      const chosen =
        cases[exactKey] ?? cases[category] ?? cases['other'] ?? '';
      const formattedNum = Number.isFinite(num)
        ? formatNumber(locale, adjusted, undefined, params, formatOptions)
        : String(raw);
      out += evaluatePattern(chosen, locale, params, formatOptions, formattedNum);
      i = closeIdx + 1;
      continue;
    }

    if (kind === 'select') {
      const cases = parseIcuCases(rest);
      const rawKey = String(params[key] ?? '');
      const chosen = cases[rawKey] ?? cases['other'] ?? '';
      out += evaluatePattern(chosen, locale, params, formatOptions, poundValue);
      i = closeIdx + 1;
      continue;
    }

    if (kind === 'number') {
      const raw = params[key];
      if (raw === undefined) {
        out += `{${inner}}`;
      } else if (typeof raw === 'boolean' || raw instanceof Date || Array.isArray(raw)) {
        out += String(raw);
      } else {
        const num = typeof raw === 'number' ? raw : Number(raw);
        out += Number.isFinite(num) ? formatNumber(locale, num, rest, params, formatOptions) : String(raw);
      }
      i = closeIdx + 1;
      continue;
    }

    if (kind === 'currency') {
      const raw = params[key];
      if (raw === undefined) {
        out += `{${inner}}`;
      } else if (typeof raw === 'boolean' || raw instanceof Date || Array.isArray(raw)) {
        out += String(raw);
      } else {
        const num = typeof raw === 'number' ? raw : Number(raw);
        const currencyCode = rest.trim();
        const style = currencyCode ? `currency/${currencyCode}` : 'currency';
        out += Number.isFinite(num) ? formatNumber(locale, num, style, params, formatOptions) : String(raw);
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

    if (kind === 'relativeTime') {
      const raw = params[key];
      out += raw === undefined
        ? `{${inner}}`
        : formatRelativeTime(locale, raw, rest);
      i = closeIdx + 1;
      continue;
    }

    if (kind === 'list') {
      const raw = params[key];
      out += raw === undefined
        ? `{${inner}}`
        : formatList(locale, raw, rest);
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
  options?: IcuFormatOptions,
): string {
  if (!template.includes('{') && !template.includes('\'')) return template;
  return evaluatePattern(template, locale, params ?? {}, options);
}
