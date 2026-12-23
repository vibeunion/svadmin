/**
 * Statement-Level Multi-Turn OpenUI Incremental Merger, Client-Side `@Run` Executor,
 * Human Dirty-Binding Preservation, Post-Stream BFS Orphan GC & Date-Safe Envelope Protocol
 * (`@svadmin/surface/openui` — Horizon-8 `h8-3`).
 */

import { isJsonValue } from './json.js';
import type { OpenUIActionInvocation } from './openui-compact.js';
import { extractOpenUIToolResult, isOpenUIMcpClient, type OpenUIMcpClientLike } from './openui-mcp-tools.js';
import { OPENUI_CONTROL_MACROS } from './openui-controls.js';
import { parseTopLevelTernaryStatement } from './openui-lang-v1.js';
import { parseOpenUIStatement, splitBalancedOpenUIStatements } from './openui-streaming.js';
import type { SurfaceParamValues } from './reactive-params.js';
import type { JsonObject, JsonPrimitive, JsonValue } from './types.js';
import { SurfaceOpenUIError } from './workflows/openui-guard.js';

export interface MergeOpenUIStatementsOptions {
  /** Automatically append newly declared `Source(...)` and widget statements into `root = Surface(...)`. Defaults to `true`. */
  readonly autoAttachToRoot?: boolean;
  /**
   * Identifiers (with or without leading `$`, e.g. `"$region"` or `"region"`) modified by human
   * interaction since the last turn. LLM delta re-declarations of these bindings are skipped
   * unless listed in `forceOverwriteBindings`.
   */
  readonly dirtyBindings?: ReadonlySet<string> | readonly string[];
  /** Explicit allowlist of dirty binding identifiers that an LLM delta is permitted to overwrite. */
  readonly forceOverwriteBindings?: ReadonlySet<string> | readonly string[];
  /**
   * Run BFS reachability garbage collection from `root` + active `$` state/control statements
   * to prune orphaned widgets/computed nodes left unreachable after edits/deletions.
   * Automatically suppressed when `isStreaming === true` so forward references are never dropped mid-stream.
   */
  readonly gcOrphans?: boolean;
  /** True while tokens are actively streaming; suppresses premature BFS orphan GC. */
  readonly isStreaming?: boolean;
}

export interface MergedOpenUIProgramResult {
  readonly mergedProgram: string;
  readonly updatedIdentifiers: readonly string[];
  readonly addedIdentifiers: readonly string[];
  readonly deletedIdentifiers: readonly string[];
  readonly preservedDirtyIdentifiers: readonly string[];
  readonly garbageCollectedIdentifiers: readonly string[];
}

const DELETE_COMMENT_RE = /^(?:\/\/|#)\s*delete\s+(\$?[A-Za-z_][A-Za-z0-9_]{0,63})\s*$/iu;
const NULL_DELETE_ASSIGN_RE = /^(\$?[A-Za-z_][A-Za-z0-9_]{0,63})\s*=\s*null\s*;?\s*(?:\/\/.*)?$/u;

const NON_WIDGET_CALLEES = new Set([
  'Surface',
  'Source',
  'Query',
  'Mutation',
  'Computed',
  'Param',
  'BindFilter',
  'VisibleWhen',
  'OnSelect',
  'BindAction',
  'TriggerSlot',
  'Delete',
  'Literal',
]);

const SIDE_EFFECT_ROOT_CALLEES = new Set([
  'Param',
  'Literal',
  'BindFilter',
  'VisibleWhen',
  'OnSelect',
  'BindAction',
  'TriggerSlot',
  'Mutation',
]);

const LITERAL_BINDING_ASSIGN_RE = /^(\$[A-Za-z_][A-Za-z0-9_]{0,63})\s*=\s*(.+)$/su;

function normalizeBindingId(id: string): string {
  return id.startsWith('$') ? id : `$${id}`;
}

function extractStatementLhs(stmtText: string): { lhs: string; callee: string } | null {
  const nullDel = NULL_DELETE_ASSIGN_RE.exec(stmtText.trim());
  if (nullDel?.[1]) {
    return { lhs: nullDel[1], callee: 'Delete' };
  }
  const maybeTernary = parseTopLevelTernaryStatement(stmtText);
  if (maybeTernary) {
    return { lhs: maybeTernary.lhs, callee: 'Ternary' };
  }
  try {
    const parsed = parseOpenUIStatement(stmtText);
    return { lhs: parsed.lhs, callee: parsed.callee };
  } catch {
    const litMatch = LITERAL_BINDING_ASSIGN_RE.exec(stmtText.trim());
    if (litMatch?.[1]) {
      return { lhs: litMatch[1], callee: 'Literal' };
    }
    return null;
  }
}

function extractReferencedIdentifiers(stmtText: string, selfLhs: string): readonly string[] {
  const eqIdx = stmtText.indexOf('=');
  const rawRhs = eqIdx >= 0 ? stmtText.slice(eqIdx + 1) : stmtText;
  const refs = new Set<string>();
  // Capture single-identifier quoted tokens (e.g. $tab = "w_detail", BindFilter("s1", ...), Param("string", "s_default"))
  // so statements referenced by $state defaults or binding targets are NEVER garbage-collected.
  for (const qm of rawRhs.matchAll(/"(\$?[A-Za-z_][A-Za-z0-9_]{0,63})"/gu)) {
    const qTok = qm[1];
    if (qTok && qTok !== selfLhs && qTok !== 'true' && qTok !== 'false' && qTok !== 'null') {
      refs.add(qTok);
      if (!qTok.startsWith('$')) refs.add(`$${qTok}`);
    }
  }
  const stripped = rawRhs.replace(/"(?:\\.|[^"\\])*"/gu, '""');
  for (const m of stripped.matchAll(/\$?[A-Za-z_][A-Za-z0-9_]{0,63}/gu)) {
    const token = m[0];
    if (token && token !== selfLhs && token !== 'true' && token !== 'false' && token !== 'null') {
      refs.add(token);
      if (!token.startsWith('$')) {
        refs.add(`$${token}`);
      }
    }
  }
  return [...refs];
}

function serializeRefList(refs: readonly string[]): string {
  return `[${refs.join(', ')}]`;
}

function rebuildRootStatementWithRefs(
  rootStmtText: string,
  addedSources: readonly string[],
  addedWidgets: readonly string[],
  deletedSet: ReadonlySet<string>,
): string {
  const parsed = parseOpenUIStatement(rootStmtText);
  if (parsed.lhs !== 'root' || parsed.callee !== 'Surface') return rootStmtText;
  const [surfaceId, title, rawSources, rawWidgets, gap] = parsed.args;
  if (typeof surfaceId !== 'string' || typeof title !== 'string') return rootStmtText;

  const extractRefs = (val: unknown): string[] => {
    if (!Array.isArray(val)) return [];
    const out: string[] = [];
    for (const item of val) {
      if (item && typeof item === 'object' && '__ref' in (item as Record<string, unknown>)) {
        const refName = String((item as { __ref: unknown }).__ref);
        if (!deletedSet.has(refName) && !out.includes(refName)) out.push(refName);
      }
    }
    return out;
  };

  const nextSources = extractRefs(rawSources);
  for (const s of addedSources) {
    if (!deletedSet.has(s) && !nextSources.includes(s)) nextSources.push(s);
  }

  const nextWidgets = extractRefs(rawWidgets);
  for (const w of addedWidgets) {
    if (!deletedSet.has(w) && !nextWidgets.includes(w)) nextWidgets.push(w);
  }

  const tailGap = typeof gap === 'string' ? `, ${JSON.stringify(gap)}` : '';
  return `root = Surface(${JSON.stringify(surfaceId)}, ${JSON.stringify(title)}, ${serializeRefList(nextSources)}, ${serializeRefList(nextWidgets)}${tailGap})`;
}

/**
 * Merges a concise multi-turn delta program into an existing OpenUI program while
 * preserving statement order, protecting human-edited `$dirtyBindings`, supporting
 * `name = null` / `Delete` / `# delete` removal, and optionally running post-stream BFS orphan GC.
 */
export function mergeOpenUIStatements(
  baseProgram: string,
  deltaProgram: string,
  options: MergeOpenUIStatementsOptions = {},
): MergedOpenUIProgramResult {
  const autoAttach = options.autoAttachToRoot ?? true;
  const dirtyNormalized = new Set<string>(
    options.dirtyBindings ? [...options.dirtyBindings].map(normalizeBindingId) : [],
  );
  const forceNormalized = new Set<string>(
    options.forceOverwriteBindings ? [...options.forceOverwriteBindings].map(normalizeBindingId) : [],
  );

  const baseSplit = splitBalancedOpenUIStatements(baseProgram);
  const orderedLhs: string[] = [];
  const stmtByLhs = new Map<string, { text: string; callee: string }>();

  for (const stmtText of baseSplit.completed) {
    const info = extractStatementLhs(stmtText);
    if (!info) continue;
    if (!stmtByLhs.has(info.lhs)) orderedLhs.push(info.lhs);
    stmtByLhs.set(info.lhs, { text: stmtText, callee: info.callee });
  }

  const deletedSet = new Set<string>();
  for (const rawLine of deltaProgram.split(/\r?\n/u)) {
    const trimmedLine = rawLine.trim();
    const m = DELETE_COMMENT_RE.exec(trimmedLine);
    if (m?.[1]) {
      deletedSet.add(m[1]);
      continue;
    }
    if (!options.isStreaming) {
      const nullDel = NULL_DELETE_ASSIGN_RE.exec(trimmedLine);
      if (nullDel?.[1]) {
        deletedSet.add(nullDel[1]);
      }
    }
  }

  const updatedIdentifiers: string[] = [];
  const addedIdentifiers: string[] = [];
  const preservedDirtyIdentifiers: string[] = [];
  const newlyAddedSources: string[] = [];
  const newlyAddedWidgets: string[] = [];
  let deltaProvidedExplicitRoot = false;

  const deltaSplit = splitBalancedOpenUIStatements(deltaProgram);
  for (const stmtText of deltaSplit.completed) {
    const info = extractStatementLhs(stmtText);
    if (!info) continue;
    if (info.callee === 'Delete') {
      deletedSet.add(info.lhs);
      continue;
    }

    const normLhs = normalizeBindingId(info.lhs);
    const isProtectedDirtyBinding =
      (info.lhs.startsWith('$') || info.callee === 'Param') &&
      stmtByLhs.has(info.lhs) &&
      dirtyNormalized.has(normLhs) &&
      !forceNormalized.has(normLhs);

    if (isProtectedDirtyBinding) {
      if (!preservedDirtyIdentifiers.includes(info.lhs)) {
        preservedDirtyIdentifiers.push(info.lhs);
      }
      continue;
    }

    deletedSet.delete(info.lhs);
    if (info.lhs === 'root') {
      deltaProvidedExplicitRoot = true;
    }
    if (stmtByLhs.has(info.lhs)) {
      stmtByLhs.set(info.lhs, { text: stmtText, callee: info.callee });
      if (!updatedIdentifiers.includes(info.lhs)) updatedIdentifiers.push(info.lhs);
    } else {
      orderedLhs.push(info.lhs);
      stmtByLhs.set(info.lhs, { text: stmtText, callee: info.callee });
      addedIdentifiers.push(info.lhs);
      if (info.callee === 'Source' || info.callee === 'Query') {
        newlyAddedSources.push(info.lhs);
      } else if (
        !info.lhs.startsWith('$') &&
        (!NON_WIDGET_CALLEES.has(info.callee) || OPENUI_CONTROL_MACROS.has(info.callee))
      ) {
        newlyAddedWidgets.push(info.lhs);
      }
    }
  }

  const deletedIdentifiers: string[] = [];
  for (const delId of deletedSet) {
    if (delId !== 'root' && stmtByLhs.has(delId)) {
      stmtByLhs.delete(delId);
      deletedIdentifiers.push(delId);
    }
  }

  if (deletedIdentifiers.length > 0) {
    for (const [lhs, entry] of stmtByLhs.entries()) {
      if (lhs === 'root') continue;
      const pruned = entry.text.replace(/\[([^\]]*)\]/gu, (_full, inner: string) => {
        const tokens = inner
          .split(',')
          .map((t) => t.trim())
          .filter((t) => t.length > 0 && !deletedSet.has(t));
        return `[${tokens.join(', ')}]`;
      });
      if (pruned !== entry.text) {
        stmtByLhs.set(lhs, { text: pruned, callee: entry.callee });
      }
    }
  }

  if (
    autoAttach &&
    !deltaProvidedExplicitRoot &&
    stmtByLhs.has('root') &&
    (newlyAddedSources.length > 0 || newlyAddedWidgets.length > 0 || deletedIdentifiers.length > 0)
  ) {
    const curRoot = stmtByLhs.get('root');
    if (curRoot) {
      stmtByLhs.set('root', {
        text: rebuildRootStatementWithRefs(curRoot.text, newlyAddedSources, newlyAddedWidgets, deletedSet),
        callee: 'Surface',
      });
    }
  }

  const garbageCollectedIdentifiers: string[] = [];
  if ((options.gcOrphans ?? false) && !options.isStreaming && stmtByLhs.has('root')) {
    const reachable = new Set<string>(['root']);
    for (const [lhs, entry] of stmtByLhs.entries()) {
      if (lhs.startsWith('$') || SIDE_EFFECT_ROOT_CALLEES.has(entry.callee)) {
        reachable.add(lhs);
      }
    }
    const queue = [...reachable];
    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) continue;
      const entry = stmtByLhs.get(current);
      if (!entry) continue;
      for (const ref of extractReferencedIdentifiers(entry.text, current)) {
        if (stmtByLhs.has(ref) && !reachable.has(ref)) {
          reachable.add(ref);
          queue.push(ref);
        }
      }
    }
    for (const lhs of orderedLhs) {
      if (stmtByLhs.has(lhs) && !reachable.has(lhs)) {
        stmtByLhs.delete(lhs);
        garbageCollectedIdentifiers.push(lhs);
      }
    }
  }

  const finalLines: string[] = [];
  for (const lhs of orderedLhs) {
    const entry = stmtByLhs.get(lhs);
    if (entry) finalLines.push(entry.text);
  }

  return {
    mergedProgram: finalLines.join('\n'),
    updatedIdentifiers,
    addedIdentifiers,
    deletedIdentifiers,
    preservedDirtyIdentifiers,
    garbageCollectedIdentifiers,
  };
}

/**
 * Date-safe emptiness check avoiding `Object.keys(new Date()).length === 0` false-empty bugs.
 */
export function isSurfaceFieldValueEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (value instanceof Date) return Number.isNaN(value.getTime());
  if (typeof value === 'string') return value.trim().length === 0;
  if (typeof value === 'number') return Number.isNaN(value);
  if (typeof value === 'boolean') return false;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value as Record<string, unknown>).length === 0;
  return false;
}

/**
 * Normalizes UI `$param` and form state snapshots into JSON-safe primitives (`Date -> ISO-8601` string,
 * skipping invalid `Date(NaN)` / `NaN` values) before writing `]]>openui:state` envelopes.
 */
export function normalizeSurfaceStateForSerialization(
  rawValues: Readonly<Record<string, unknown>>,
): Record<string, JsonPrimitive> {
  const out: Record<string, JsonPrimitive> = {};
  for (const [key, val] of Object.entries(rawValues)) {
    if (val === undefined) continue;
    if (val instanceof Date) {
      out[key] = Number.isNaN(val.getTime()) ? null : val.toISOString();
      continue;
    }
    if (val === null || typeof val === 'string' || typeof val === 'boolean') {
      out[key] = val;
      continue;
    }
    if (typeof val === 'number') {
      out[key] = Number.isFinite(val) ? val : null;
    }
  }
  return out;
}

export interface OpenUIToolExecutionContext {
  readonly targetId: string;
  readonly args: Readonly<Record<string, JsonValue>>;
  readonly currentParams: SurfaceParamValues;
}

export interface OpenUIToolExecutionResult {
  readonly data?: JsonValue;
  readonly paramPatch?: Readonly<Record<string, JsonPrimitive>>;
  readonly invalidateSourceIds?: readonly string[];
}

export type OpenUIToolHandler = (
  ctx: OpenUIToolExecutionContext,
) => Promise<OpenUIToolExecutionResult | JsonValue> | OpenUIToolExecutionResult | JsonValue;

export type OpenUIToolProvider = Readonly<Record<string, OpenUIToolHandler>> | OpenUIMcpClientLike;

export interface ExecutedClientRunAction {
  readonly ok: boolean;
  readonly targetId: string;
  readonly data: JsonValue | null;
  readonly paramPatch: Readonly<Record<string, JsonPrimitive>>;
  readonly invalidateSourceIds: readonly string[];
  readonly errorMessage?: string;
}

function isStructuredToolResult(val: unknown): val is OpenUIToolExecutionResult {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  const rec = val as Record<string, unknown>;
  return 'paramPatch' in rec || 'invalidateSourceIds' in rec || 'data' in rec;
}

export async function executeOpenUIClientRunAction(
  invocation: OpenUIActionInvocation,
  toolProvider: OpenUIToolProvider,
  currentParams: SurfaceParamValues = {},
): Promise<ExecutedClientRunAction> {
  if (invocation.action !== '@Run' || typeof invocation.args[0] !== 'string' || !invocation.args[0].trim()) {
    throw new SurfaceOpenUIError('syntax', 'executeOpenUIClientRunAction requires a @Run(targetId, args?) invocation');
  }
  const targetId = invocation.args[0].trim();
  const rawArgs = invocation.args[1];
  const args: JsonObject =
    rawArgs && typeof rawArgs === 'object' && !Array.isArray(rawArgs) ? (rawArgs as JsonObject) : {};

  if (isOpenUIMcpClient(toolProvider)) {
    try {
      const mcpRaw = await toolProvider.callTool({ name: targetId, arguments: args });
      return {
        ok: true,
        targetId,
        data: extractOpenUIToolResult(mcpRaw),
        paramPatch: {},
        invalidateSourceIds: [],
      };
    } catch (err) {
      return {
        ok: false,
        targetId,
        data: null,
        paramPatch: {},
        invalidateSourceIds: [],
        errorMessage: err instanceof Error ? err.message : 'MCP @Run tool failed',
      };
    }
  }

  const handler = Object.hasOwn(toolProvider, targetId) ? toolProvider[targetId] : undefined;
  if (!handler) {
    return {
      ok: false,
      targetId,
      data: null,
      paramPatch: {},
      invalidateSourceIds: [],
      errorMessage: `Unregistered @Run target "${targetId}"`,
    };
  }

  try {
    const rawOut = await handler({ targetId, args, currentParams });
    if (isStructuredToolResult(rawOut)) {
      const dataVal = rawOut.data !== undefined && isJsonValue(rawOut.data) ? rawOut.data : null;
      return {
        ok: true,
        targetId,
        data: dataVal,
        paramPatch: rawOut.paramPatch ?? {},
        invalidateSourceIds: rawOut.invalidateSourceIds ?? [],
      };
    }
    return {
      ok: true,
      targetId,
      data: isJsonValue(rawOut) ? rawOut : null,
      paramPatch: {},
      invalidateSourceIds: [],
    };
  } catch (err) {
    return {
      ok: false,
      targetId,
      data: null,
      paramPatch: {},
      invalidateSourceIds: [],
      errorMessage: err instanceof Error ? err.message : 'Client @Run tool failed',
    };
  }
}

const ENVELOPE_START = ']]>openui:state';
const ENVELOPE_END = ']]>openui:end';

export interface OpenUIMessageStateEnvelope {
  readonly surfaceId?: string;
  readonly paramValues: Readonly<Record<string, JsonPrimitive | Date>>;
  readonly dirtyBindings?: readonly string[];
  readonly lastAction?: string;
}

export interface ParsedOpenUIMessageEnvelope {
  readonly content: string;
  readonly state: {
    readonly surfaceId?: string;
    readonly paramValues: Readonly<Record<string, JsonPrimitive>>;
    readonly dirtyBindings?: readonly string[];
    readonly lastAction?: string;
  } | null;
}

export function buildOpenUIMessageEnvelope(
  content: string,
  state: OpenUIMessageStateEnvelope,
): string {
  const cleanContent = parseOpenUIMessageEnvelope(content).content;
  const normalizedParams = normalizeSurfaceStateForSerialization(
    state.paramValues as Readonly<Record<string, unknown>>,
  );
  const serialized = JSON.stringify({
    ...(state.surfaceId ? { surfaceId: state.surfaceId } : {}),
    paramValues: normalizedParams,
    ...(state.dirtyBindings && state.dirtyBindings.length > 0
      ? { dirtyBindings: [...state.dirtyBindings] }
      : {}),
    ...(state.lastAction ? { lastAction: state.lastAction } : {}),
  });
  return `${cleanContent}\n${ENVELOPE_START}\n${serialized}\n${ENVELOPE_END}`;
}

export function parseOpenUIMessageEnvelope(storedText: string): ParsedOpenUIMessageEnvelope {
  const startIdx = storedText.indexOf(ENVELOPE_START);
  if (startIdx < 0) {
    return { content: storedText, state: null };
  }
  const endIdx = storedText.indexOf(ENVELOPE_END, startIdx + ENVELOPE_START.length);
  const prefix = storedText.slice(0, startIdx).replace(/\r?\n$/u, '');
  if (endIdx < 0) {
    return { content: prefix, state: null };
  }
  const jsonSlice = storedText.slice(startIdx + ENVELOPE_START.length, endIdx).trim();
  const suffix = storedText.slice(endIdx + ENVELOPE_END.length).replace(/^\r?\n/u, '');
  const cleanContent = suffix ? `${prefix}\n${suffix}` : prefix;

  try {
    const parsed: unknown = JSON.parse(jsonSlice);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { content: cleanContent, state: null };
    }
    const rec = parsed as Record<string, unknown>;
    const rawParams = rec['paramValues'];
    const paramValues =
      rawParams && typeof rawParams === 'object' && !Array.isArray(rawParams)
        ? normalizeSurfaceStateForSerialization(rawParams as Record<string, unknown>)
        : {};
    const rawDirty = Array.isArray(rec['dirtyBindings'])
      ? (rec['dirtyBindings'] as unknown[]).filter((x): x is string => typeof x === 'string')
      : undefined;
    return {
      content: cleanContent,
      state: {
        ...(typeof rec['surfaceId'] === 'string' ? { surfaceId: rec['surfaceId'] } : {}),
        paramValues,
        ...(rawDirty && rawDirty.length > 0 ? { dirtyBindings: rawDirty } : {}),
        ...(typeof rec['lastAction'] === 'string' ? { lastAction: rec['lastAction'] } : {}),
      },
    };
  } catch {
    return { content: cleanContent, state: null };
  }
}

export interface ModelHistoryTurn {
  readonly role: 'system' | 'user' | 'assistant';
  readonly content: string;
}

export function stripOpenUIHistoryForModel(
  turns: readonly ModelHistoryTurn[],
): readonly ModelHistoryTurn[] {
  const out: ModelHistoryTurn[] = [];
  let pendingStateNote: string | null = null;

  for (const turn of turns) {
    if (turn.role === 'assistant') {
      const parsed = parseOpenUIMessageEnvelope(turn.content);
      out.push({ role: 'assistant', content: parsed.content });
      if (parsed.state && Object.keys(parsed.state.paramValues).length > 0) {
        const pairs = Object.entries(parsed.state.paramValues)
          .map(([k, v]) => `$${k.replace(/^\$/u, '')}=${JSON.stringify(v)}`)
          .join(', ');
        pendingStateNote = `[Active UI State${parsed.state.surfaceId ? ` (${parsed.state.surfaceId})` : ''}: ${pairs}]`;
      }
      continue;
    }

    if (turn.role === 'user' && pendingStateNote) {
      out.push({ role: 'user', content: `${pendingStateNote}\n${turn.content}` });
      pendingStateNote = null;
      continue;
    }

    out.push(turn);
  }

  return out;
}
