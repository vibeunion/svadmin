/**
 * Statement-Level Multi-Turn OpenUI Incremental Merger, Client-Side `@Run` Executor,
 * and `]]>openui:` Message Envelope Protocol (`@svadmin/surface/openui`).
 *
 * Enables follow-up turns to emit only 2-3 changed or newly added `identifier = Widget(...)`
 * statements instead of regenerating the entire dashboard program, executes client-bound
 * `@Run(targetId, args?)` queries/mutations without an LLM round-trip, and dehydrates
 * persisted UI state markers before sending conversation history back to the model.
 */

import { isJsonValue } from './json.js';
import type { OpenUIActionInvocation } from './openui-compact.js';
import { OPENUI_CONTROL_MACROS } from './openui-controls.js';
import { parseTopLevelTernaryStatement } from './openui-lang-v1.js';
import { parseOpenUIStatement, splitBalancedOpenUIStatements } from './openui-streaming.js';
import type { SurfaceParamValues } from './reactive-params.js';
import type { JsonObject, JsonPrimitive, JsonValue } from './types.js';
import { SurfaceOpenUIError } from './workflows/openui-guard.js';

export interface MergeOpenUIStatementsOptions {
  /** Automatically append newly declared `Source(...)` and widget statements into `root = Surface(...)`. Defaults to `true`. */
  readonly autoAttachToRoot?: boolean;
}

export interface MergedOpenUIProgramResult {
  readonly mergedProgram: string;
  readonly updatedIdentifiers: readonly string[];
  readonly addedIdentifiers: readonly string[];
  readonly deletedIdentifiers: readonly string[];
}

const DELETE_COMMENT_RE = /^(?:\/\/|#)\s*delete\s+(\$?[A-Za-z_][A-Za-z0-9_]{0,63})\s*$/iu;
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
]);

function extractStatementLhs(stmtText: string): { lhs: string; callee: string } | null {
  const maybeTernary = parseTopLevelTernaryStatement(stmtText);
  if (maybeTernary) {
    return { lhs: maybeTernary.lhs, callee: 'Ternary' };
  }
  try {
    const parsed = parseOpenUIStatement(stmtText);
    return { lhs: parsed.lhs, callee: parsed.callee };
  } catch {
    return null;
  }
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
 * Merges a concise multi-turn delta program (only changed/added/deleted OpenUI statements)
 * into an existing OpenUI program while preserving statement order, `$param` declarations,
 * and automatically attaching newly declared sources/widgets to `root = Surface(...)`.
 */
export function mergeOpenUIStatements(
  baseProgram: string,
  deltaProgram: string,
  options: MergeOpenUIStatementsOptions = {},
): MergedOpenUIProgramResult {
  const autoAttach = options.autoAttachToRoot ?? true;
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
    const m = DELETE_COMMENT_RE.exec(rawLine.trim());
    if (m?.[1]) {
      deletedSet.add(m[1]);
    }
  }

  const updatedIdentifiers: string[] = [];
  const addedIdentifiers: string[] = [];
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
      } else if (!info.lhs.startsWith('$') && (!NON_WIDGET_CALLEES.has(info.callee) || OPENUI_CONTROL_MACROS.has(info.callee))) {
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
  };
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

export type OpenUIToolProvider = Readonly<Record<string, OpenUIToolHandler>>;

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

/**
 * Executes a validated client-side `@Run(targetId, optionalArgsObj?)` action against a
 * host-registered `OpenUIToolProvider` without requiring an LLM round-trip.
 */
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
      errorMessage: err instanceof Error ? err.message : 'Client @Run execution failed',
    };
  }
}

export interface OpenUIMessageStateEnvelope {
  readonly surfaceId?: string;
  readonly paramValues: Readonly<Record<string, JsonPrimitive>>;
  readonly lastAction?: string;
}

export interface ParsedOpenUIMessageEnvelope {
  readonly content: string;
  readonly state: OpenUIMessageStateEnvelope | null;
}

const ENVELOPE_START = ']]>openui:state';
const ENVELOPE_END = ']]>openui:end';

/**
 * Wraps an assistant message containing an OpenUI surface with a trailing `]]>openui:state`
 * block so persisted transcripts can restore live `$param` state on page reload.
 */
export function buildOpenUIMessageEnvelope(
  content: string,
  state: OpenUIMessageStateEnvelope,
): string {
  const cleanContent = parseOpenUIMessageEnvelope(content).content;
  const serialized = JSON.stringify({
    ...(state.surfaceId ? { surfaceId: state.surfaceId } : {}),
    paramValues: state.paramValues,
    ...(state.lastAction ? { lastAction: state.lastAction } : {}),
  });
  return `${cleanContent}\n${ENVELOPE_START}\n${serialized}\n${ENVELOPE_END}`;
}

/**
 * Strips any `]]>openui:state ... ]]>openui:end` envelope from stored message text and
 * returns both the clean display/model content and the parsed UI state snapshot.
 */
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
    const paramValues: Record<string, JsonPrimitive> = {};
    if (rawParams && typeof rawParams === 'object' && !Array.isArray(rawParams)) {
      for (const [k, v] of Object.entries(rawParams as Record<string, unknown>)) {
        if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          paramValues[k] = v;
        }
      }
    }
    return {
      content: cleanContent,
      state: {
        ...(typeof rec['surfaceId'] === 'string' ? { surfaceId: rec['surfaceId'] } : {}),
        paramValues,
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

/**
 * Prepares persisted conversation turns for the next LLM call: strips `]]>openui:`
 * markers from assistant messages and attaches any mutated `$param` state snapshot
 * as concise plain-text context onto the following user turn.
 */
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
          .map(([k, v]) => `$${k}=${JSON.stringify(v)}`)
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
