/**
 * Shared Statement Lexer/Parser & Controlled AST Helpers for OpenUI Lang (`@svadmin/surface/openui`).
 *
 * Unifies the OpenUI Lang line/statement parser across batch (`openui-compact.ts`) and
 * streaming (`openui-streaming.ts`) evaluators while compiling policy-governed `Query(...)`,
 * `Mutation(...)`, `Computed(...)`, `@Count`/`@Sum`/`@Filter` expressions, dot-path column
 * references, and sequential `Action([...])` chains without raw SQL or eval.
 */

import { isJsonValue } from './json.js';
import type { SurfaceMutationBinding } from './mutations.js';
import type {
  SurfaceParamDefinition,
  SurfaceParamFilterBinding,
  SurfaceParamFilterOperator,
} from './reactive-params.js';
import type {
  JsonPrimitive,
  JsonValue,
  SurfaceBinding,
  SurfaceDataSource,
  SurfacePolicy,
  SurfaceWidgetDefinition,
} from './types.js';
import { OPENUI_LIMITS, SurfaceOpenUIError } from './workflows/openui-guard.js';

export const COMPUTED_FN_NAMES: ReadonlySet<string> = new Set([
  '@Count',
  '@Sum',
  '@Avg',
  '@Min',
  '@Max',
  '@Round',
  '@Floor',
  '@Ceil',
  '@Abs',
  '@Filter',
  '@Sort',
  '@Pluck',
  '@First',
  '@Last',
  '@Each',
  '@FormatNumber',
  '@FormatCurrency',
  '@FormatPercent',
  '@FormatDate',
  '@Coalesce',
  '@Concat',
]);

export interface OpenUIRefToken {
  readonly __ref: string;
}

export interface ParsedOpenUICall {
  readonly lhs: string;
  readonly callee: string;
  readonly args: readonly unknown[];
}

export interface ControlledActionChainToken {
  readonly __openuiActionSequence: true;
  readonly steps: readonly unknown[];
}

const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/u;
const PARAM_TOKEN_RE = /^\$([A-Za-z_][A-Za-z0-9_]{0,63})$/u;
const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function isOpenUIRefToken(v: unknown): v is OpenUIRefToken {
  return Boolean(v) && typeof v === 'object' && '__ref' in (v as Record<string, unknown>);
}

export function isControlledActionChainToken(v: unknown): v is ControlledActionChainToken {
  return (
    Boolean(v) &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    (v as Record<string, unknown>)['__openuiActionSequence'] === true &&
    Array.isArray((v as Record<string, unknown>)['steps'])
  );
}

/**
 * Parses a single balanced OpenUI Lang statement (`lhs = Callee(arg1, arg2, ...)`),
 * supporting JSON literals, `$param` tokens, dot-path references (`orders.items.amount`),
 * `@Action(...)` literals, `@Count`/`@Sum`/`@Filter` computed calls, and `Action([...])` chains.
 */
export function parseSharedOpenUIStatement<TAction>(
  statementText: string,
  createAction: (tag: `@${string}`, args: readonly JsonValue[]) => TAction,
): ParsedOpenUICall {
  const line = statementText.replace(/\r?\n/gu, ' ').trim();
  if (line.length > OPENUI_LIMITS.statementCharacters) {
    throw new SurfaceOpenUIError('limit', 'OpenUI statement exceeds character limit');
  }
  const tokens: string[] = [];
  const lexer =
    /\s+|"(?:[^"\\]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"|-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|[$@]?[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*|[=(),[\]{}:]/uy;
  let offset = 0;
  while (offset < line.length) {
    lexer.lastIndex = offset;
    const tok = lexer.exec(line);
    if (!tok) {
      throw new SurfaceOpenUIError(
        'syntax',
        `Unsupported token in OpenUI statement: ${line.slice(offset, offset + 24)}`,
      );
    }
    offset = lexer.lastIndex;
    if (tok[0].trim()) tokens.push(tok[0]);
    if (tokens.length > OPENUI_LIMITS.tokens) {
      throw new SurfaceOpenUIError('limit', 'Too many tokens in statement');
    }
  }

  let at = 0;
  const take = (expected: string): void => {
    if (tokens[at++] !== expected) {
      throw new SurfaceOpenUIError('syntax', `Expected "${expected}"`);
    }
  };

  const parseVal = (depth: number): unknown => {
    if (depth > OPENUI_LIMITS.depth) {
      throw new SurfaceOpenUIError('limit', 'Nesting depth exceeded');
    }
    const tok = tokens[at++];
    if (tok === undefined) {
      throw new SurfaceOpenUIError('syntax', 'Unexpected end of statement');
    }
    if (tok.startsWith('"') || /^(?:-?[0-9]|true$|false$|null$)/u.test(tok)) {
      return JSON.parse(tok) as unknown;
    }
    if (PARAM_TOKEN_RE.test(tok)) {
      return tok;
    }
    if (tok === '[') {
      const arr: unknown[] = [];
      if (tokens[at] !== ']') {
        for (;;) {
          arr.push(parseVal(depth + 1));
          if (tokens[at] !== ',') break;
          at += 1;
        }
      }
      take(']');
      return arr;
    }
    if (tok === '{') {
      const obj: Record<string, unknown> = {};
      if (tokens[at] !== '}') {
        for (;;) {
          const kTok = tokens[at++];
          if (!kTok?.startsWith('"')) {
            throw new SurfaceOpenUIError('syntax', 'Object keys must be quoted strings');
          }
          const key = JSON.parse(kTok) as string;
          if (FORBIDDEN_KEYS.has(key) || Object.hasOwn(obj, key)) {
            throw new SurfaceOpenUIError('syntax', `Duplicate or unsafe key "${key}"`);
          }
          take(':');
          obj[key] = parseVal(depth + 1);
          if (tokens[at] !== ',') break;
          at += 1;
        }
      }
      take('}');
      return obj;
    }
    if (tok === 'Action' && tokens[at] === '(') {
      at += 1;
      const inner = parseVal(depth + 1);
      take(')');
      const steps = Array.isArray(inner) ? inner : [inner];
      return Object.freeze({
        __openuiActionSequence: true as const,
        steps: Object.freeze([...steps]),
      });
    }
    if (tok.startsWith('@') && tokens[at] === '(') {
      at += 1;
      if (COMPUTED_FN_NAMES.has(tok)) {
        const compArgs: unknown[] = [];
        if (tokens[at] !== ')') {
          for (;;) {
            compArgs.push(parseVal(depth + 1));
            if (tokens[at] !== ',') break;
            at += 1;
          }
        }
        take(')');
        return Object.freeze({
          __openuiComputed: true as const,
          fn: tok,
          args: Object.freeze(compArgs),
        });
      }
      const actionArgs: JsonValue[] = [];
      if (tokens[at] !== ')') {
        for (;;) {
          const v = parseVal(depth + 1);
          if (!isJsonValue(v)) {
            throw new SurfaceOpenUIError('syntax', 'Action arguments must be JSON literals');
          }
          actionArgs.push(v);
          if (tokens[at] !== ',') break;
          at += 1;
        }
      }
      take(')');
      return createAction(tok as `@${string}`, actionArgs);
    }
    const dotParts = tok.split('.');
    if (dotParts.every((p) => IDENT_RE.test(p) && !FORBIDDEN_KEYS.has(p))) {
      return { __ref: tok } satisfies OpenUIRefToken;
    }
    throw new SurfaceOpenUIError('syntax', `Unsupported expression token "${tok}"`);
  };

  const lhs = tokens[at++];
  if (!lhs || (!IDENT_RE.test(lhs) && !PARAM_TOKEN_RE.test(lhs)) || FORBIDDEN_KEYS.has(lhs)) {
    throw new SurfaceOpenUIError('syntax', `Invalid declaration identifier "${String(lhs ?? '')}"`);
  }
  take('=');
  const firstRhs = tokens[at];
  if (
    PARAM_TOKEN_RE.test(lhs) &&
    firstRhs !== undefined &&
    tokens[at + 1] === undefined &&
    (firstRhs.startsWith('"') || /^(?:-?[0-9]|true$|false$|null$)/u.test(firstRhs))
  ) {
    at += 1;
    const literalVal = JSON.parse(firstRhs) as JsonPrimitive;
    const inferredKind =
      typeof literalVal === 'number'
        ? 'number'
        : typeof literalVal === 'boolean'
          ? 'boolean'
          : 'string';
    return { lhs, callee: 'Param', args: [inferredKind, literalVal] };
  }
  const callee = tokens[at++];
  if (!callee || !IDENT_RE.test(callee)) {
    throw new SurfaceOpenUIError('syntax', 'Expected component/helper call');
  }
  take('(');
  const args: unknown[] = [];
  if (tokens[at] !== ')') {
    for (;;) {
      args.push(parseVal(1));
      if (tokens[at] !== ',') break;
      at += 1;
    }
  }
  take(')');
  if (at !== tokens.length) {
    throw new SurfaceOpenUIError('syntax', 'Trailing tokens after statement');
  }
  return { lhs, callee, args };
}

export function coerceOpenUIBindingArg(
  arg: unknown,
  dataKind: SurfaceWidgetDefinition['dataKind'],
): SurfaceBinding | undefined {
  if (arg === null || arg === undefined) return undefined;
  if (typeof arg === 'string' && arg.trim()) {
    const trimmed = arg.trim();
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx > 0) {
      return { sourceId: trimmed.slice(0, colonIdx), pointer: trimmed.slice(colonIdx + 1) };
    }
    const defaultPointer =
      dataKind === 'items' ? '/items' : dataKind === 'scalar' ? '/total' : undefined;
    return { sourceId: trimmed, ...(defaultPointer ? { pointer: defaultPointer } : {}) };
  }
  if (typeof arg === 'object' && !Array.isArray(arg) && !isOpenUIRefToken(arg)) {
    const rec = arg as Record<string, unknown>;
    if (typeof rec['sourceId'] === 'string') {
      return {
        sourceId: rec['sourceId'],
        ...(typeof rec['pointer'] === 'string' ? { pointer: rec['pointer'] } : {}),
      };
    }
  }
  return undefined;
}

/**
 * Compiles `q1 = Query(resource, filterParamMap?, optionsObj?)` into a policy-checked
 * `SurfaceDataSource` + reactive `$param` filter bindings. Rejects raw SQL or unauthorized resources.
 */
export function compileControlledOpenUIQuery(
  lhs: string,
  args: readonly unknown[],
  policy: SurfacePolicy,
): {
  readonly source: SurfaceDataSource;
  readonly filters: readonly SurfaceParamFilterBinding[];
} {
  const resource = args[0];
  if (typeof resource !== 'string' || !resource.trim() || /\s|;|select\s+/iu.test(resource)) {
    throw new SurfaceOpenUIError(
      'unsupported',
      'Direct raw SQL Query execution is prohibited; Query requires an authorized resource identifier',
    );
  }
  const resKey = resource.trim();
  const resPolicy = Object.hasOwn(policy.resources, resKey) ? policy.resources[resKey] : undefined;
  if (!resPolicy) {
    throw new SurfaceOpenUIError('invalid_surface', `Query resource "${resKey}" is not authorized in policy`);
  }

  const filters: SurfaceParamFilterBinding[] = [];
  const staticFilters: Array<{ field: string; operator: 'eq'; value: JsonPrimitive }> = [];
  const rawFilterMap = args[1];
  if (rawFilterMap && typeof rawFilterMap === 'object' && !Array.isArray(rawFilterMap)) {
    for (const [field, val] of Object.entries(rawFilterMap as Record<string, unknown>)) {
      if (typeof val === 'string' && val.startsWith('$') && val.length > 1) {
        filters.push({
          sourceId: lhs,
          field,
          operator: 'eq' as SurfaceParamFilterOperator,
          paramName: val.slice(1),
        });
      } else if (val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
        staticFilters.push({ field, operator: 'eq', value: val });
      }
    }
  }

  const rawOpts = args[2];
  const optsObj =
    rawOpts && typeof rawOpts === 'object' && !Array.isArray(rawOpts)
      ? (rawOpts as Record<string, unknown>)
      : {};
  const requestedPageSize = typeof optsObj['pageSize'] === 'number' ? optsObj['pageSize'] : 20;
  const maxAllowed = resPolicy.maxPageSize ?? 50;
  const pageSize = Math.max(1, Math.min(maxAllowed, Math.trunc(requestedPageSize)));

  const source: SurfaceDataSource = {
    id: lhs,
    type: 'resource-list',
    resource: resKey,
    pageSize,
    ...(staticFilters.length > 0 ? { filters: staticFilters } : {}),
  };

  return { source, filters };
}

/**
 * Compiles `m1 = Mutation(widgetId, resource, "create"|"update", allowedFields?, recordId?)`
 * into a policy-checked `SurfaceMutationBinding`.
 */
export function compileControlledOpenUIMutation(
  args: readonly unknown[],
  policy: SurfacePolicy,
): { readonly widgetId: string; readonly binding: SurfaceMutationBinding } {
  const [widgetId, resource, operation, rawFields, recordId] = args;
  if (
    typeof widgetId !== 'string' ||
    !widgetId.trim() ||
    typeof resource !== 'string' ||
    !resource.trim() ||
    (operation !== 'create' && operation !== 'update')
  ) {
    throw new SurfaceOpenUIError(
      'syntax',
      'Mutation requires (formWidgetId, resource, "create"|"update", fieldsArray?, recordId?)',
    );
  }
  const resPolicy = Object.hasOwn(policy.resources, resource) ? policy.resources[resource] : undefined;
  const mutRule = resPolicy?.mutations?.[operation];
  if (!resPolicy || !mutRule) {
    throw new SurfaceOpenUIError(
      'invalid_surface',
      `Mutation "${operation}" on resource "${resource}" is not permitted by SurfacePolicy`,
    );
  }
  if (Array.isArray(rawFields)) {
    const allowedSet = new Set(mutRule.allowedFields);
    for (const f of rawFields) {
      if (typeof f !== 'string' || !allowedSet.has(f)) {
        throw new SurfaceOpenUIError(
          'invalid_surface',
          `Mutation field "${String(f)}" on "${resource}.${operation}" is not authorized by SurfacePolicy`,
        );
      }
    }
  }
  if (operation === 'update' && recordId !== undefined && typeof recordId !== 'string' && typeof recordId !== 'number') {
    throw new SurfaceOpenUIError('syntax', 'Mutation update recordId must be a string or number when specified');
  }

  return {
    widgetId: widgetId.trim(),
    binding: {
      resource: resource.trim(),
      operation,
      ...(typeof recordId === 'string' || typeof recordId === 'number' ? { recordId } : {}),
    },
  };
}

export function serializeComputedDescriptor(expr: unknown): JsonValue {
  if (isJsonValue(expr)) return expr;
  if (expr && typeof expr === 'object' && !Array.isArray(expr)) {
    const rec = expr as Record<string, unknown>;
    if (rec['__openuiComputed'] === true && typeof rec['fn'] === 'string' && Array.isArray(rec['args'])) {
      return {
        __openuiComputed: true,
        fn: rec['fn'],
        args: (rec['args'] as unknown[]).map(serializeComputedDescriptor),
      };
    }
    if (typeof rec['__ref'] === 'string') {
      return { __ref: rec['__ref'] };
    }
  }
  return null;
}

export function validateActionOrSequenceCandidate<TInv>(
  candidate: unknown,
  validateSingle: (single: unknown) =>
    | { readonly ok: true; readonly invocation: TInv }
    | { readonly ok: false; readonly code: string; readonly message: string },
):
  | { readonly ok: true; readonly invocations: readonly TInv[] }
  | { readonly ok: false; readonly code: string; readonly message: string } {
  if (isControlledActionChainToken(candidate)) {
    if (candidate.steps.length === 0) {
      return { ok: false, code: 'invalid_action_args', message: 'Action([...]) sequence must contain at least one @Action step' };
    }
    const out: TInv[] = [];
    for (const step of candidate.steps) {
      const check = validateSingle(step);
      if (!check.ok) return check;
      out.push(check.invocation);
    }
    return { ok: true, invocations: out };
  }
  const single = validateSingle(candidate);
  if (!single.ok) return single;
  return { ok: true, invocations: [single.invocation] };
}

export function buildKnownParamDefsMap(
  params: ReadonlyMap<string, SurfaceParamDefinition>,
): ReadonlyMap<string, SurfaceParamDefinition> {
  return params;
}
