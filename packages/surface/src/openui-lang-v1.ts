/**
 * OpenUI Lang 1.0 Completeness Extensions (`@svadmin/surface/openui`):
 * - Continuation-aware multi-line ternary & operator statement splitting (immune to silent truncation)
 * - Zero-`eval` ternary conditional expressions (`cond ? truthy : falsy`) & dual-branch widget visibility compilation
 * - `@Each(collection, "item", template)`, `@First(collection, field?)`, `@Last(collection, field?)`
 * - `defineOpenUIFunction` & `OpenUIFunctionRegistry` with built-in locale/currency/percent/date formatters
 */

import { isJsonValue } from './json.js';
import { compileCompoundCondition } from './openui-bool-ast.js';
import type { SurfaceParamValues } from './reactive-params.js';
import type { JsonPrimitive, JsonValue, SurfaceSpec, SurfaceVisibilityCondition } from './types.js';

export type OpenUIBuiltinV1FunctionName =
  | '@First'
  | '@Last'
  | '@Each'
  | '@FormatNumber'
  | '@FormatCurrency'
  | '@FormatPercent'
  | '@FormatDate'
  | '@Coalesce'
  | '@Concat'
  | '@GroupBy'
  | '@Pivot'
  | '@Top'
  | '@MovingAvg'
  | '@Cumulative'
  | '@Join';

export const OPENUI_V1_EXTRA_FUNCTIONS: ReadonlySet<string> = new Set<OpenUIBuiltinV1FunctionName>([
  '@First',
  '@Last',
  '@Each',
  '@FormatNumber',
  '@FormatCurrency',
  '@FormatPercent',
  '@FormatDate',
  '@Coalesce',
  '@Concat',
  '@GroupBy',
  '@Pivot',
  '@Top',
  '@MovingAvg',
  '@Cumulative',
  '@Join',
]);

export interface OpenUITernaryExpr {
  readonly __openuiTernary: true;
  readonly condition: unknown;
  readonly truthy: unknown;
  readonly falsy: unknown;
}

export function createOpenUITernary(
  condition: unknown,
  truthy: unknown,
  falsy: unknown,
): OpenUITernaryExpr {
  return Object.freeze({
    __openuiTernary: true as const,
    condition,
    truthy,
    falsy,
  });
}

export function isOpenUITernary(candidate: unknown): candidate is OpenUITernaryExpr {
  return (
    Boolean(candidate) &&
    typeof candidate === 'object' &&
    !Array.isArray(candidate) &&
    (candidate as Record<string, unknown>)['__openuiTernary'] === true
  );
}

export interface CustomOpenUIFunctionSpec {
  readonly name: `@${string}`;
  readonly description?: string;
  readonly validateArgs?: (args: readonly JsonValue[]) => boolean;
  readonly fn: (args: readonly JsonValue[], params?: SurfaceParamValues) => JsonValue;
}

export interface OpenUIFunctionRegistry {
  readonly specs: ReadonlyMap<string, CustomOpenUIFunctionSpec>;
  has(name: string): boolean;
  invoke(
    name: string,
    args: readonly JsonValue[],
    params?: SurfaceParamValues,
  ): { readonly ok: true; readonly value: JsonValue } | { readonly ok: false; readonly code: 'unknown-function' | 'runtime-error'; readonly value: null };
  extend(additions: readonly CustomOpenUIFunctionSpec[]): OpenUIFunctionRegistry;
}

export function defineOpenUIFunction(spec: CustomOpenUIFunctionSpec): CustomOpenUIFunctionSpec {
  if (!/^@[A-Z][A-Za-z0-9_]{0,47}$/u.test(spec.name)) {
    throw new Error(`OpenUI custom function name "${spec.name}" must match @PascalCase`);
  }
  return Object.freeze({ ...spec });
}

export const BUILTIN_FORMATTER_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@FormatNumber',
    description: 'Formats a finite number with locale grouping and optional decimal places.',
    validateArgs: (args) => args[0] === null || typeof args[0] === 'number' || typeof args[0] === 'string',
    fn: (args) => {
      const num = typeof args[0] === 'number' ? args[0] : Number(args[0]);
      if (!Number.isFinite(num)) return '—';
      const digits = typeof args[1] === 'number' ? Math.max(0, Math.min(8, Math.trunc(args[1]))) : undefined;
      const locale = typeof args[2] === 'string' && args[2].trim() ? args[2].trim() : 'en-US';
      return new Intl.NumberFormat(locale, {
        ...(digits !== undefined ? { minimumFractionDigits: digits, maximumFractionDigits: digits } : {}),
      }).format(num);
    },
  }),
  defineOpenUIFunction({
    name: '@FormatCurrency',
    description: 'Formats a numeric amount as a localized currency string.',
    validateArgs: (args) => args[0] === null || typeof args[0] === 'number' || typeof args[0] === 'string',
    fn: (args) => {
      const num = typeof args[0] === 'number' ? args[0] : Number(args[0]);
      if (!Number.isFinite(num)) return '—';
      const currency = typeof args[1] === 'string' && /^[A-Z]{3}$/u.test(args[1]) ? args[1] : 'USD';
      const locale = typeof args[2] === 'string' && args[2].trim() ? args[2].trim() : 'en-US';
      return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(num);
    },
  }),
  defineOpenUIFunction({
    name: '@FormatPercent',
    description: 'Formats a ratio (0.385) or percentage with fixed decimals.',
    validateArgs: (args) => args[0] === null || typeof args[0] === 'number' || typeof args[0] === 'string',
    fn: (args) => {
      const num = typeof args[0] === 'number' ? args[0] : Number(args[0]);
      if (!Number.isFinite(num)) return '—';
      const digits = typeof args[1] === 'number' ? Math.max(0, Math.min(6, Math.trunc(args[1]))) : 1;
      const normalized = Math.abs(num) <= 1 && args[2] !== 'percent100' ? num * 100 : num;
      return `${normalized.toFixed(digits)}%`;
    },
  }),
  defineOpenUIFunction({
    name: '@FormatDate',
    description: 'Formats an ISO timestamp or YYYY-MM-DD date string in a target locale and optional IANA timeZone.',
    validateArgs: (args) => typeof args[0] === 'string' || typeof args[0] === 'number',
    fn: (args) => {
      if (args[0] === null || args[0] === undefined || args[0] === '') return '—';
      const date = new Date(args[0] as string | number);
      if (Number.isNaN(date.getTime())) return String(args[0]);
      const locale = typeof args[1] === 'string' && args[1].trim() ? args[1].trim() : 'en-US';
      const timeZone = typeof args[2] === 'string' && args[2].trim() ? args[2].trim() : 'UTC';
      try {
        return new Intl.DateTimeFormat(locale, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          timeZone,
        }).format(date);
      } catch {
        return date.toISOString().slice(0, 10);
      }
    },
  }),
  defineOpenUIFunction({
    name: '@Coalesce',
    description: 'Returns the first non-null, non-empty-string argument.',
    fn: (args) => {
      for (const item of args) {
        if (item !== null && item !== undefined && item !== '') return item;
      }
      return null;
    },
  }),
  defineOpenUIFunction({
    name: '@Concat',
    description: 'Concatenates scalar arguments into a single string.',
    fn: (args) => args.map((v) => (v === null || v === undefined ? '' : String(v))).join(''),
  }),
];

export function createOpenUIFunctionRegistry(
  initialSpecs: readonly CustomOpenUIFunctionSpec[] = BUILTIN_FORMATTER_FUNCTIONS,
): OpenUIFunctionRegistry {
  const map = new Map<string, CustomOpenUIFunctionSpec>();
  for (const spec of initialSpecs) {
    map.set(spec.name, spec);
  }

  return {
    specs: map,
    has(name: string): boolean {
      return map.has(name);
    },
    invoke(name: string, args: readonly JsonValue[], params?: SurfaceParamValues) {
      const spec = map.get(name);
      if (!spec) {
        return { ok: false, code: 'unknown-function', value: null };
      }
      try {
        if (spec.validateArgs && !spec.validateArgs(args)) {
          return { ok: false, code: 'runtime-error', value: null };
        }
        const out = spec.fn(args, params);
        return isJsonValue(out)
          ? { ok: true, value: out }
          : { ok: false, code: 'runtime-error', value: null };
      } catch {
        return { ok: false, code: 'runtime-error', value: null };
      }
    },
    extend(additions: readonly CustomOpenUIFunctionSpec[]): OpenUIFunctionRegistry {
      return createOpenUIFunctionRegistry([...map.values(), ...additions]);
    },
  };
}

export const DEFAULT_OPENUI_FUNCTION_REGISTRY: OpenUIFunctionRegistry = createOpenUIFunctionRegistry();

/**
 * Counts unmatched top-level `?` vs `:` outside quotes/parens/brackets/braces,
 * and checks trailing/leading continuation tokens so multi-line ternary statements
 * are NEVER prematurely split across newline boundaries.
 */
export function isMultiLineStatementContinuation(
  currentStmtSlice: string,
  remainingAfterNewline: string,
): boolean {
  const trimmedCurrent = currentStmtSlice.trim();
  if (!trimmedCurrent || trimmedCurrent.startsWith('//')) return false;

  // 1. Current slice ends with an explicit binary/assignment/ternary continuation operator
  if (/(?:\?|:|&&|\|\||\?\?|==|!=|>=|<=|=)\s*$/u.test(trimmedCurrent)) {
    return true;
  }

  // 2. Count top-level `?` vs `:` in currentStmtSlice (if `?` > `:`, we still owe `: falsyBranch`)
  let inStr = false;
  let esc = false;
  let depth = 0;
  let qCount = 0;
  let cCount = 0;
  for (let i = 0; i < trimmedCurrent.length; i += 1) {
    const ch = trimmedCurrent.charAt(i);
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      if (ch === '?' && trimmedCurrent.charAt(i + 1) !== '?') qCount += 1;
      else if (ch === ':') cCount += 1;
    }
  }
  if (qCount > cCount) {
    return true;
  }

  // 3. Peek at the next non-empty, non-comment line: if it starts with `?` or `:`, continue!
  const lines = remainingAfterNewline.split(/\r?\n/u);
  for (const rawLine of lines) {
    const t = rawLine.trim();
    if (!t || t.startsWith('//')) continue;
    if ((t.startsWith('?') && !t.startsWith('??')) || t.startsWith(':')) {
      return true;
    }
    break;
  }

  return false;
}

export interface ParsedTopLevelTernaryStatement {
  readonly lhs: string;
  readonly conditionText: string;
  readonly truthyBranchText: string;
  readonly falsyBranchText: string;
}

/**
 * Parses a top-level `lhs = condExpr ? truthyBranch : falsyBranch` OpenUI statement.
 * Returns `null` if the RHS is a regular non-ternary statement.
 */
export function parseTopLevelTernaryStatement(
  statementText: string,
): ParsedTopLevelTernaryStatement | null {
  const eqMatch = /^(\$?[A-Za-z_][A-Za-z0-9_]{0,63})\s*=\s*([\s\S]+)$/u.exec(statementText.trim());
  if (!eqMatch?.[1] || !eqMatch[2]) return null;
  // Avoid treating `$var = "str"` or normal `Widget(...)` without top-level `?` as ternary
  const lhs = eqMatch[1];
  const rhs = eqMatch[2].trim();

  let inStr = false;
  let esc = false;
  let depth = 0;
  let qIndex = -1;
  let cIndex = -1;
  let nestedTernary = 0;

  for (let i = 0; i < rhs.length; i += 1) {
    const ch = rhs.charAt(i);
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      if (ch === '?' && rhs.charAt(i + 1) !== '?') {
        if (qIndex < 0) qIndex = i;
        else nestedTernary += 1;
      } else if (ch === ':' && qIndex >= 0) {
        if (nestedTernary > 0) nestedTernary -= 1;
        else {
          cIndex = i;
          break;
        }
      }
    }
  }

  if (qIndex <= 0 || cIndex <= qIndex + 1) return null;
  const conditionText = rhs.slice(0, qIndex).trim();
  const truthyBranchText = rhs.slice(qIndex + 1, cIndex).trim();
  const falsyBranchText = rhs.slice(cIndex + 1).trim();
  if (!conditionText || !truthyBranchText || !falsyBranchText) return null;

  return {
    lhs,
    conditionText,
    truthyBranchText,
    falsyBranchText,
  };
}

/**
 * Compiles a ternary condition string (`$flag`, `!$flag`, `$region == "APAC"`, `$amount >= 100`)
 * into a pair of `SurfaceVisibilityCondition`s (for the truthy and falsy branches).
 */
export function compileTernaryConditionToVisibility(
  conditionText: string,
): {
  readonly truthy: SurfaceVisibilityCondition;
  readonly falsy: SurfaceVisibilityCondition;
} | null {
  const trimmed = conditionText.trim().replace(/^\(+|\)+$/gu, '').trim();
  const negatedMatch = /^!\s*\$([A-Za-z_][A-Za-z0-9_]{0,63})$/u.exec(trimmed);
  if (negatedMatch?.[1]) {
    return {
      truthy: { param: negatedMatch[1], operator: 'falsy' },
      falsy: { param: negatedMatch[1], operator: 'truthy' },
    };
  }
  const bareMatch = /^\$([A-Za-z_][A-Za-z0-9_]{0,63})$/u.exec(trimmed);
  if (bareMatch?.[1]) {
    return {
      truthy: { param: bareMatch[1], operator: 'truthy' },
      falsy: { param: bareMatch[1], operator: 'falsy' },
    };
  }
  const cmpMatch =
    /^\$([A-Za-z_][A-Za-z0-9_]{0,63})\s*(==|!=|>=|<=|>|<)\s*(null|true|false|-?\d+(?:\.\d+)?|"(?:[^"\\]|\\.)*")$/u.exec(
      trimmed,
    );
  if (!cmpMatch?.[1] || !cmpMatch[2] || !cmpMatch[3]) return compileCompoundCondition(trimmed);

  let literal: JsonPrimitive;
  try {
    literal = JSON.parse(cmpMatch[3]) as JsonPrimitive;
  } catch {
    return null;
  }

  const param = cmpMatch[1];
  switch (cmpMatch[2]) {
    case '==':
      return {
        truthy: { param, operator: 'eq', value: literal },
        falsy: { param, operator: 'neq', value: literal },
      };
    case '!=':
      return {
        truthy: { param, operator: 'neq', value: literal },
        falsy: { param, operator: 'eq', value: literal },
      };
    case '>':
      return {
        truthy: { param, operator: 'gt', value: literal },
        falsy: { param, operator: 'lte', value: literal },
      };
    case '>=':
      return {
        truthy: { param, operator: 'gte', value: literal },
        falsy: { param, operator: 'lt', value: literal },
      };
    case '<':
      return {
        truthy: { param, operator: 'lt', value: literal },
        falsy: { param, operator: 'gte', value: literal },
      };
    case '<=':
      return {
        truthy: { param, operator: 'lte', value: literal },
        falsy: { param, operator: 'gt', value: literal },
      };
    default:
      return null;
  }
}

export function isTruthyOpenUIValue(val: unknown): boolean {
  return val !== null && val !== undefined && val !== false && val !== 0 && val !== '';
}

/**
 * Evaluates `@First`, `@Last`, and `@Each` over an array of rows with zero `eval`.
 */
export function evaluateOpenUICollectionV1(
  fn: '@First' | '@Last' | '@Each',
  rows: readonly unknown[],
  rawArgs: readonly unknown[],
  evaluateWithRowScope: (template: unknown, scopedVar: string, row: unknown, index: number) => JsonValue,
  pluckField: (row: unknown, field: string) => unknown,
): JsonValue {
  if (fn === '@First' || fn === '@Last') {
    if (rows.length === 0) return null;
    const target = fn === '@First' ? rows[0] : rows[rows.length - 1];
    const field = typeof rawArgs[1] === 'string' ? rawArgs[1].trim() : '';
    if (field) {
      const cell = pluckField(target, field);
      return isJsonValue(cell) ? cell : null;
    }
    return isJsonValue(target) ? target : null;
  }

  // @Each(collection, "itemVar", templateExpr)
  const itemVar =
    typeof rawArgs[1] === 'string' && /^[A-Za-z_][A-Za-z0-9_]{0,31}$/u.test(rawArgs[1])
      ? rawArgs[1]
      : 'item';
  const template = rawArgs[2];
  if (template === undefined) return [];
  return rows.map((row, index) => evaluateWithRowScope(template, itemVar, row, index));
}

const CHART_WIDGET_TYPES = new Set([
  'bar-chart',
  'line-chart',
  'pie-chart',
  'dual-axes-chart',
  'funnel-chart',
  'gauge-chart',
  'radar-chart',
  'area-chart',
  'stacked-bar-chart',
  'scatter-chart',
  'heatmap-chart',
  'treemap-chart',
  'sankey-chart',
  'waterfall-chart',
  'sparkline-metric',
  'synced-line-chart',
]);

/**
 * Anti-flicker gate: checks whether all data sources referenced by chart widgets in a streaming
 * snapshot have resolved declarations (preventing intermediate empty-reference chart re-mounts).
 */
export function areChartDataRefsResolved(
  spec: SurfaceSpec | null,
  unresolvedRefs: readonly string[],
): boolean {
  if (!spec) return false;
  if (unresolvedRefs.length > 0 && spec.widgets.length === 0) return false;
  const unresolvedSet = new Set(unresolvedRefs);
  const declaredSourceIds = new Set(spec.dataSources.map((s) => s.id));
  for (const widget of spec.widgets) {
    if (!CHART_WIDGET_TYPES.has(widget.type)) continue;
    if (unresolvedSet.has(widget.id)) return false;
    if (widget.binding && (!declaredSourceIds.has(widget.binding.sourceId) || unresolvedSet.has(widget.binding.sourceId))) {
      return false;
    }
  }
  return true;
}
