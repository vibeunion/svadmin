/**
 * OpenUI Production Stream Hardening (`@svadmin/surface/openui` — Horizon-7 `h7-3`):
 * 1. `auditOpenUIAstSafety`: O(N) nesting-depth cap (`MAX_OPENUI_AST_DEPTH = 32`) + O(V+E) 3-color DFS
 *    cyclic reference detector (preventing stack-overflow #2024 & exponential OOM #1980).
 * 2. `checkOpenUIActionCommitSafety`: `partial === false` commit lock preventing premature confirm/mutation
 *    while positional numeric/enum arguments are still streaming (`1 -> 12 -> 125 -> 1250.5`).
 * 3. `extractQuoteAwareOpenUIFences`: Quote-aware triple-backtick scanner so ` ``` ` inside string literals
 *    never prematurely terminates an `openui` stream block (#1925).
 * 4. `evaluateKeyedOpenUIEach` & `createOptimisticMutationEnvelope`: Stable `keyField` projection (#1989)
 *    and `expectedVersion` + `operationId` optimistic concurrency idempotency.
 */

import type { JsonObject, JsonValue } from './types.js';

export const MAX_OPENUI_AST_DEPTH = 32;
export const MAX_OPENUI_UNARY_RUN = 16;

export interface OpenUIAstSafetyReport {
  readonly ok: boolean;
  readonly maxObservedDepth: number;
  readonly maxUnaryRun: number;
  readonly cyclicIdentifiers: readonly string[];
  readonly violationCode?: 'max_depth_exceeded' | 'excessive_unary_chain' | 'cyclic_reference';
  readonly message?: string;
}

const LHS_ASSIGN_RE = /^\s*(\$?[A-Za-z_][A-Za-z0-9_]{0,63})\s*=\s*([\s\S]+)$/u;
const IDENT_SCAN_RE = /\$?[A-Za-z_][A-Za-z0-9_]{0,63}/gu;

function stripQuotedStringsAndComments(source: string): string {
  let out = '';
  let inStr = false;
  let esc = false;
  let inComment = false;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source.charAt(i);
    const next = i + 1 < source.length ? source.charAt(i + 1) : '';
    if (inComment) {
      if (ch === '\n') {
        inComment = false;
        out += '\n';
      }
      continue;
    }
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      out += ' ';
      continue;
    }
    if (ch === '/' && next === '/') {
      inComment = true;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      out += ' ';
      continue;
    }
    out += ch;
  }
  return out;
}

/**
 * Linear O(V + E) 3-color DFS reference cycle detector across OpenUI statements.
 */
export function detectOpenUIReferenceCycles(rawProgram: string): readonly string[] {
  const scrubbed = stripQuotedStringsAndComments(rawProgram);
  const adj = new Map<string, Set<string>>();

  for (const rawLine of scrubbed.split(/\r?\n/u)) {
    const m = LHS_ASSIGN_RE.exec(rawLine);
    if (!m?.[1] || !m[2]) continue;
    const lhs = m[1];
    const rhs = m[2];
    const refs = adj.get(lhs) ?? new Set<string>();
    for (const tokMatch of rhs.matchAll(IDENT_SCAN_RE)) {
      const tok = tokMatch[0];
      if (!tok || tok === 'true' || tok === 'false' || tok === 'null') continue;
      // Ignore PascalCase component constructors (`Metric(...)`, `Surface(...)`)
      if (/^[A-Z]/u.test(tok)) continue;
      refs.add(tok);
    }
    adj.set(lhs, refs);
  }

  // 0 = unvisited, 1 = visiting (on active stack), 2 = visited
  const state = new Map<string, 0 | 1 | 2>();
  const cyclic = new Set<string>();

  const dfs = (node: string, stack: string[]): void => {
    state.set(node, 1);
    stack.push(node);
    for (const dep of adj.get(node) ?? []) {
      if (!adj.has(dep)) continue;
      const depState = state.get(dep) ?? 0;
      if (depState === 1) {
        const idx = stack.indexOf(dep);
        for (let i = Math.max(0, idx); i < stack.length; i += 1) {
          const item = stack[i];
          if (item) cyclic.add(item);
        }
      } else if (depState === 0) {
        dfs(dep, stack);
      }
    }
    stack.pop();
    state.set(node, 2);
  };

  for (const node of adj.keys()) {
    if ((state.get(node) ?? 0) === 0) {
      dfs(node, []);
    }
  }

  return [...cyclic];
}

/**
 * Single-pass O(N) AST nesting depth, unary-operator flood, and O(V+E) cycle safety auditor.
 * Call before parsing untrusted model output to guarantee zero stack overflow or OOM.
 */
export function auditOpenUIAstSafety(
  rawInput: string,
  options: { readonly maxDepth?: number; readonly maxUnaryRun?: number } = {},
): OpenUIAstSafetyReport {
  const depthLimit = options.maxDepth ?? MAX_OPENUI_AST_DEPTH;
  const unaryLimit = options.maxUnaryRun ?? MAX_OPENUI_UNARY_RUN;

  let inStr = false;
  let esc = false;
  let inComment = false;
  let depth = 0;
  let maxObservedDepth = 0;
  let unaryRun = 0;
  let maxUnaryRun = 0;

  for (let i = 0; i < rawInput.length; i += 1) {
    const ch = rawInput.charAt(i);
    const next = i + 1 < rawInput.length ? rawInput.charAt(i + 1) : '';

    if (inComment) {
      if (ch === '\n') inComment = false;
      continue;
    }
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '/' && next === '/') {
      inComment = true;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      unaryRun = 0;
      continue;
    }

    if (ch === '(' || ch === '[' || ch === '{') {
      depth += 1;
      if (depth > maxObservedDepth) maxObservedDepth = depth;
      if (depth > depthLimit) {
        return {
          ok: false,
          maxObservedDepth,
          maxUnaryRun,
          cyclicIdentifiers: [],
          violationCode: 'max_depth_exceeded',
          message: `OpenUI AST nesting depth (${depth}) exceeded limit (${depthLimit})`,
        };
      }
      unaryRun = 0;
    } else if (ch === ')' || ch === ']' || ch === '}') {
      depth = Math.max(0, depth - 1);
      unaryRun = 0;
    } else if (ch === '-' || ch === '!' || ch === '+') {
      unaryRun += 1;
      if (unaryRun > maxUnaryRun) maxUnaryRun = unaryRun;
      if (unaryRun > unaryLimit) {
        return {
          ok: false,
          maxObservedDepth,
          maxUnaryRun,
          cyclicIdentifiers: [],
          violationCode: 'excessive_unary_chain',
          message: `OpenUI unary operator run (${unaryRun}) exceeded limit (${unaryLimit})`,
        };
      }
    } else if (ch !== ' ' && ch !== '\t') {
      unaryRun = 0;
    }
  }

  const cyclicIdentifiers = detectOpenUIReferenceCycles(rawInput);
  if (cyclicIdentifiers.length > 0) {
    return {
      ok: false,
      maxObservedDepth,
      maxUnaryRun,
      cyclicIdentifiers,
      violationCode: 'cyclic_reference',
      message: `Cyclic OpenUI reference detected across: ${cyclicIdentifiers.join(' -> ')}`,
    };
  }

  return {
    ok: true,
    maxObservedDepth,
    maxUnaryRun,
    cyclicIdentifiers: [],
  };
}

export interface ActionCommitSafetyInput {
  readonly streaming: boolean;
  readonly pendingBuffer?: string;
  readonly partialWidgetActive?: boolean;
  readonly unresolvedRefs?: readonly string[];
  readonly targetWidgetId?: string;
}

export interface ActionCommitSafetyVerdict {
  readonly canCommit: boolean;
  readonly blockedReason?: 'stream_in_flight' | 'partial_statement_in_flight' | 'unresolved_reference';
}

/**
 * Prevents premature confirm/mutation submission while positional numeric/currency/version arguments
 * are still streaming (`partial !== false`).
 */
export function checkOpenUIActionCommitSafety(
  input: ActionCommitSafetyInput,
): ActionCommitSafetyVerdict {
  if ((input.pendingBuffer && input.pendingBuffer.trim().length > 0) || input.partialWidgetActive) {
    return { canCommit: false, blockedReason: 'partial_statement_in_flight' };
  }
  if (input.unresolvedRefs && input.unresolvedRefs.length > 0) {
    if (!input.targetWidgetId || input.unresolvedRefs.includes(input.targetWidgetId)) {
      return { canCommit: false, blockedReason: 'unresolved_reference' };
    }
  }
  if (input.streaming) {
    return { canCommit: false, blockedReason: 'stream_in_flight' };
  }
  return { canCommit: true };
}

export interface ExtractedOpenUIFenceBlock {
  readonly language: string;
  readonly code: string;
  readonly complete: boolean;
}

/**
 * Quote-aware Markdown `openui` fence extractor: ignores ` ``` ` appearing inside double-quoted
 * string literals so code/markdown snippets inside OpenUI props never prematurely close the block (#1925).
 */
export function extractQuoteAwareOpenUIFences(
  markdown: string,
): readonly ExtractedOpenUIFenceBlock[] {
  const blocks: ExtractedOpenUIFenceBlock[] = [];
  const lines = markdown.split(/\r?\n/u);
  let activeLang: string | null = null;
  let bodyLines: string[] = [];
  let inQuotedString = false;
  let escaped = false;

  const advanceStringState = (line: string): void => {
    for (let i = 0; i < line.length; i += 1) {
      const ch = line.charAt(i);
      if (inQuotedString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inQuotedString = false;
      } else if (ch === '/' && line.charAt(i + 1) === '/') {
        break;
      } else if (ch === '"') {
        inQuotedString = true;
      }
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (activeLang === null) {
      const openMatch = /^```(openui(?:-[a-z0-9]+)?)\s*$/iu.exec(trimmed);
      if (openMatch?.[1]) {
        activeLang = openMatch[1].toLowerCase();
        bodyLines = [];
        inQuotedString = false;
        escaped = false;
      }
      continue;
    }

    if (!inQuotedString && /^```\s*$/u.test(trimmed)) {
      blocks.push({
        language: activeLang,
        code: bodyLines.join('\n'),
        complete: true,
      });
      activeLang = null;
      bodyLines = [];
      continue;
    }

    // Even if ` ``` ` appears inside a double-quoted string on the same line (`c = Callout("a", "```js```")`),
    // `trimmed` is NOT standalone ` ``` `, AND multi-line strings with standalone ` ``` ` stay protected by `inQuotedString`!
    advanceStringState(line);
    bodyLines.push(line);
  }

  if (activeLang !== null) {
    blocks.push({
      language: activeLang,
      code: bodyLines.join('\n'),
      complete: false,
    });
  }

  return blocks;
}

export interface KeyedOpenUIEachItem<T extends JsonValue = JsonValue> {
  readonly key: string;
  readonly index: number;
  readonly value: T;
}

export interface KeyedOpenUIEachResult<T extends JsonValue = JsonValue> {
  readonly items: readonly KeyedOpenUIEachItem<T>[];
  readonly duplicateKeys: readonly string[];
}

/**
 * Evaluates `@Each` with explicit stable primary `keyField` extraction so client sorting/filtering
 * never corrupts row-level component state (#1989).
 */
export function evaluateKeyedOpenUIEach<T extends JsonValue = JsonValue>(
  rows: readonly JsonObject[],
  options: {
    readonly keyField: string;
    readonly mapRow: (row: JsonObject, index: number) => T;
  },
): KeyedOpenUIEachResult<T> {
  const seen = new Set<string>();
  const duplicateKeys: string[] = [];
  const items: KeyedOpenUIEachItem<T>[] = rows.map((row, index) => {
    const rawKey = row[options.keyField];
    const baseKey =
      rawKey !== undefined && rawKey !== null && String(rawKey).trim() !== ''
        ? String(rawKey)
        : `row-${index}`;
    let uniqueKey = baseKey;
    if (seen.has(baseKey)) {
      duplicateKeys.push(baseKey);
      uniqueKey = `${baseKey}#${index}`;
    }
    seen.add(baseKey);
    return {
      key: uniqueKey,
      index,
      value: options.mapRow(row, index),
    };
  });

  return { items, duplicateKeys };
}

export interface OptimisticMutationEnvelope {
  readonly operationId: string;
  readonly resource: string;
  readonly recordId: string | number;
  readonly expectedVersion: number | string;
  readonly payload: JsonObject;
  readonly createdAtMs: number;
}

export function createOptimisticMutationEnvelope(input: {
  readonly resource: string;
  readonly recordId: string | number;
  readonly expectedVersion: number | string;
  readonly payload: JsonObject;
  readonly operationId?: string;
}): OptimisticMutationEnvelope {
  const opId =
    input.operationId ??
    `op_${input.resource}_${String(input.recordId)}_v${String(input.expectedVersion)}_${Date.now().toString(36)}`;
  return {
    operationId: opId,
    resource: input.resource,
    recordId: input.recordId,
    expectedVersion: input.expectedVersion,
    payload: input.payload,
    createdAtMs: Date.now(),
  };
}

export function verifyOptimisticMutationVersion(
  envelope: OptimisticMutationEnvelope,
  currentServerVersion: number | string,
  executedOperationIds?: ReadonlySet<string>,
):
  | { readonly ok: true; readonly idempotentReplay: boolean }
  | { readonly ok: false; readonly code: 'VERSION_CONFLICT'; readonly expected: number | string; readonly actual: number | string } {
  if (executedOperationIds?.has(envelope.operationId)) {
    return { ok: true, idempotentReplay: true };
  }
  if (String(envelope.expectedVersion) !== String(currentServerVersion)) {
    return {
      ok: false,
      code: 'VERSION_CONFLICT',
      expected: envelope.expectedVersion,
      actual: currentServerVersion,
    };
  }
  return { ok: true, idempotentReplay: false };
}
