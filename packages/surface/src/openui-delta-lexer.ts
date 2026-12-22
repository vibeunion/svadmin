/**
 * O(delta) Incremental Cursor Lexer, Byte-Offset Statement Span Tracker,
 * Unclosed-Bracket Statement Self-Healing, `partialRef` Tail Pollution Guard &
 * `allowsNull` JSON Schema Inspector (`@svadmin/surface/openui` — Horizon-9 `h9-1`).
 */

import { isMultiLineStatementContinuation } from './openui-lang-v1.js';

export interface OpenUIStatementSpan {
  readonly index: number;
  readonly lhs: string | null;
  readonly startOffset: number;
  readonly endOffset: number;
  readonly rawText: string;
  readonly text: string;
  readonly recoveredClosingDelimiters: string;
}

export interface OpenUIDeltaLexerSnapshot {
  readonly completed: readonly string[];
  readonly spans: readonly OpenUIStatementSpan[];
  readonly pendingBuffer: string;
  readonly pendingStartOffset: number;
  readonly recoveredCount: number;
  readonly hasPartialTailParamRef: boolean;
}

export interface IncrementalOpenUIDeltaLexer {
  push(chunk: string): OpenUIDeltaLexerSnapshot;
  finish(): OpenUIDeltaLexerSnapshot;
  getSnapshot(): OpenUIDeltaLexerSnapshot;
  getBuffer(): string;
}

const TOP_LEVEL_ASSIGN_LINE_RE =
  /^\s*(\$?[A-Za-z_][A-Za-z0-9_]{0,63})\s*=\s*(?:[A-Z][A-Za-z0-9]*\s*\(|null\b|true\b|false\b|-?\d|")/u;
const EXTRACT_LHS_RE = /^\s*(\$?[A-Za-z_][A-Za-z0-9_]{0,63})\s*=/u;
const TRAILING_PARTIAL_PARAM_RE = /\$[A-Za-z_][A-Za-z0-9_]{0,63}$/u;
const FENCE_LINE_RE = /^\s*```(?:openui|surface-dsl|[A-Za-z0-9_-]*)?\s*$/u;

/**
 * Inspects a JSON Schema / TypeBox property descriptor to determine whether `null`
 * is explicitly accepted (for example `Type.Union([Type.Number(), Type.Null()])`,
 * `type: ["string", "null"]`, `type: "null"`, `const: null`, or `enum` containing `null`).
 */
export function schemaAllowsNull(propSchema: Readonly<Record<string, unknown>> | undefined): boolean {
  if (!propSchema || typeof propSchema !== 'object') return false;
  if (propSchema['type'] === 'null') return true;
  if (Array.isArray(propSchema['type']) && (propSchema['type'] as unknown[]).includes('null')) {
    return true;
  }
  if (propSchema['const'] === null) return true;
  if (Array.isArray(propSchema['enum']) && (propSchema['enum'] as unknown[]).includes(null)) {
    return true;
  }
  for (const unionKey of ['anyOf', 'oneOf'] as const) {
    const branches = propSchema[unionKey];
    if (Array.isArray(branches)) {
      for (const branch of branches) {
        if (branch && typeof branch === 'object' && !Array.isArray(branch)) {
          if (schemaAllowsNull(branch as Record<string, unknown>)) return true;
        }
      }
    }
  }
  return false;
}

/**
 * Detects whether an unclosed streaming tail ends mid-token on a `$param` reference
 * (e.g. `$d` while streaming `$dishes`), preventing premature auto-declaration or
 * false unresolved-parameter pollution before a delimiter arrives.
 */
export function hasIncompleteTrailingParamToken(pendingBuffer: string): boolean {
  if (!pendingBuffer) return false;
  return TRAILING_PARTIAL_PARAM_RE.test(pendingBuffer);
}

/**
 * Strips any trailing partial `$identifier` reference from an in-flight buffer
 * before intermediate `$param` inspection during non-final streaming ticks.
 */
export function maskIncompleteTrailingParamToken(pendingBuffer: string): string {
  if (!hasIncompleteTrailingParamToken(pendingBuffer)) return pendingBuffer;
  return pendingBuffer.replace(TRAILING_PARTIAL_PARAM_RE, 'null');
}

function buildMissingClosingDelimiters(openStack: readonly ('(' | '[' | '{')[]): string {
  let out = '';
  for (let i = openStack.length - 1; i >= 0; i -= 1) {
    const ch = openStack[i];
    if (ch === '(') out += ')';
    else if (ch === '[') out += ']';
    else if (ch === '{') out += '}';
  }
  return out;
}

function peekNextNonCommentLine(buffer: string, fromOffset: number): string | null {
  let pos = fromOffset;
  while (pos < buffer.length) {
    const nl = buffer.indexOf('\n', pos);
    const rawLine = nl >= 0 ? buffer.slice(pos, nl) : buffer.slice(pos);
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('//') || FENCE_LINE_RE.test(trimmed)) {
      if (nl < 0) return null;
      pos = nl + 1;
      continue;
    }
    return trimmed;
  }
  return null;
}

function cleanFenceLines(slice: string): string {
  if (!slice.includes('```')) return slice;
  return slice
    .split(/\r?\n/u)
    .filter((line) => !FENCE_LINE_RE.test(line))
    .join('\n');
}

/**
 * Creates a stateful O(delta) cursor lexer that scans only newly appended characters
 * across `push(chunk)` calls, tracks exact byte spans for each statement, and recovers
 * from unclosed brackets/parentheses when a clear top-level `lhs = Callee(...)` starts
 * on a subsequent line.
 */
export function createIncrementalOpenUIDeltaLexer(): IncrementalOpenUIDeltaLexer {
  let buffer = '';
  let cursor = 0;
  let stmtStart = 0;
  let inString = false;
  let escaped = false;
  let inLineComment = false;
  const openStack: Array<'(' | '[' | '{'> = [];
  const completed: string[] = [];
  const spans: OpenUIStatementSpan[] = [];
  let recoveredCount = 0;
  let finished = false;

  function recordCompleted(startOffset: number, endOffset: number, recoveredClosing = ''): void {
    const rawSlice = buffer.slice(startOffset, endOffset);
    const cleaned = cleanFenceLines(rawSlice).trim();
    if (!cleaned || cleaned.startsWith('//')) return;
    const repaired = recoveredClosing ? `${cleaned.replace(/,\s*$/u, '')}${recoveredClosing}` : cleaned;
    const lhsMatch = EXTRACT_LHS_RE.exec(repaired);
    if (recoveredClosing) {
      recoveredCount += 1;
    }
    spans.push({
      index: spans.length,
      lhs: lhsMatch?.[1] ?? null,
      startOffset,
      endOffset,
      rawText: rawSlice,
      text: repaired,
      recoveredClosingDelimiters: recoveredClosing,
    });
    completed.push(repaired);
  }

  function advance(isFinal: boolean): OpenUIDeltaLexerSnapshot {
    while (cursor < buffer.length) {
      const ch = buffer.charAt(cursor);
      const next = cursor + 1 < buffer.length ? buffer.charAt(cursor + 1) : '';

      if (inLineComment) {
        if (ch === '\n') {
          inLineComment = false;
          if (openStack.length === 0) {
            recordCompleted(stmtStart, cursor);
            stmtStart = cursor + 1;
          }
        }
        cursor += 1;
        continue;
      }

      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        cursor += 1;
        continue;
      }

      if (ch === '/' && next === '/') {
        inLineComment = true;
        cursor += 2;
        continue;
      }

      if (ch === '"') {
        inString = true;
        cursor += 1;
        continue;
      }

      if (ch === '(' || ch === '[' || ch === '{') {
        openStack.push(ch);
        cursor += 1;
        continue;
      }

      if (ch === ')' || ch === ']' || ch === '}') {
        const expectedOpen = ch === ')' ? '(' : ch === ']' ? '[' : '{';
        const lastIdx = openStack.lastIndexOf(expectedOpen);
        if (lastIdx >= 0) {
          openStack.splice(lastIdx, 1);
        } else if (openStack.length > 0) {
          openStack.pop();
        }
        cursor += 1;
        continue;
      }

      if (ch === '\n') {
        const afterNewline = buffer.slice(cursor + 1);
        if (openStack.length === 0) {
          const currentSlice = cleanFenceLines(buffer.slice(stmtStart, cursor));
          // Wait if we haven't seen enough lookahead after newline to rule out ternary continuation
          if (!isFinal && afterNewline.trim().length === 0) {
            break;
          }
          if (isMultiLineStatementContinuation(currentSlice, afterNewline)) {
            cursor += 1;
            continue;
          }
          recordCompleted(stmtStart, cursor);
          stmtStart = cursor + 1;
          cursor += 1;
          continue;
        }

        // Unclosed-bracket statement recovery: if openStack is non-empty at newline,
        // inspect the next complete line (or final tail) for a clear `lhs = Callee(...)` boundary.
        const hasNextFullLine = isFinal || afterNewline.includes('\n');
        if (!hasNextFullLine) {
          break;
        }
        const nextLine = peekNextNonCommentLine(buffer, cursor + 1);
        const currentRaw = cleanFenceLines(buffer.slice(stmtStart, cursor)).trim();
        if (nextLine && currentRaw.length > 0 && EXTRACT_LHS_RE.test(currentRaw) && TOP_LEVEL_ASSIGN_LINE_RE.test(nextLine)) {
          const missing = buildMissingClosingDelimiters(openStack);
          openStack.length = 0;
          recordCompleted(stmtStart, cursor, missing);
          stmtStart = cursor + 1;
        }
        cursor += 1;
        continue;
      }

      cursor += 1;
    }

    let pendingBuffer = cleanFenceLines(buffer.slice(stmtStart)).trim();
    if (pendingBuffer.startsWith('//')) {
      pendingBuffer = '';
    }

    if (pendingBuffer.length > 0) {
      const isBalancedCompleteTail =
        !inString &&
        !inLineComment &&
        openStack.length === 0 &&
        !isMultiLineStatementContinuation(pendingBuffer, '') &&
        (isFinal ||
          (!hasIncompleteTrailingParamToken(pendingBuffer) &&
            (pendingBuffer.endsWith(')') ||
              /^\$[A-Za-z_][A-Za-z0-9_]{0,63}\s*=\s*(?:null|true|false|"(?:[^"\\]|\\.)*")$/u.test(pendingBuffer) ||
              /:\s*null$/u.test(pendingBuffer))));

      if (isBalancedCompleteTail) {
        recordCompleted(stmtStart, buffer.length);
        stmtStart = buffer.length;
        pendingBuffer = '';
      } else if (isFinal && !inString && openStack.length > 0 && EXTRACT_LHS_RE.test(pendingBuffer)) {
        const missing = buildMissingClosingDelimiters(openStack);
        openStack.length = 0;
        recordCompleted(stmtStart, buffer.length, missing);
        stmtStart = buffer.length;
        pendingBuffer = '';
      }
    }

    return {
      completed: [...completed],
      spans: [...spans],
      pendingBuffer,
      pendingStartOffset: stmtStart,
      recoveredCount,
      hasPartialTailParamRef: !isFinal && hasIncompleteTrailingParamToken(pendingBuffer),
    };
  }

  let latestSnapshot: OpenUIDeltaLexerSnapshot = {
    completed: [],
    spans: [],
    pendingBuffer: '',
    pendingStartOffset: 0,
    recoveredCount: 0,
    hasPartialTailParamRef: false,
  };

  return {
    push(chunk: string): OpenUIDeltaLexerSnapshot {
      if (finished) return latestSnapshot;
      if (chunk.length > 0) {
        buffer += chunk;
      }
      latestSnapshot = advance(false);
      return latestSnapshot;
    },
    finish(): OpenUIDeltaLexerSnapshot {
      if (finished) return latestSnapshot;
      finished = true;
      latestSnapshot = advance(true);
      return latestSnapshot;
    },
    getSnapshot: () => latestSnapshot,
    getBuffer: () => buffer,
  };
}
