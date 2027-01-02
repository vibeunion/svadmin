/**
 * 基于 `intl-messageformat` 与有界 `LRUCache` 的 ICU MessageFormat 格式化引擎。
 * 在保持标准 ICU AST 解析与复数/序数规则的同时，完整兼容 SVAdmin 扩展格式：
 * `{x, currency}`, `{x, currency, CODE}`, `{x, number, currency/CODE}`,
 * `{x, relativeTime}`, `{x, list}`, `{#}` 占位以及缺省参数安全回退。
 */
import { IntlMessageFormat } from 'intl-messageformat';
import { getLocaleMetadata } from './locales/meta.js';

/** 零依赖有界 LRU 缓存（基于 `Map` 插入顺序淘汰），避免拖入携带 `NodeJS.Timeout` 声明的 `lru-cache`。 */
class BoundedLruCache<K, V> {
  readonly #max: number;
  readonly #map = new Map<K, V>();

  constructor(options: { readonly max: number }) {
    this.#max = Math.max(1, options.max);
  }

  get(key: K): V | undefined {
    if (!this.#map.has(key)) return undefined;
    const value = this.#map.get(key);
    this.#map.delete(key);
    if (value !== undefined) {
      this.#map.set(key, value);
    }
    return value;
  }

  set(key: K, value: V): void {
    if (this.#map.has(key)) {
      this.#map.delete(key);
    } else if (this.#map.size >= this.#max) {
      const oldest = this.#map.keys().next();
      if (!oldest.done) {
        this.#map.delete(oldest.value);
      }
    }
    this.#map.set(key, value);
  }
}

export type IcuParamValue = string | number | boolean | Date | readonly string[];

export interface IcuFormatOptions {
  currency?: string;
}

const DEFAULT_CURRENCY_STYLE = '__svadmin_default_currency';

const compiledMessageCache = new BoundedLruCache<string, IntlMessageFormat>({ max: 512 });
const relativeTimeFormatCache = new BoundedLruCache<string, Intl.RelativeTimeFormat>({ max: 128 });
const listFormatCache = new BoundedLruCache<string, Intl.ListFormat>({ max: 128 });

function resolveSafeLocale(locale: string): string {
  try {
    return Intl.getCanonicalLocales(locale)[0] ?? 'en';
  } catch {
    return 'en';
  }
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

  const safeLocale = resolveSafeLocale(locale);
  const cacheKey = `${safeLocale}::${style}::${numeric}`;
  let formatter = relativeTimeFormatCache.get(cacheKey);
  if (!formatter) {
    formatter = new Intl.RelativeTimeFormat(safeLocale, { style, numeric });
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

  const safeLocale = resolveSafeLocale(locale);
  const cacheKey = `${safeLocale}::${type}::${style}`;
  let formatter = listFormatCache.get(cacheKey);
  if (!formatter) {
    formatter = new Intl.ListFormat(safeLocale, { type, style });
    listFormatCache.set(cacheKey, formatter);
  }
  return formatter.format(items);
}

function isIcuSyntaxChar(ch: string | undefined): boolean {
  return ch === '{' || ch === '}' || ch === '#';
}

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

interface CustomIcuDirective {
  placeholder: string;
  key: string;
  rawExpression: string;
  kind: 'relativeTime' | 'list';
  styleSpec: string;
}

interface NormalizedIcuTemplate {
  icuPattern: string;
  directives: CustomIcuDirective[];
}

function rewritePluralCaseBodies(
  casesSource: string,
  state: { counter: number; directives: CustomIcuDirective[] },
  inPlural: boolean,
): string {
  let out = '';
  let i = 0;
  while (i < casesSource.length) {
    const openIdx = casesSource.indexOf('{', i);
    if (openIdx === -1) {
      out += casesSource.slice(i);
      break;
    }
    out += casesSource.slice(i, openIdx);
    const closeIdx = findMatchingBrace(casesSource, openIdx);
    if (closeIdx === -1) {
      out += casesSource.slice(openIdx);
      break;
    }
    const body = casesSource.slice(openIdx + 1, closeIdx);
    out += `{${normalizeIcuSegment(body, state, inPlural)}}`;
    i = closeIdx + 1;
  }
  return out;
}

/**
 * 将 SVAdmin 扩展语法（`{#}`、`currency`、`number, currency/CODE`、`relativeTime`、`list`）
 * 归一化为标准 `IntlMessageFormat` 语法与预计算占位符。
 */
function normalizeIcuSegment(
  template: string,
  state: { counter: number; directives: CustomIcuDirective[] },
  inPlural: boolean,
): string {
  let out = '';
  let i = 0;
  let inQuotes = false;

  while (i < template.length) {
    const ch = template[i];
    if (ch === '\'') {
      if (template[i + 1] === '\'') {
        out += '\'\'';
        i += 2;
        continue;
      }
      if (inQuotes) {
        inQuotes = false;
        out += '\'';
        i += 1;
        continue;
      }
      if (isIcuSyntaxChar(template[i + 1])) {
        inQuotes = true;
        out += '\'';
        i += 1;
        continue;
      }
      out += '\'';
      i += 1;
      continue;
    }

    if (inQuotes || ch !== '{') {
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
    const trimmed = inner.trim();
    if (trimmed === '#' && inPlural) {
      out += '#';
      i = closeIdx + 1;
      continue;
    }

    const parts = splitTopLevelCommas(inner);
    if (parts.length === 1) {
      out += `{${trimmed}}`;
      i = closeIdx + 1;
      continue;
    }

    const key = (parts[0] ?? '').trim();
    const kind = (parts[1] ?? '').trim();
    const rest = (parts[2] ?? '').trim();

    if (kind === 'plural' || kind === 'selectordinal') {
      const rewrittenCases = rewritePluralCaseBodies(parts[2] ?? '', state, true);
      out += `{${key}, ${kind},${rewrittenCases}}`;
      i = closeIdx + 1;
      continue;
    }

    if (kind === 'select') {
      const rewrittenCases = rewritePluralCaseBodies(parts[2] ?? '', state, inPlural);
      out += `{${key}, select,${rewrittenCases}}`;
      i = closeIdx + 1;
      continue;
    }

    if (kind === 'currency') {
      const cleanCode = rest.toUpperCase();
      if (cleanCode && /^[A-Z]{3}$/.test(cleanCode)) {
        out += `{${key}, number, ::currency/${cleanCode}}`;
      } else {
        out += `{${key}, number, ${DEFAULT_CURRENCY_STYLE}}`;
      }
      i = closeIdx + 1;
      continue;
    }

    if (kind === 'number') {
      if (rest === 'currency') {
        out += `{${key}, number, ${DEFAULT_CURRENCY_STYLE}}`;
      } else if (rest.startsWith('currency/') || rest.startsWith('currency:')) {
        const cleanCode = rest.slice('currency/'.length).trim().toUpperCase();
        if (cleanCode && /^[A-Z]{3}$/.test(cleanCode)) {
          out += `{${key}, number, ::currency/${cleanCode}}`;
        } else {
          out += `{${key}, number, ${DEFAULT_CURRENCY_STYLE}}`;
        }
      } else if (rest) {
        out += `{${key}, number, ${rest}}`;
      } else {
        out += `{${key}, number}`;
      }
      i = closeIdx + 1;
      continue;
    }

    if (kind === 'date' || kind === 'time') {
      const validStyles = new Set(['short', 'medium', 'long', 'full']);
      if (rest && validStyles.has(rest)) {
        out += `{${key}, ${kind}, ${rest}}`;
      } else if (kind === 'time') {
        out += `{${key}, time, medium}`;
      } else {
        out += `{${key}, date}`;
      }
      i = closeIdx + 1;
      continue;
    }

    if (kind === 'relativeTime' || kind === 'list') {
      const placeholder = `__svadmin_ext_${state.counter}`;
      state.counter += 1;
      state.directives.push({
        placeholder,
        key,
        rawExpression: `{${inner}}`,
        kind,
        styleSpec: rest,
      });
      out += `{${placeholder}}`;
      i = closeIdx + 1;
      continue;
    }

    // 未识别的格式类型退化为普通变量占位
    out += `{${key}}`;
    i = closeIdx + 1;
  }

  return out;
}

const normalizedTemplateCache = new BoundedLruCache<string, NormalizedIcuTemplate>({ max: 512 });

function getNormalizedTemplate(template: string): NormalizedIcuTemplate {
  const cached = normalizedTemplateCache.get(template);
  if (cached) return cached;
  const state = { counter: 0, directives: [] as CustomIcuDirective[] };
  const icuPattern = normalizeIcuSegment(template, state, false);
  const entry: NormalizedIcuTemplate = { icuPattern, directives: state.directives };
  normalizedTemplateCache.set(template, entry);
  return entry;
}

function getCompiledMessage(
  icuPattern: string,
  safeLocale: string,
  defaultCurrency: string,
): IntlMessageFormat {
  const cacheKey = `${safeLocale}::${defaultCurrency}::${icuPattern}`;
  const cached = compiledMessageCache.get(cacheKey);
  if (cached) return cached;
  const compiled = new IntlMessageFormat(
    icuPattern,
    safeLocale,
    {
      number: {
        [DEFAULT_CURRENCY_STYLE]: {
          style: 'currency',
          currency: defaultCurrency,
        },
      },
    },
    { ignoreTag: true },
  );
  compiledMessageCache.set(cacheKey, compiled);
  return compiled;
}

interface IcuAstNodeLike {
  type: number;
  value?: string;
  options?: Record<string, { value: IcuAstNodeLike[] }>;
}

function renderAstFallbackForMissingPlural(
  nodes: readonly IcuAstNodeLike[],
  missingKey: string,
  values: Record<string, string | number | Date>,
): string {
  let out = '';
  for (const node of nodes) {
    if (node.type === 0 && typeof node.value === 'string') {
      out += node.value;
    } else if (node.type === 7) {
      out += `{${missingKey}}`;
    } else if (node.type === 1 && typeof node.value === 'string') {
      const v = values[node.value];
      out += v === undefined ? `{${node.value}}` : String(v);
    }
  }
  return out;
}

function populateValuesFromAst(
  nodes: readonly IcuAstNodeLike[],
  rawParams: Record<string, IcuParamValue>,
  target: Record<string, string | number | Date>,
  missingPlurals: Set<string>,
): void {
  for (const node of nodes) {
    const key = node.value;
    if (!key) continue;

    if (node.type === 1) {
      const raw = rawParams[key];
      if (!(key in target)) {
        target[key] = raw === undefined ? `{${key}}` : raw instanceof Date ? raw : String(raw);
      }
    } else if (node.type === 2) {
      const raw = rawParams[key];
      if (raw === undefined) {
        target[key] = 0;
        missingPlurals.add(`__raw__:${key}`);
      } else {
        const num = typeof raw === 'number' ? raw : Number(raw);
        target[key] = Number.isFinite(num) ? num : String(raw);
      }
    } else if (node.type === 3 || node.type === 4) {
      const raw = rawParams[key];
      if (raw === undefined) {
        target[key] = new Date(0);
        missingPlurals.add(`__raw__:${key}`);
      } else if (raw instanceof Date) {
        target[key] = Number.isNaN(raw.getTime()) ? String(raw) : raw;
      } else if (typeof raw === 'number' || typeof raw === 'string') {
        const parsed = new Date(raw);
        target[key] = Number.isNaN(parsed.getTime()) ? String(raw) : parsed;
      } else {
        target[key] = String(raw);
      }
    } else if (node.type === 5) {
      const raw = rawParams[key];
      target[key] = raw === undefined ? '' : String(raw);
      if (node.options) {
        for (const opt of Object.values(node.options)) {
          populateValuesFromAst(opt.value, rawParams, target, missingPlurals);
        }
      }
    } else if (node.type === 6) {
      const raw = rawParams[key];
      if (raw === undefined) {
        missingPlurals.add(key);
        target[key] = 0;
      } else {
        const num = typeof raw === 'number' ? raw : Number(raw);
        target[key] = Number.isFinite(num) ? num : 0;
      }
      if (node.options) {
        for (const opt of Object.values(node.options)) {
          populateValuesFromAst(opt.value, rawParams, target, missingPlurals);
        }
      }
    }
  }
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

  const rawParams = params ?? {};
  const safeLocale = resolveSafeLocale(locale);
  const defaultCurrency = resolveCurrencyCode(locale, undefined, rawParams, options);

  try {
    const normalized = getNormalizedTemplate(template);
    const compiled = getCompiledMessage(normalized.icuPattern, safeLocale, defaultCurrency);
    const ast = compiled.getAst() as unknown as IcuAstNodeLike[];

    const values: Record<string, string | number | Date> = {};
    for (const directive of normalized.directives) {
      const rawVal = rawParams[directive.key];
      if (rawVal === undefined) {
        values[directive.placeholder] = directive.rawExpression;
      } else if (directive.kind === 'relativeTime') {
        values[directive.placeholder] = formatRelativeTime(locale, rawVal, directive.styleSpec);
      } else {
        values[directive.placeholder] = formatList(locale, rawVal, directive.styleSpec);
      }
    }

    const missingSpecial = new Set<string>();
    populateValuesFromAst(ast, rawParams, values, missingSpecial);

    // 若调用方省略了顶层 plural 参数（例如旧式 `t(key).replace('{count}', ...)`），保留 `{key}` 占位。
    if (missingSpecial.size > 0 && ast.length === 1 && ast[0]?.type === 6 && ast[0].value && missingSpecial.has(ast[0].value)) {
      const otherNodes = ast[0].options?.['other']?.value
        ?? Object.values(ast[0].options ?? {})[0]?.value
        ?? [];
      return renderAstFallbackForMissingPlural(otherNodes, ast[0].value, values);
    }

    // 若带类型参数（number/date/time）缺失，原样保留 `{...}` 表达式。
    if ([...missingSpecial].some((item) => item.startsWith('__raw__:'))) {
      return template.replace(/\{([^{}]+)\}/g, (full, inner: string) => {
        const key = (splitTopLevelCommas(inner)[0] ?? '').trim();
        const val = rawParams[key];
        return val === undefined ? full : formatIcuMessage(full, locale, rawParams, options);
      });
    }

    const formatted = compiled.format(values);
    return Array.isArray(formatted) ? formatted.map((part) => String(part)).join('') : String(formatted);
  } catch {
    // 非法或未闭合花括号文本安全降级为简单参数替换，防止异常中断页面渲染。
    return template.replace(/\{([A-Za-z0-9_]+)\}/g, (full, key: string) => {
      const val = rawParams[key];
      return val === undefined ? full : String(val);
    });
  }
}
