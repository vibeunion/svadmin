/**
 * Incremental Character/Token Streaming OpenUI Lang Partial AST Parser &
 * Bidirectional `$param` Interactive Control Compiler (`@svadmin/surface/openui`).
 *
 * Supports:
 * 1. Token-by-token / chunk-by-chunk SSE streaming (`createIncrementalOpenUISurfaceStream`
 *    and stateless `parseStreamingOpenUISurface`), splitting balanced statements across
 *    multi-line chunks while keeping unclosed trailing fragments in a partial widget preview.
 * 2. Top-of-file `root = Surface(id, title, [sources], [widgets], gap?)` forward references:
 *    mounts resolved widgets immediately while emitting exact grid-slot `pendingWidgets`
 *    skeletons for forward-referenced widgets whose definitions or sources are still streaming.
 * 3. Bidirectional `$param` interactive controls (`SelectControl`, `SegmentedFilter`,
 *    `DateRangeControl`, `SliderControl`, `SwitchControl`) + `@ToAssistant` context packaging.
 */

import type { SurfacePendingWidget } from './dsl.js';
import { isJsonValue } from './json.js';
import {
  createCompactOpenUISignatureManifest,
  createOpenUIActionInvocation,
  validateOpenUIActionSlot,
  type CompactWidgetSignature,
  type OpenUIActionInvocation,
  type OpenUIActionSlotContract,
  type OpenUIActionTag,
} from './openui-compact.js';
import {
  OPENUI_CONTROL_MACROS,
  compileBidirectionalControlMacro,
  packageOpenUIAssistantContext,
  type PackagedAssistantActionPayload,
} from './openui-controls.js';
import {
  coerceSurfaceParamValue,
  validateSurfaceParamBindings,
  type SurfaceParamActionBinding,
  type SurfaceParamBindingsSpec,
  type SurfaceParamDefinition,
  type SurfaceParamFilterBinding,
  type SurfaceParamFilterOperator,
  type SurfaceParamKind,
  type SurfaceWidgetVisibilityBinding,
} from './reactive-params.js';
import { extractPartialStreamingWidget, type PartialStreamingWidgetSnapshot } from './streaming-partial.js';
import {
  SURFACE_SCHEMA_VERSION,
  type JsonObject,
  type JsonPrimitive,
  type JsonValue,
  type SurfaceBinding,
  type SurfaceCatalog,
  type SurfaceDataSource,
  type SurfaceGridSpan,
  type SurfacePolicy,
  type SurfaceSpec,
  type SurfaceVisibilityOperator,
  type SurfaceWidget,
  type SurfaceWidgetDefinition,
} from './types.js';
import { validateSurfaceSpec } from './validation.js';
import { OPENUI_LIMITS, SurfaceOpenUIError } from './workflows/openui-guard.js';

export { compileBidirectionalControlMacro, packageOpenUIAssistantContext, type PackagedAssistantActionPayload };

export interface StreamingOpenUISurfaceSnapshot {
  readonly complete: boolean;
  readonly spec: SurfaceSpec | null;
  readonly paramBindings: SurfaceParamBindingsSpec;
  readonly pendingWidgets: readonly SurfacePendingWidget[];
  readonly partialWidget: PartialStreamingWidgetSnapshot | null;
  readonly unresolvedRefs: readonly string[];
  readonly validatedActions: readonly OpenUIActionInvocation[];
}

export interface IncrementalOpenUISurfaceStream {
  push(chunk: string): StreamingOpenUISurfaceSnapshot;
  finish(): StreamingOpenUISurfaceSnapshot;
  getSnapshot(): StreamingOpenUISurfaceSnapshot;
}

const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/u;
const PARAM_TOKEN_RE = /^\$([A-Za-z_][A-Za-z0-9_]{0,63})$/u;
const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const FILTER_OPERATORS = new Set<SurfaceParamFilterOperator>([
  'eq', 'ne', 'lt', 'lte', 'gt', 'gte', 'contains', 'startswith', 'endswith',
]);
const VISIBILITY_OPERATORS = new Set<SurfaceVisibilityOperator>([
  'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'truthy', 'falsy', 'in', 'notIn',
]);

interface RefToken {
  readonly __ref: string;
}

interface ParsedCall {
  readonly lhs: string;
  readonly callee: string;
  readonly args: readonly unknown[];
}

function isRef(v: unknown): v is RefToken {
  return !!v && typeof v === 'object' && '__ref' in (v as Record<string, unknown>);
}

/**
 * Splits a growing character buffer into complete balanced OpenUI statements
 * (handling multi-line arrays/objects and comments) plus any unclosed trailing fragment.
 */
export function splitBalancedOpenUIStatements(buffer: string): {
  readonly completed: readonly string[];
  readonly pendingBuffer: string;
} {
  const completed: string[] = [];
  let stmtStart = 0;
  let inString = false;
  let escaped = false;
  let inLineComment = false;
  let parenDepth = 0;
  let bracketDepth = 0;
  let braceDepth = 0;

  for (let i = 0; i < buffer.length; i += 1) {
    const ch = buffer.charAt(i);
    const next = i + 1 < buffer.length ? buffer.charAt(i + 1) : '';

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        if (parenDepth === 0 && bracketDepth === 0 && braceDepth === 0) {
          const candidate = buffer.slice(stmtStart, i).trim();
          if (candidate && !candidate.startsWith('//')) completed.push(candidate);
          stmtStart = i + 1;
        }
      }
      continue;
    }

    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i += 1;
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === '(') parenDepth += 1;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === '[') bracketDepth += 1;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === '{') braceDepth += 1;
    else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
    else if (ch === '\n' && parenDepth === 0 && bracketDepth === 0 && braceDepth === 0) {
      const candidate = buffer.slice(stmtStart, i).trim();
      if (candidate && !candidate.startsWith('//')) {
        completed.push(candidate);
      }
      stmtStart = i + 1;
    }
  }

  const tail = buffer.slice(stmtStart).trim();
  if (!tail || tail.startsWith('//')) {
    return { completed, pendingBuffer: '' };
  }
  if (!inString && !inLineComment && parenDepth === 0 && bracketDepth === 0 && braceDepth === 0 && tail.endsWith(')')) {
    completed.push(tail);
    return { completed, pendingBuffer: '' };
  }
  return { completed, pendingBuffer: tail };
}

export function parseOpenUIStatement(statementText: string): ParsedCall {
  const line = statementText.replace(/\r?\n/gu, ' ').trim();
  if (line.length > OPENUI_LIMITS.statementCharacters) {
    throw new SurfaceOpenUIError('limit', 'OpenUI statement exceeds character limit');
  }
  const tokens: string[] = [];
  const lexer =
    /\s+|"(?:[^"\\]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"|-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|[$@]?[A-Za-z_][A-Za-z0-9_]*|[=(),[\]{}:]/uy;
  let offset = 0;
  while (offset < line.length) {
    lexer.lastIndex = offset;
    const tok = lexer.exec(line);
    if (!tok) throw new SurfaceOpenUIError('syntax', `Unsupported token in OpenUI statement: ${line.slice(offset, offset + 24)}`);
    offset = lexer.lastIndex;
    if (tok[0].trim()) tokens.push(tok[0]);
    if (tokens.length > OPENUI_LIMITS.tokens) throw new SurfaceOpenUIError('limit', 'Too many tokens in statement');
  }

  let at = 0;
  const take = (expected: string): void => {
    if (tokens[at++] !== expected) throw new SurfaceOpenUIError('syntax', `Expected "${expected}"`);
  };

  const parseVal = (depth: number): unknown => {
    if (depth > OPENUI_LIMITS.depth) throw new SurfaceOpenUIError('limit', 'Nesting depth exceeded');
    const tok = tokens[at++];
    if (tok === undefined) throw new SurfaceOpenUIError('syntax', 'Unexpected end of statement');
    if (tok.startsWith('"') || /^(?:-?[0-9]|true$|false$|null$)/u.test(tok)) {
      return JSON.parse(tok) as unknown;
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
          if (!kTok?.startsWith('"')) throw new SurfaceOpenUIError('syntax', 'Object keys must be quoted strings');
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
    if (tok.startsWith('@') && tokens[at] === '(') {
      at += 1;
      const actionArgs: JsonValue[] = [];
      if (tokens[at] !== ')') {
        for (;;) {
          const v = parseVal(depth + 1);
          if (!isJsonValue(v)) throw new SurfaceOpenUIError('syntax', 'Action arguments must be JSON literals');
          actionArgs.push(v);
          if (tokens[at] !== ',') break;
          at += 1;
        }
      }
      take(')');
      return createOpenUIActionInvocation(tok as OpenUIActionTag, actionArgs);
    }
    if (IDENT_RE.test(tok) && !FORBIDDEN_KEYS.has(tok)) {
      return { __ref: tok } satisfies RefToken;
    }
    throw new SurfaceOpenUIError('syntax', `Unsupported expression token "${tok}"`);
  };

  const lhs = tokens[at++];
  if (!lhs || (!IDENT_RE.test(lhs) && !PARAM_TOKEN_RE.test(lhs)) || FORBIDDEN_KEYS.has(lhs)) {
    throw new SurfaceOpenUIError('syntax', `Invalid declaration identifier "${String(lhs ?? '')}"`);
  }
  take('=');
  const callee = tokens[at++];
  if (!callee || !IDENT_RE.test(callee)) throw new SurfaceOpenUIError('syntax', 'Expected component/helper call');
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
  if (at !== tokens.length) throw new SurfaceOpenUIError('syntax', 'Trailing tokens after statement');
  return { lhs, callee, args };
}

function coerceBindingArg(arg: unknown, dataKind: SurfaceWidgetDefinition['dataKind']): SurfaceBinding | undefined {
  if (arg === null || arg === undefined) return undefined;
  if (typeof arg === 'string' && arg.trim()) {
    const trimmed = arg.trim();
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx > 0) {
      return { sourceId: trimmed.slice(0, colonIdx), pointer: trimmed.slice(colonIdx + 1) };
    }
    const defaultPointer = dataKind === 'items' ? '/items' : dataKind === 'scalar' ? '/total' : undefined;
    return { sourceId: trimmed, ...(defaultPointer ? { pointer: defaultPointer } : {}) };
  }
  if (typeof arg === 'object' && !Array.isArray(arg) && !isRef(arg)) {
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

function instantiateCompactWidgetNode(
  sig: CompactWidgetSignature,
  def: SurfaceWidgetDefinition,
  args: readonly unknown[],
  knownSourceIds?: ReadonlySet<string>,
): SurfaceWidget {
  if (args.length < 1 || typeof args[0] !== 'string' || !args[0].trim()) {
    throw new SurfaceOpenUIError('syntax', `${sig.openUiName} requires a string widget id as its first argument`);
  }
  const id = args[0];
  const second = args[1];
  const firstPropIsObjectInSchema = sig.positionalProps[0]?.typeHint === 'object';
  if (
    second &&
    typeof second === 'object' &&
    !Array.isArray(second) &&
    !isRef(second) &&
    args.length <= 4 &&
    (!firstPropIsObjectInSchema || sig.positionalProps.length > 1)
  ) {
    if (!isJsonValue(second)) throw new SurfaceOpenUIError('syntax', `${sig.openUiName} props object must be pure JSON`);
    const binding = coerceBindingArg(args[2], def.dataKind);
    const span = typeof args[3] === 'number' ? (args[3] as SurfaceGridSpan) : undefined;
    return {
      id,
      type: def.type,
      props: second as JsonObject,
      ...(binding ? { binding } : {}),
      ...(span ? { placement: { columnSpan: span } } : {}),
    };
  }

  const requiredCount = sig.positionalProps.filter((p) => p.required).length;
  const remaining = [...args.slice(1)];
  let span: SurfaceGridSpan | undefined;
  let binding: SurfaceBinding | undefined;

  if (remaining.length > requiredCount) {
    const last = remaining[remaining.length - 1];
    const propAtSlot = sig.positionalProps[remaining.length - 1];
    const slotAcceptsNumber = Boolean(propAtSlot && propAtSlot.typeHint.includes('number'));
    if (
      typeof last === 'number' &&
      Number.isInteger(last) &&
      last >= 1 &&
      last <= 12 &&
      (remaining.length > sig.positionalProps.length || !slotAcceptsNumber)
    ) {
      span = last as SurfaceGridSpan;
      remaining.pop();
    }
  }
  if (def.dataKind !== 'none' && remaining.length > requiredCount) {
    const last = remaining[remaining.length - 1];
    const isExplicitSourceMatch =
      (typeof last === 'string' && (last.includes(':') || Boolean(knownSourceIds?.has(last)))) ||
      (typeof last === 'object' && last !== null && !Array.isArray(last) && !isRef(last) && 'sourceId' in last);
    if (remaining.length > sig.positionalProps.length || isExplicitSourceMatch) {
      const maybeBind = coerceBindingArg(last, def.dataKind);
      if (maybeBind || last === null) {
        binding = maybeBind;
        remaining.pop();
      }
    }
  }

  const props: Record<string, JsonValue> = {};
  sig.positionalProps.forEach((p, idx) => {
    if (idx >= remaining.length || remaining[idx] === undefined || remaining[idx] === null) return;
    const val = remaining[idx];
    if (!isJsonValue(val)) {
      throw new SurfaceOpenUIError('syntax', `Positional argument "${p.name}" on ${sig.openUiName} must be JSON`);
    }
    props[p.name] = val;
  });

  return {
    id,
    type: def.type,
    props,
    ...(binding ? { binding } : {}),
    ...(span ? { placement: { columnSpan: span } } : {}),
  };
}

function extractInFlightOpenUIPartialWidget(pendingBuffer: string): PartialStreamingWidgetSnapshot | null {
  const structured = extractPartialStreamingWidget(pendingBuffer);
  if (structured) return structured;
  const trimmed = pendingBuffer.trim();
  if (!trimmed) return null;
  const header =
    /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([A-Z][A-Za-z0-9]*)\s*\(\s*"([^"\\]{1,64})"(?:\s*,\s*"([^"\\]{0,80}))?/u.exec(
      trimmed,
    );
  if (!header?.[1] || !header[2] || !header[3] || header[2] === 'Surface' || header[2] === 'Source') {
    return null;
  }
  const ref = header[1];
  const callee = header[2];
  const widgetId = header[3];
  const partialTitle = header[4]?.trim() || `${callee} (${widgetId})`;
  return {
    ref,
    widgetId,
    widgetType: callee.toLowerCase().includes('table') ? 'resource-table' : 'surface-form',
    title: partialTitle,
    items: [{ name: widgetId, field: widgetId, label: partialTitle }],
    streamingIncomplete: true,
  };
}

export interface StreamingOpenUIOptions {
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
  readonly actionSlots?: Readonly<Record<string, OpenUIActionSlotContract>>;
}

export function parseStreamingOpenUISurface(
  rawBuffer: string,
  options: StreamingOpenUIOptions,
  final = false,
): StreamingOpenUISurfaceSnapshot {
  if (rawBuffer.length > OPENUI_LIMITS.characters) {
    throw new SurfaceOpenUIError('limit', 'OpenUI Surface program exceeds maximum size');
  }
  const signatures = createCompactOpenUISignatureManifest(options.catalog);
  const sigByOpenUi = new Map(signatures.map((s) => [s.openUiName, s]));
  const defByType = new Map(options.catalog.widgets.map((w) => [w.type, w]));
  const hasSurfaceFormInCatalog = defByType.has('surface-form');

  const { completed, pendingBuffer } = splitBalancedOpenUIStatements(rawBuffer);
  if (completed.length > OPENUI_LIMITS.statements) {
    throw new SurfaceOpenUIError('limit', 'Too many OpenUI Surface statements');
  }
  if (final && pendingBuffer.length > 0) {
    // Force parse on finalization so syntax errors are surfaced cleanly
    parseOpenUIStatement(pendingBuffer);
  }

  const params = new Map<string, SurfaceParamDefinition>();
  const filterBindings: SurfaceParamFilterBinding[] = [];
  const visibilityBindings: SurfaceWidgetVisibilityBinding[] = [];
  const actionBindings: SurfaceParamActionBinding[] = [];
  const sourcesByVar = new Map<string, SurfaceDataSource>();
  const widgetsByVar = new Map<string, SurfaceWidget>();
  const orderedWidgetVars: string[] = [];
  const validatedActions: OpenUIActionInvocation[] = [];
  let rootCall: ParsedCall | undefined;

  for (const stmtText of completed) {
    let stmt: ParsedCall;
    try {
      stmt = parseOpenUIStatement(stmtText);
    } catch (err) {
      if (final) throw err;
      continue;
    }

    if (stmt.callee === 'Query' || stmt.callee === 'Mutation') {
      throw new SurfaceOpenUIError('unsupported', 'Direct OpenUI Query/Mutation execution is prohibited');
    }

    const paramMatch = PARAM_TOKEN_RE.exec(stmt.lhs);
    if (paramMatch?.[1]) {
      if (stmt.callee !== 'Param') {
        throw new SurfaceOpenUIError('syntax', `State variable "${stmt.lhs}" must use Param(...)`);
      }
      const name = paramMatch[1];
      const [kind, defaultVal, label, enumOpts, minVal, maxVal] = stmt.args;
      if (kind !== 'string' && kind !== 'number' && kind !== 'boolean' && kind !== 'enum') {
        throw new SurfaceOpenUIError('syntax', `Invalid Param kind "${String(kind)}" for "$${name}"`);
      }
      const def: SurfaceParamDefinition = {
        name,
        kind: kind as SurfaceParamKind,
        defaultValue: (defaultVal ?? null) as JsonPrimitive,
        ...(typeof label === 'string' ? { label } : {}),
        ...(Array.isArray(enumOpts) ? { options: enumOpts as JsonPrimitive[] } : {}),
        ...(typeof minVal === 'number' ? { min: minVal } : {}),
        ...(typeof maxVal === 'number' ? { max: maxVal } : {}),
      };
      const coerced = coerceSurfaceParamValue(def, def.defaultValue);
      if (!coerced.ok) throw new SurfaceOpenUIError('invalid_surface', coerced.message);
      params.set(name, def);
      continue;
    }

    if (stmt.lhs === 'root') {
      if (stmt.callee !== 'Surface') {
        throw new SurfaceOpenUIError('syntax', 'root must be initialized with Surface(...)');
      }
      rootCall = stmt;
      continue;
    }

    if (stmt.callee === 'Source') {
      const raw = stmt.args[0];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw) || isRef(raw) || !isJsonValue(raw)) {
        if (final) throw new SurfaceOpenUIError('syntax', 'Source(...) expects a JSON source object');
        continue;
      }
      sourcesByVar.set(stmt.lhs, raw as unknown as SurfaceDataSource);
      continue;
    }

    if (stmt.callee === 'BindFilter') {
      const [sourceId, field, operator, rawParam] = stmt.args;
      if (
        typeof sourceId === 'string' &&
        typeof field === 'string' &&
        typeof operator === 'string' &&
        FILTER_OPERATORS.has(operator as SurfaceParamFilterOperator) &&
        typeof rawParam === 'string'
      ) {
        filterBindings.push({
          sourceId,
          field,
          operator: operator as SurfaceParamFilterOperator,
          paramName: rawParam.replace(/^\$/u, ''),
        });
      } else if (final) {
        throw new SurfaceOpenUIError('syntax', 'Invalid BindFilter statement');
      }
      continue;
    }

    if (stmt.callee === 'VisibleWhen') {
      const [widgetId, rawParam, operator, condVal] = stmt.args;
      if (
        typeof widgetId === 'string' &&
        typeof rawParam === 'string' &&
        typeof operator === 'string' &&
        VISIBILITY_OPERATORS.has(operator as SurfaceVisibilityOperator)
      ) {
        visibilityBindings.push({
          widgetId,
          condition: {
            param: rawParam.replace(/^\$/u, ''),
            operator: operator as SurfaceVisibilityOperator,
            ...(condVal !== undefined && isJsonValue(condVal)
              ? { value: condVal as JsonPrimitive | readonly JsonPrimitive[] }
              : {}),
          },
        });
      } else if (final) {
        throw new SurfaceOpenUIError('syntax', 'Invalid VisibleWhen statement');
      }
      continue;
    }

    if (stmt.callee === 'BindAction') {
      const [widgetId, event, paramMap] = stmt.args;
      if (
        typeof widgetId === 'string' &&
        (event === 'select-record' || event === 'submit-values') &&
        paramMap &&
        typeof paramMap === 'object' &&
        !Array.isArray(paramMap) &&
        !isRef(paramMap)
      ) {
        actionBindings.push({ widgetId, event, paramMap: paramMap as Record<string, string> });
      } else if (final) {
        throw new SurfaceOpenUIError('syntax', 'Invalid BindAction statement');
      }
      continue;
    }

    if (stmt.callee === 'TriggerSlot') {
      const [slotKey, actionCandidate] = stmt.args;
      if (typeof slotKey !== 'string' || !options.actionSlots?.[slotKey]) {
        if (final) throw new SurfaceOpenUIError('unsupported', `Unregistered action slot "${String(slotKey)}"`);
        continue;
      }
      const verdict = validateOpenUIActionSlot({ ...options.actionSlots[slotKey], knownParams: params }, actionCandidate);
      if (!verdict.ok) throw new SurfaceOpenUIError('invalid_surface', `${verdict.code}: ${verdict.message}`);
      validatedActions.push(verdict.invocation);
      continue;
    }

    if (OPENUI_CONTROL_MACROS.has(stmt.callee)) {
      if (!hasSurfaceFormInCatalog) {
        if (final) {
          throw new SurfaceOpenUIError('unsupported', `${stmt.callee} requires surface-form in the SurfaceCatalog`);
        }
        continue;
      }
      const compiled = compileBidirectionalControlMacro(stmt.callee, stmt.args, params);
      widgetsByVar.set(stmt.lhs, compiled.widget);
      orderedWidgetVars.push(stmt.lhs);
      actionBindings.push(compiled.actionBinding);
      continue;
    }

    const sig = sigByOpenUi.get(stmt.callee);
    const def = sig ? defByType.get(sig.widgetType) : undefined;
    if (!sig || !def) {
      if (final) throw new SurfaceOpenUIError('unsupported', `Unregistered OpenUI component "${stmt.callee}"`);
      continue;
    }
    const knownIds = new Set([...sourcesByVar.values()].map((s) => s.id));
    widgetsByVar.set(stmt.lhs, instantiateCompactWidgetNode(sig, def, stmt.args, knownIds));
    orderedWidgetVars.push(stmt.lhs);
  }

  const partialWidget = final ? null : extractInFlightOpenUIPartialWidget(pendingBuffer);

  let surfaceId = 'streaming_surface';
  let title = 'Generating Surface…';
  let gap: 'sm' | 'md' | 'lg' | undefined;
  let requestedSourceRefs: readonly string[] = [...sourcesByVar.keys()];
  let requestedWidgetRefs: readonly string[] = orderedWidgetVars;

  if (rootCall) {
    const [rId, rTitle, rawSources, rawWidgets, rGap] = rootCall.args;
    if (typeof rId === 'string' && rId.trim()) surfaceId = rId;
    if (typeof rTitle === 'string' && rTitle.trim()) title = rTitle;
    if (rGap === 'sm' || rGap === 'md' || rGap === 'lg') gap = rGap;
    if (Array.isArray(rawSources)) {
      requestedSourceRefs = rawSources.filter(isRef).map((r) => r.__ref);
    }
    if (Array.isArray(rawWidgets)) {
      requestedWidgetRefs = rawWidgets.filter(isRef).map((r) => r.__ref);
    }
  } else if (final) {
    throw new SurfaceOpenUIError('syntax', 'Missing root = Surface(...) declaration');
  }

  const unresolvedRefs: string[] = [];
  const dataSources: SurfaceDataSource[] = [];
  for (const sRef of requestedSourceRefs) {
    const found = sourcesByVar.get(sRef);
    if (!found) {
      if (final) throw new SurfaceOpenUIError('syntax', `Unresolved Source reference "${sRef}"`);
      unresolvedRefs.push(sRef);
      continue;
    }
    dataSources.push(found);
  }
  const availableSourceIds = new Set(dataSources.map((s) => s.id));
  const visByWidget = new Map(visibilityBindings.map((v) => [v.widgetId, v.condition]));

  const resolvedWidgets: SurfaceWidget[] = [];
  const pendingWidgets: SurfacePendingWidget[] = [];

  requestedWidgetRefs.forEach((wRef, slotIndex) => {
    const base = widgetsByVar.get(wRef);
    if (!base) {
      if (final) throw new SurfaceOpenUIError('syntax', `Unresolved Widget reference "${wRef}"`);
      unresolvedRefs.push(wRef);
      pendingWidgets.push({ id: wRef, slotIndex, columnSpan: 6 });
      return;
    }
    if (base.binding && !availableSourceIds.has(base.binding.sourceId)) {
      if (final) throw new SurfaceOpenUIError('syntax', `Widget "${base.id}" references unresolved source "${base.binding.sourceId}"`);
      unresolvedRefs.push(base.binding.sourceId);
      pendingWidgets.push({
        id: base.id,
        slotIndex,
        columnSpan: base.placement?.columnSpan ?? 6,
      });
      return;
    }
    const cond = visByWidget.get(base.id) && params.has(visByWidget.get(base.id)?.param ?? '')
      ? visByWidget.get(base.id)
      : undefined;
    resolvedWidgets.push(cond ? { ...base, visibleWhen: cond } : base);
  });

  const resolvedWidgetIds = new Set(resolvedWidgets.map((w) => w.id));
  const activeFilters = filterBindings.filter(
    (fb) => availableSourceIds.has(fb.sourceId) && params.has(fb.paramName),
  );
  const activeActions = actionBindings.filter(
    (ab) => resolvedWidgetIds.has(ab.widgetId) && Object.values(ab.paramMap).every((p) => params.has(p)),
  );
  const activeVis = visibilityBindings.filter(
    (vb) => resolvedWidgetIds.has(vb.widgetId) && params.has(vb.condition.param),
  );

  const paramBindings: SurfaceParamBindingsSpec = {
    params: [...params.values()],
    ...(activeFilters.length > 0 ? { filters: activeFilters } : {}),
    ...(activeActions.length > 0 ? { actions: activeActions } : {}),
    ...(activeVis.length > 0 ? { visibility: activeVis } : {}),
  };

  if (!rootCall && resolvedWidgets.length === 0) {
    return {
      complete: false,
      spec: null,
      paramBindings,
      pendingWidgets,
      partialWidget,
      unresolvedRefs,
      validatedActions,
    };
  }

  const candidateSpec: SurfaceSpec = {
    schemaVersion: SURFACE_SCHEMA_VERSION,
    catalogVersion: options.catalog.version,
    surfaceId,
    title,
    layout: {
      type: 'grid',
      columns: 12,
      ...(gap ? { gap } : {}),
    },
    dataSources,
    widgets: resolvedWidgets,
  };

  const specCheck = validateSurfaceSpec(candidateSpec, options.catalog, options.policy);
  if (!specCheck.ok) {
    if (final) {
      throw new SurfaceOpenUIError(
        'invalid_surface',
        specCheck.issues.map((i) => `${i.code}:${i.path}`).join(', '),
      );
    }
    return {
      complete: false,
      spec: null,
      paramBindings,
      pendingWidgets,
      partialWidget,
      unresolvedRefs,
      validatedActions,
    };
  }

  const paramIssues = validateSurfaceParamBindings(specCheck.value, paramBindings, options.policy);
  if (paramIssues.length > 0 && final) {
    throw new SurfaceOpenUIError(
      'invalid_surface',
      paramIssues.map((i) => `${i.code}:${i.path}:${i.message}`).join(', '),
    );
  }

  return {
    complete: final,
    spec: specCheck.value,
    paramBindings,
    pendingWidgets: final ? [] : pendingWidgets,
    partialWidget: final ? null : partialWidget,
    unresolvedRefs: final ? [] : unresolvedRefs,
    validatedActions,
  };
}

export function createIncrementalOpenUISurfaceStream(
  options: StreamingOpenUIOptions,
): IncrementalOpenUISurfaceStream {
  let buffer = '';
  let closed = false;
  let snapshot: StreamingOpenUISurfaceSnapshot = {
    complete: false,
    spec: null,
    paramBindings: { params: [] },
    pendingWidgets: [],
    partialWidget: null,
    unresolvedRefs: [],
    validatedActions: [],
  };

  return {
    push(chunk: string): StreamingOpenUISurfaceSnapshot {
      if (closed) throw new SurfaceOpenUIError('limit', 'OpenUI Surface stream is already closed');
      buffer += chunk;
      snapshot = parseStreamingOpenUISurface(buffer, options, false);
      return snapshot;
    },
    finish(): StreamingOpenUISurfaceSnapshot {
      if (closed) return snapshot;
      closed = true;
      snapshot = parseStreamingOpenUISurface(buffer, options, true);
      return snapshot;
    },
    getSnapshot: () => snapshot,
  };
}
