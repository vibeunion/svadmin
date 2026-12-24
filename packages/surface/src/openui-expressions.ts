import {
  compileSurfaceToSvelte,
  exportSurfaceAsRegistryBlock,
  type CompileSurfaceToSvelteOptions,
  type CompiledSurfaceSvelteArtifact,
  type ExportSurfaceBlockOptions,
  type ExportedSurfaceRegistryBlock,
} from './codegen.js';
import { isJsonValue } from './json.js';
import type { SurfaceMutationBinding } from './mutations.js';
import { BUILTIN_ANALYTICS_FUNCTIONS } from './openui-analytics-functions.js';
import { BUILTIN_COLLECTION_DATE_STDLIB_FUNCTIONS } from './openui-collection-date-stdlib.js';
import { BUILTIN_RECORD_METRIC_STDLIB_FUNCTIONS } from './openui-record-metric-stdlib.js';
import { BUILTIN_OBJECT_SET_STDLIB_FUNCTIONS } from './openui-object-set-stdlib.js';
import { BUILTIN_STAT_ARRAY_STDLIB_FUNCTIONS } from './openui-stat-array-stdlib.js';
import { BUILTIN_GROUP_DATE_STDLIB_FUNCTIONS } from './openui-group-date-stdlib.js';
import { BUILTIN_SET_WINDOW_STDLIB_FUNCTIONS } from './openui-set-window-stdlib.js';
import { BUILTIN_STRING_PREDICATE_STDLIB_FUNCTIONS } from './openui-string-predicate-stdlib.js';
import { BUILTIN_STDLIB_FUNCTIONS } from './openui-stdlib-functions.js';
import {
  evaluateOpenUIExpressionAst,
  isOpenUIExpressionLikeString,
  setOpenUIExpressionComputedDelegate,
  tryParseOpenUIExpressionAst,
  type OpenUIExpressionEvalContext,
} from './openui-bool-ast.js';
import {
  createCompactOpenUISignatureManifest,
  parseReactiveOpenUISurface,
  type OpenUIActionInvocation,
  type OpenUIActionSlotContract,
} from './openui-compact.js';
import {
  DEFAULT_OPENUI_FUNCTION_REGISTRY,
  OPENUI_V1_EXTRA_FUNCTIONS,
  evaluateOpenUICollectionV1,
  isOpenUITernary,
  isTruthyOpenUIValue,
  type OpenUIBuiltinV1FunctionName,
  type OpenUIFunctionRegistry,
} from './openui-lang-v1.js';
import {
  executeOpenUIClientRunAction,
  type ExecutedClientRunAction,
  type OpenUIToolProvider,
} from './openui-multiturn.js';
import { sanitizeOpenUIProgramLines } from './openui-reliability.js';
import {
  enforceRuntimeActionSlotAllowlist,
  sanitizeOpenUIUrl,
  type RuntimeActionSlotPolicy,
  type SanitizeOpenUIUrlOptions,
} from './openui-security-eval.js';
import type { SurfaceParamDefinition, SurfaceParamValues } from './reactive-params.js';
import type {
  JsonObject,
  JsonPrimitive,
  JsonValue,
  SurfaceCatalog,
  SurfacePolicy,
} from './types.js';
export type OpenUIComputedFunctionName =
  | '@Count'
  | '@Sum'
  | '@Avg'
  | '@Min'
  | '@Max'
  | '@Round'
  | '@Floor'
  | '@Ceil'
  | '@Abs'
  | '@Filter'
  | '@Sort'
  | '@Pluck'
  | OpenUIBuiltinV1FunctionName;
export const OPENUI_COMPUTED_FUNCTIONS: ReadonlySet<string> = new Set<string>([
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
  ...OPENUI_V1_EXTRA_FUNCTIONS,
]);
export interface OpenUIComputedCall {
  readonly __openuiComputed: true;
  readonly fn: string;
  readonly args: readonly unknown[];
}
export interface OpenUIComputedDiagnosticEvent {
  readonly code: 'unknown-function' | 'runtime-error';
  readonly fn: string;
  readonly message: string;
  readonly hint?: string;
}
export interface OpenUIExpressionContext {
  readonly data?: Readonly<Record<string, unknown>>;
  readonly params?: SurfaceParamValues;
  readonly functionRegistry?: OpenUIFunctionRegistry;
  readonly onDiagnostic?: (diagnostic: OpenUIComputedDiagnosticEvent) => void;
}
const EXTENDED_DEFAULT_REGISTRY = DEFAULT_OPENUI_FUNCTION_REGISTRY.extend([...BUILTIN_ANALYTICS_FUNCTIONS, ...BUILTIN_STDLIB_FUNCTIONS, ...BUILTIN_COLLECTION_DATE_STDLIB_FUNCTIONS, ...BUILTIN_RECORD_METRIC_STDLIB_FUNCTIONS, ...BUILTIN_STRING_PREDICATE_STDLIB_FUNCTIONS, ...BUILTIN_OBJECT_SET_STDLIB_FUNCTIONS, ...BUILTIN_STAT_ARRAY_STDLIB_FUNCTIONS, ...BUILTIN_GROUP_DATE_STDLIB_FUNCTIONS, ...BUILTIN_SET_WINDOW_STDLIB_FUNCTIONS]);

// Late-bind the AST evaluator to the real computed-function implementation (zero module cycle).
setOpenUIExpressionComputedDelegate((fn, args, ctx) =>
  evaluateOpenUIComputed(fn, args, ctx as unknown as OpenUIExpressionContext),
);
export function isOpenUIComputedFunctionName(
  name: string,
  registry: OpenUIFunctionRegistry = EXTENDED_DEFAULT_REGISTRY,
): boolean {
  return OPENUI_COMPUTED_FUNCTIONS.has(name) || registry.has(name);
}
export function createOpenUIComputedCall(
  fn: `@${string}`,
  args: readonly unknown[],
): OpenUIComputedCall {
  return Object.freeze({
    __openuiComputed: true as const,
    fn,
    args: Object.freeze([...args]),
  });
}
export function isOpenUIComputedCall(candidate: unknown): candidate is OpenUIComputedCall {
  return (
    Boolean(candidate) &&
    typeof candidate === 'object' &&
    !Array.isArray(candidate) &&
    (candidate as Record<string, unknown>)['__openuiComputed'] === true &&
    typeof (candidate as Record<string, unknown>)['fn'] === 'string'
  );
}
const FORBIDDEN_PATH_SEGMENTS = new Set(['__proto__', 'prototype', 'constructor']);
export function pluckOpenUIColumn(rows: readonly unknown[], fieldPath: string): JsonValue[] {
  const segments = fieldPath
    .split('.')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !FORBIDDEN_PATH_SEGMENTS.has(s));
  if (segments.length === 0) return [];
  const out: JsonValue[] = [];
  for (const row of rows) {
    let cur: unknown = row;
    for (const seg of segments) {
      if (Array.isArray(cur)) {
        cur = pluckOpenUIColumn(cur, seg);
      } else if (cur && typeof cur === 'object' && Object.hasOwn(cur, seg)) {
        cur = (cur as Record<string, unknown>)[seg];
      } else {
        cur = undefined;
        break;
      }
    }
    if (cur !== undefined && isJsonValue(cur)) {
      out.push(cur);
    }
  }
  return out;
}
export function resolveOpenUIDataPath(
  pathExpr: string,
  context: OpenUIExpressionContext,
): unknown {
  const trimmed = pathExpr.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('$')) {
    const paramKey = trimmed.slice(1);
    return context.params && Object.hasOwn(context.params, paramKey)
      ? context.params[paramKey]
      : null;
  }
  const parts = trimmed
    .split('.')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0 || parts.some((p) => FORBIDDEN_PATH_SEGMENTS.has(p))) {
    return undefined;
  }
  const rootKey = parts[0];
  if (!rootKey || !context.data || !Object.hasOwn(context.data, rootKey)) {
    return undefined;
  }
  let current: unknown = context.data[rootKey];
  for (let i = 1; i < parts.length; i += 1) {
    const seg = parts[i];
    if (!seg) continue;
    if (Array.isArray(current)) {
      return pluckOpenUIColumn(current, parts.slice(i).join('.'));
    }
    if (current && typeof current === 'object' && Object.hasOwn(current, seg)) {
      current = (current as Record<string, unknown>)[seg];
    } else {
      return undefined;
    }
  }
  return current;
}
function unwrapRowsArray(input: unknown): unknown[] {
  if (Array.isArray(input)) return input;
  if (input && typeof input === 'object') {
    const rec = input as Record<string, unknown>;
    if (Array.isArray(rec['items'])) return rec['items'];
    if (Array.isArray(rec['rows'])) return rec['rows'];
  }
  return [];
}
function toNumberArray(input: unknown, optionalField?: string): number[] {
  const target = unwrapRowsArray(input);
  const rawValues = optionalField ? pluckOpenUIColumn(target, optionalField) : target;
  const nums: number[] = [];
  for (const item of rawValues) {
    if (typeof item === 'number' && Number.isFinite(item)) {
      nums.push(item);
    } else if (typeof item === 'string' && item.trim() !== '') {
      const parsed = Number(item);
      if (Number.isFinite(parsed)) nums.push(parsed);
    }
  }
  return nums;
}
function readRowField(row: unknown, field: string): unknown {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return undefined;
  const segments = field.split('.').filter((s) => s.length > 0 && !FORBIDDEN_PATH_SEGMENTS.has(s));
  let cur: unknown = row;
  for (const seg of segments) {
    if (cur && typeof cur === 'object' && !Array.isArray(cur) && Object.hasOwn(cur, seg)) {
      cur = (cur as Record<string, unknown>)[seg];
    } else {
      return undefined;
    }
  }
  return cur;
}
function matchesFilterOp(cellValue: unknown, op: string, targetValue: unknown): boolean {
  switch (op) {
    case 'eq':
    case '==':
    case '=':
      return cellValue === targetValue;
    case 'ne':
    case '!=':
      return cellValue !== targetValue;
    case 'gt':
    case '>':
      return typeof cellValue === 'number' && typeof targetValue === 'number' && cellValue > targetValue;
    case 'gte':
    case '>=':
      return typeof cellValue === 'number' && typeof targetValue === 'number' && cellValue >= targetValue;
    case 'lt':
    case '<':
      return typeof cellValue === 'number' && typeof targetValue === 'number' && cellValue < targetValue;
    case 'lte':
    case '<=':
      return typeof cellValue === 'number' && typeof targetValue === 'number' && cellValue <= targetValue;
    case 'contains':
      return typeof cellValue === 'string' && typeof targetValue === 'string' && cellValue.toLowerCase().includes(targetValue.toLowerCase());
    case 'startswith':
      return typeof cellValue === 'string' && typeof targetValue === 'string' && cellValue.toLowerCase().startsWith(targetValue.toLowerCase());
    case 'endswith':
      return typeof cellValue === 'string' && typeof targetValue === 'string' && cellValue.toLowerCase().endsWith(targetValue.toLowerCase());
    case 'in':
      return Array.isArray(targetValue) && targetValue.includes(cellValue);
    default:
      return false;
  }
}
export function evaluateOpenUIValue(
  expr: unknown,
  context: OpenUIExpressionContext = {},
): JsonValue {
  if (isOpenUITernary(expr)) {
    const condVal = evaluateOpenUIValue(expr.condition, context);
    return isTruthyOpenUIValue(condVal)
      ? evaluateOpenUIValue(expr.truthy, context)
      : evaluateOpenUIValue(expr.falsy, context);
  }
  if (isOpenUIComputedCall(expr)) {
    return evaluateOpenUIComputed(expr.fn, expr.args, context);
  }
  if (typeof expr === 'string') {
    if (isOpenUIExpressionLikeString(expr)) {
      const ast = tryParseOpenUIExpressionAst(expr);
      if (ast) return evaluateOpenUIExpressionAst(ast, context as unknown as OpenUIExpressionEvalContext);
    }
    if (expr.startsWith('$') && expr.length > 1) {
      const resolved = resolveOpenUIDataPath(expr, context);
      return isJsonValue(resolved) ? resolved : null;
    }
    if (context.data && /^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*$/u.test(expr)) {
      const maybeData = Object.hasOwn(context.data, expr)
        ? context.data[expr]
        : expr.includes('.')
          ? resolveOpenUIDataPath(expr, context)
          : undefined;
      if (maybeData !== undefined && isJsonValue(maybeData)) return maybeData;
    }
    return expr;
  }
  if (expr && typeof expr === 'object' && !Array.isArray(expr) && '__ref' in (expr as Record<string, unknown>)) {
    const refPath = String((expr as { __ref: unknown }).__ref);
    const resolved =
      context.data && Object.hasOwn(context.data, refPath)
        ? context.data[refPath]
        : resolveOpenUIDataPath(refPath, context);
    return isJsonValue(resolved) ? resolved : null;
  }
  if (Array.isArray(expr)) {
    return expr.map((item) => evaluateOpenUIValue(item, context));
  }
  if (expr && typeof expr === 'object') {
    const out: Record<string, JsonValue> = {};
    for (const [k, v] of Object.entries(expr as Record<string, unknown>)) {
      if (!FORBIDDEN_PATH_SEGMENTS.has(k)) {
        out[k] = evaluateOpenUIValue(v, context);
      }
    }
    return out;
  }
  return isJsonValue(expr) ? expr : null;
}
export function evaluateOpenUIComputed(
  fn: string,
  rawArgs: readonly unknown[],
  context: OpenUIExpressionContext = {},
): JsonValue {
  const resolveInputCollection = (arg: unknown): unknown => {
    if (typeof arg === 'string' && !arg.startsWith('$') && context.data) {
      const direct = Object.hasOwn(context.data, arg)
        ? context.data[arg]
        : resolveOpenUIDataPath(arg, context);
      if (direct !== undefined) return direct;
    }
    return evaluateOpenUIValue(arg, context);
  };
  switch (fn) {
    case '@Count':
      return unwrapRowsArray(resolveInputCollection(rawArgs[0])).length;
    case '@Pluck': {
      const rows = unwrapRowsArray(resolveInputCollection(rawArgs[0]));
      const field = typeof rawArgs[1] === 'string' ? rawArgs[1] : '';
      return field ? pluckOpenUIColumn(rows, field) : [];
    }
    case '@First':
    case '@Last':
    case '@Each': {
      const rows = unwrapRowsArray(resolveInputCollection(rawArgs[0]));
      return evaluateOpenUICollectionV1(
        fn,
        rows,
        rawArgs,
        (tpl, scopedVar, row, index) =>
          evaluateOpenUIValue(tpl, {
            ...context,
            data: { ...(context.data ?? {}), [scopedVar]: row, [`${scopedVar}Index`]: index },
          }),
        readRowField,
      );
    }
    case '@Sum': {
      const field = typeof rawArgs[1] === 'string' ? rawArgs[1] : undefined;
      return toNumberArray(resolveInputCollection(rawArgs[0]), field).reduce((acc, n) => acc + n, 0);
    }
    case '@Avg': {
      const field = typeof rawArgs[1] === 'string' ? rawArgs[1] : undefined;
      const nums = toNumberArray(resolveInputCollection(rawArgs[0]), field);
      return nums.length === 0 ? 0 : nums.reduce((acc, n) => acc + n, 0) / nums.length;
    }
    case '@Min': {
      const field = typeof rawArgs[1] === 'string' ? rawArgs[1] : undefined;
      const nums = toNumberArray(resolveInputCollection(rawArgs[0]), field);
      return nums.length === 0 ? null : Math.min(...nums);
    }
    case '@Max': {
      const field = typeof rawArgs[1] === 'string' ? rawArgs[1] : undefined;
      const nums = toNumberArray(resolveInputCollection(rawArgs[0]), field);
      return nums.length === 0 ? null : Math.max(...nums);
    }
    case '@Round': {
      const val = Number(evaluateOpenUIValue(rawArgs[0], context));
      if (!Number.isFinite(val)) return 0;
      const digits = typeof rawArgs[1] === 'number' ? Math.max(0, Math.min(10, Math.trunc(rawArgs[1]))) : 0;
      const factor = 10 ** digits;
      return Math.round((val + Number.EPSILON) * factor) / factor;
    }
    case '@Floor': {
      const val = Number(evaluateOpenUIValue(rawArgs[0], context));
      return Number.isFinite(val) ? Math.floor(val) : 0;
    }
    case '@Ceil': {
      const val = Number(evaluateOpenUIValue(rawArgs[0], context));
      return Number.isFinite(val) ? Math.ceil(val) : 0;
    }
    case '@Abs': {
      const val = Number(evaluateOpenUIValue(rawArgs[0], context));
      return Number.isFinite(val) ? Math.abs(val) : 0;
    }
    case '@Filter': {
      const rows = unwrapRowsArray(resolveInputCollection(rawArgs[0]));
      const field = typeof rawArgs[1] === 'string' ? rawArgs[1] : '';
      const op = typeof rawArgs[2] === 'string' ? rawArgs[2] : 'eq';
      const targetVal = evaluateOpenUIValue(rawArgs[3], context);
      if (!field || targetVal === null || targetVal === '') return rows.filter(isJsonValue);
      return rows.filter((row) => matchesFilterOp(readRowField(row, field), op, targetVal)).filter(isJsonValue);
    }
    case '@Sort': {
      const rows = [...unwrapRowsArray(resolveInputCollection(rawArgs[0]))];
      const field = typeof rawArgs[1] === 'string' ? rawArgs[1] : '';
      const dirRaw = evaluateOpenUIValue(rawArgs[2] ?? 'asc', context);
      const desc = dirRaw === 'desc' || dirRaw === 'DESC';
      rows.sort((a, b) => {
        const av = field ? readRowField(a, field) : a;
        const bv = field ? readRowField(b, field) : b;
        if (av === bv) return 0;
        if (av === undefined || av === null) return 1;
        if (bv === undefined || bv === null) return -1;
        const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
        return desc ? -cmp : cmp;
      });
      return rows.filter(isJsonValue);
    }
    default: {
      const registry = context.functionRegistry ?? EXTENDED_DEFAULT_REGISTRY;
      const evaluatedArgs = rawArgs.map((a) => evaluateOpenUIValue(a, context));
      const outcome = registry.invoke(fn, evaluatedArgs, context.params);
      if (!outcome.ok && context.onDiagnostic) {
        const known = [...OPENUI_COMPUTED_FUNCTIONS, ...registry.specs.keys()];
        const lowerTarget = fn.toLowerCase();
        const suggestion = known.find(
          (candidate) =>
            candidate.toLowerCase() === lowerTarget ||
            candidate.toLowerCase().includes(lowerTarget.replace(/^@/u, '')) ||
            lowerTarget.replace(/^@/u, '').includes(candidate.toLowerCase().replace(/^@/u, '')),
        );
        const hint = suggestion
          ? `Did you mean ${suggestion}?`
          : `Register ${fn} via defineOpenUIFunction / extendSurfaceCatalog({ functions: { add } }).`;
        context.onDiagnostic({
          code: outcome.code,
          fn,
          message: outcome.code === 'unknown-function' ? `Unknown computed function "${fn}"` : `Runtime error in "${fn}"`,
          hint,
        });
      }
      return outcome.value;
    }
  }
}
export interface OpenUIActionSequence {
  readonly __openuiActionSequence: true;
  readonly steps: readonly OpenUIActionInvocation[];
}
export function createOpenUIActionSequence(
  steps: readonly OpenUIActionInvocation[],
): OpenUIActionSequence {
  return Object.freeze({
    __openuiActionSequence: true as const,
    steps: Object.freeze([...steps]),
  });
}
export function isOpenUIActionSequence(candidate: unknown): candidate is OpenUIActionSequence {
  return (
    Boolean(candidate) &&
    typeof candidate === 'object' &&
    !Array.isArray(candidate) &&
    (candidate as Record<string, unknown>)['__openuiActionSequence'] === true &&
    Array.isArray((candidate as Record<string, unknown>)['steps'])
  );
}
export interface OpenUIControlledApprovalRequest {
  readonly targetId: string;
  readonly args: JsonObject;
  readonly currentParams: SurfaceParamValues;
}
export interface OpenUIControlledApprovalDecision {
  readonly approved: boolean;
  readonly reason?: string;
}
export interface ExecuteOpenUIActionChainOptions {
  readonly steps: readonly OpenUIActionInvocation[];
  readonly paramDefs?: ReadonlyMap<string, SurfaceParamDefinition>;
  readonly initialParams?: SurfaceParamValues;
  readonly toolProvider?: OpenUIToolProvider;
  readonly knownSourceIds?: ReadonlySet<string>;
  readonly approvalRequiredTargets?: ReadonlySet<string>;
  readonly slotName?: string;
  readonly runtimeSlotPolicy?: RuntimeActionSlotPolicy;
  readonly urlPolicy?: SanitizeOpenUIUrlOptions;
  readonly onRequestApproval?: (
    request: OpenUIControlledApprovalRequest,
  ) => Promise<OpenUIControlledApprovalDecision> | OpenUIControlledApprovalDecision;
  readonly onToAssistant?: (prompt: string, context?: JsonObject) => void;
  readonly onOpenUrl?: (url: string, rel: 'noopener noreferrer') => void;
}
export interface ExecutedOpenUIActionChainResult {
  readonly ok: boolean;
  readonly status: 'completed' | 'rejected_by_operator' | 'step_failed' | 'security_blocked';
  readonly nextParams: SurfaceParamValues;
  readonly invalidatedSourceIds: readonly string[];
  readonly runResults: readonly ExecutedClientRunAction[];
  readonly haltedReason?: string;
}
function interpolateParamsInJson(val: JsonValue, params: SurfaceParamValues): JsonValue {
  if (typeof val === 'string' && val.startsWith('$') && val.length > 1) {
    const key = val.slice(1);
    return Object.hasOwn(params, key) ? (params[key] ?? null) : val;
  }
  if (Array.isArray(val)) return val.map((item) => interpolateParamsInJson(item, params));
  if (val && typeof val === 'object') {
    const out: Record<string, JsonValue> = {};
    for (const [k, v] of Object.entries(val)) out[k] = interpolateParamsInJson(v, params);
    return out;
  }
  return val;
}
export async function executeOpenUIActionChain(
  options: ExecuteOpenUIActionChainOptions,
): Promise<ExecutedOpenUIActionChainResult> {
  const workingParams: Record<string, JsonPrimitive> = { ...(options.initialParams ?? {}) };
  const invalidated = new Set<string>();
  const runResults: ExecutedClientRunAction[] = [];
  if (options.runtimeSlotPolicy) {
    const slotCheck = enforceRuntimeActionSlotAllowlist(
      options.slotName ?? 'default',
      options.runtimeSlotPolicy,
      options.steps,
    );
    if (!slotCheck.ok) {
      return {
        ok: false,
        status: 'security_blocked',
        nextParams: workingParams,
        invalidatedSourceIds: [],
        runResults,
        haltedReason: slotCheck.reason,
      };
    }
  }
  for (const step of options.steps) {
    if (step.action === '@Set') {
      const rawKey = typeof step.args[0] === 'string' ? step.args[0].replace(/^\$/u, '') : '';
      const nextVal = step.args[1];
      if (rawKey && (nextVal === null || typeof nextVal === 'string' || typeof nextVal === 'number' || typeof nextVal === 'boolean')) {
        workingParams[rawKey] = nextVal;
      }
      continue;
    }
    if (step.action === '@Reset') {
      for (const rawArg of step.args) {
        if (typeof rawArg !== 'string') continue;
        const paramKey = rawArg.replace(/^\$/u, '');
        const def = options.paramDefs?.get(paramKey);
        workingParams[paramKey] = def ? def.defaultValue : null;
      }
      continue;
    }
    if (step.action === '@Run') {
      const targetId = typeof step.args[0] === 'string' ? step.args[0].trim() : '';
      if (!targetId) continue;
      const hasTool = Boolean(options.toolProvider && Object.hasOwn(options.toolProvider, targetId));
      if (!hasTool && options.knownSourceIds?.has(targetId)) {
        invalidated.add(targetId);
        continue;
      }
      const rawArgsObj =
        step.args[1] && typeof step.args[1] === 'object' && !Array.isArray(step.args[1])
          ? (interpolateParamsInJson(step.args[1], workingParams) as JsonObject)
          : {};
      if (options.approvalRequiredTargets?.has(targetId)) {
        if (!options.onRequestApproval) {
          return {
            ok: false,
            status: 'rejected_by_operator',
            nextParams: workingParams,
            invalidatedSourceIds: [...invalidated],
            runResults,
            haltedReason: `Controlled mutation "${targetId}" requires an approval handler`,
          };
        }
        const decision = await options.onRequestApproval({
          targetId,
          args: rawArgsObj,
          currentParams: { ...workingParams },
        });
        if (!decision.approved) {
          return {
            ok: false,
            status: 'rejected_by_operator',
            nextParams: workingParams,
            invalidatedSourceIds: [...invalidated],
            runResults,
            haltedReason: decision.reason ?? `Operator rejected "${targetId}"`,
          };
        }
      }
      if (!options.toolProvider) {
        return {
          ok: false,
          status: 'step_failed',
          nextParams: workingParams,
          invalidatedSourceIds: [...invalidated],
          runResults,
          haltedReason: `No OpenUIToolProvider configured for @Run("${targetId}")`,
        };
      }
      const outcome = await executeOpenUIClientRunAction(
        { __openuiAction: true, action: '@Run', args: [targetId, rawArgsObj] },
        options.toolProvider,
        workingParams,
      );
      runResults.push(outcome);
      if (!outcome.ok) {
        return {
          ok: false,
          status: 'step_failed',
          nextParams: workingParams,
          invalidatedSourceIds: [...invalidated],
          runResults,
          ...(outcome.errorMessage ? { haltedReason: outcome.errorMessage } : {}),
        };
      }
      Object.assign(workingParams, outcome.paramPatch);
      for (const sid of outcome.invalidateSourceIds) invalidated.add(sid);
      continue;
    }
    if (step.action === '@ToAssistant' && typeof step.args[0] === 'string') {
      const ctx =
        step.args[1] && typeof step.args[1] === 'object' && !Array.isArray(step.args[1])
          ? (interpolateParamsInJson(step.args[1], workingParams) as JsonObject)
          : undefined;
      options.onToAssistant?.(step.args[0], ctx);
      continue;
    }
    if (step.action === '@OpenUrl' && typeof step.args[0] === 'string') {
      const safe = sanitizeOpenUIUrl(step.args[0], options.urlPolicy);
      if (!safe.ok || !safe.url) {
        return {
          ok: false,
          status: 'security_blocked',
          nextParams: workingParams,
          invalidatedSourceIds: [...invalidated],
          runResults,
          haltedReason: `@OpenUrl blocked: ${safe.blockedReason ?? 'unsafe_url'}`,
        };
      }
      options.onOpenUrl?.(safe.url, safe.rel);
    }
  }
  return {
    ok: true,
    status: 'completed',
    nextParams: workingParams,
    invalidatedSourceIds: [...invalidated],
    runResults,
  };
}
export interface ConditionalOpenUIPromptOptions {
  readonly allowedWidgetTypes?: readonly string[];
  readonly includeReactiveParams?: boolean;
  readonly includeComputedFunctions?: boolean;
  readonly includeControlledActions?: boolean;
  readonly editMode?: 'full' | 'delta';
}
export function generateConditionalOpenUIPrompt(
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
  options: ConditionalOpenUIPromptOptions = {},
): string {
  const allowSet = options.allowedWidgetTypes ? new Set(options.allowedWidgetTypes) : null;
  const filteredCatalog: SurfaceCatalog = allowSet
    ? { version: catalog.version, widgets: catalog.widgets.filter((w) => allowSet.has(w.type)) }
    : catalog;
  const signatures = createCompactOpenUISignatureManifest(filteredCatalog);
  const lines: string[] = [
    'Emit line-oriented OpenUI Lang declarations only (no Markdown fences or arbitrary JS/CSS).',
  ];
  if (options.editMode === 'delta') {
    lines.push(
      'Delta Edit Mode: Emit ONLY changed or newly added `id = Widget(...)` statements (and `#delete id` to remove). Omit unchanged widgets and `root` unless re-ordering.',
    );
  } else {
    lines.push(
      'Root syntax: root = Surface(surfaceId, title, [sourceRefs], [widgetRefs], gap?)',
      'Data sources: s1 = Source({"id":"s1","type":"resource-list","resource":"...","pageSize":20})',
    );
  }
  if (options.includeReactiveParams ?? true) {
    lines.push(
      'Reactive params & cross-filtering:',
      '  $p = Param("string"|"number"|"boolean"|"enum", defaultValue, label?, optionsArray?) or $p = defaultLiteral',
      '  bf = BindFilter(sourceId, field, operator, "$p")',
      '  cf = OnSelect(chartOrTableWidgetId, field, "$p")',
      '  vw = VisibleWhen(widgetId, "$p", operator, value?) or w = $p ? WidgetA(...) : null',
    );
  }
  if (options.includeComputedFunctions) {
    lines.push(
      'Pure client computed expressions (zero round-trip):',
      '  @Count(rows), @Sum(rows, field?), @Avg(rows, field?), @Min(rows, field?), @Max(rows, field?), @First(rows, field?), @Last(rows, field?)',
      '  @Round(n, digits?), @FormatNumber(n, digits?), @FormatCurrency(n, code?), @FormatPercent(n, digits?), @FormatCompact(n), @Coalesce(a, b), @If(cond, thenVal, elseVal), @Truncate(text, maxChars), @Filter(rows, field, op, valueOr$param), @Sort(rows, field, "asc"|"desc"), @Pluck(rows, field), @Each(rows, "item", expr)',
    );
  }
  if (options.includeControlledActions) {
    lines.push(
      'Controlled queries, mutations & sequential action chains (gated by host policy & operator approval):',
      '  q1 = Query(resource, {"$paramField": "$param"}, {"pageSize": 20})',
      '  m1 = Mutation(formWidgetId, resource, "create"|"update", ["field1", "field2"])',
      '  act = TriggerSlot(slotName, Action([@Run(targetId, {"field": "$p"}), @Run(sourceId), @Reset("$p")]))',
    );
  }
  lines.push(
    'Components (positional args follow signature order; trailing sourceId + span 1..12):',
    ...signatures.map((s) => `  ${s.signatureLine}`),
    'Allowed resources:',
  );
  for (const [res, rule] of Object.entries(policy.resources)) {
    const filters = rule.filterFields?.length ? ` filters=[${rule.filterFields.join(',')}]` : '';
    const sorts = rule.sortFields?.length ? ` sorts=[${rule.sortFields.join(',')}]` : '';
    const muts = rule.mutations
      ? ` mutations=[${[
          rule.mutations.create ? `create(${rule.mutations.create.allowedFields.join(',')})` : '',
          rule.mutations.update ? `update(${rule.mutations.update.allowedFields.join(',')})` : '',
        ].filter(Boolean).join(';')}]`
      : '';
    lines.push(`- ${res}: read=[${rule.readFields.join(',')}]${filters}${sorts}${muts} maxPage=${rule.maxPageSize ?? 50}`);
  }
  return lines.join('\n');
}
export interface CompileOpenUIProgramToSvelteOptions extends Omit<CompileSurfaceToSvelteOptions, 'paramBindings'> {
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
  readonly actionSlots?: Readonly<Record<string, OpenUIActionSlotContract>>;
  readonly sanitizeFirst?: boolean;
}
export function compileOpenUIProgramToSvelte(
  openUiProgram: string,
  options: CompileOpenUIProgramToSvelteOptions,
): CompiledSurfaceSvelteArtifact {
  const normalizedInput =
    options.sanitizeFirst ?? true
      ? sanitizeOpenUIProgramLines(openUiProgram, { catalog: options.catalog }).program
      : openUiProgram;
  const parsed = parseReactiveOpenUISurface(normalizedInput, {
    catalog: options.catalog,
    policy: options.policy,
    ...(options.actionSlots ? { actionSlots: options.actionSlots } : {}),
  });
  const mergedMutations: Record<string, SurfaceMutationBinding> = {
    ...(parsed.mutationBindings ?? {}),
    ...(options.mutations ?? {}),
  };
  return compileSurfaceToSvelte(parsed.spec, {
    ...(options.componentName ? { componentName: options.componentName } : {}),
    paramBindings: parsed.paramBindings,
    ...(Object.keys(mergedMutations).length > 0 ? { mutations: mergedMutations } : {}),
    ...(options.includeBanner !== undefined ? { includeBanner: options.includeBanner } : {}),
  });
}
export function exportOpenUIProgramAsRegistryBlock(
  openUiProgram: string,
  options: CompileOpenUIProgramToSvelteOptions & ExportSurfaceBlockOptions,
): ExportedSurfaceRegistryBlock {
  const normalizedInput =
    options.sanitizeFirst ?? true
      ? sanitizeOpenUIProgramLines(openUiProgram, { catalog: options.catalog }).program
      : openUiProgram;
  const parsed = parseReactiveOpenUISurface(normalizedInput, {
    catalog: options.catalog,
    policy: options.policy,
    ...(options.actionSlots ? { actionSlots: options.actionSlots } : {}),
  });
  const mergedMutations: Record<string, SurfaceMutationBinding> = {
    ...(parsed.mutationBindings ?? {}),
    ...(options.mutations ?? {}),
  };
  return exportSurfaceAsRegistryBlock(parsed.spec, {
    ...options,
    paramBindings: parsed.paramBindings,
    ...(Object.keys(mergedMutations).length > 0 ? { mutations: mergedMutations } : {}),
  });
}
