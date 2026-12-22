/**
 * Small-Model In-Flight Line-Edit Sanitizer (`@svadmin/surface` — Horizon-12 `h12-4`).
 *
 * Repairs broken OpenUI Lang lines produced by small/quantized models (`8B` / `14B`)
 * without touching already-valid OpenUI statements, and emits line-level repair diffs
 * for Streaming Self-Heal Playground inspection.
 */

import { parseTopLevelTernaryStatement } from './openui-lang-v1.js';
import { parseOpenUIStatement } from './openui-streaming.js';

export type OpenUIInFlightRepairRule =
  | 'strip_list_or_var_prefix'
  | 'normalize_assignment_op'
  | 'strip_trailing_semicolon'
  | 'single_to_double_quotes'
  | 'quote_object_keys'
  | 'normalize_python_literals'
  | 'strip_trailing_comma'
  | 'close_unbalanced_delimiters';

export interface OpenUIInFlightLineRepair {
  readonly lineNumber: number;
  readonly original: string;
  readonly repaired: string;
  readonly rules: readonly OpenUIInFlightRepairRule[];
}

export interface SanitizeOpenUIInFlightOptions {
  /** When true, holds off closing unbalanced quotes/parens on the active final line still streaming. */
  readonly streaming?: boolean;
}

export interface SanitizeOpenUIInFlightResult {
  readonly program: string;
  readonly repairs: readonly OpenUIInFlightLineRepair[];
  readonly hadRepairs: boolean;
}

const NULL_DELETE_RE = /^(\$?[A-Za-z_][A-Za-z0-9_]{0,63})\s*=\s*null\s*$/u;
const DELETE_COMMENT_RE = /^(?:\/\/|#)\s*delete\s+(\$?[A-Za-z_][A-Za-z0-9_]{0,63})\s*$/iu;
const STATE_LITERAL_RE = /^(\$[A-Za-z_][A-Za-z0-9_]{0,63})\s*=\s*(.+)$/u;

function isValidOpenUILine(trimmed: string): boolean {
  if (!trimmed || trimmed.startsWith('//') || DELETE_COMMENT_RE.test(trimmed)) return true;
  if (NULL_DELETE_RE.test(trimmed)) return true;
  if (parseTopLevelTernaryStatement(trimmed)) return true;
  const stateMatch = STATE_LITERAL_RE.exec(trimmed);
  if (stateMatch?.[2]) {
    try {
      JSON.parse(stateMatch[2]);
      return true;
    } catch {
      // fall through to statement check or repair
    }
  }
  try {
    parseOpenUIStatement(trimmed);
    return true;
  } catch {
    return false;
  }
}

function convertSingleQuotedStrings(input: string): { text: string; changed: boolean } {
  let out = '';
  let inDouble = false;
  let inSingle = false;
  let changed = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charAt(i);
    if (inDouble) {
      out += ch;
      if (ch === '\\' && i + 1 < input.length) {
        i += 1;
        out += input.charAt(i);
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (inSingle) {
      if (ch === '\\' && i + 1 < input.length) {
        const next = input.charAt(i + 1);
        if (next === "'") {
          out += "'";
          i += 1;
          continue;
        }
        out += ch + next;
        i += 1;
        continue;
      }
      if (ch === '"') {
        out += '\\"';
        continue;
      }
      if (ch === "'") {
        out += '"';
        inSingle = false;
        continue;
      }
      out += ch;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      out += ch;
    } else if (ch === "'") {
      inSingle = true;
      changed = true;
      out += '"';
    } else {
      out += ch;
    }
  }
  return { text: out, changed };
}

function transformOutsideStrings(
  input: string,
  fn: (segment: string) => string,
): string {
  let out = '';
  let segStart = 0;
  let inDouble = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charAt(i);
    if (inDouble) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === '"') {
        inDouble = false;
        out += input.slice(segStart, i + 1);
        segStart = i + 1;
      }
    } else if (ch === '"') {
      out += fn(input.slice(segStart, i));
      segStart = i;
      inDouble = true;
    }
  }
  out += inDouble ? input.slice(segStart) : fn(input.slice(segStart));
  return out;
}

function closeUnbalancedDelimiters(input: string): { text: string; changed: boolean } {
  let out = input;
  let inDouble = false;
  const stack: string[] = [];

  for (let i = 0; i < out.length; i += 1) {
    const ch = out.charAt(i);
    if (inDouble) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (ch === '"') inDouble = true;
    else if (ch === '(') stack.push(')');
    else if (ch === '[') stack.push(']');
    else if (ch === '{') stack.push('}');
    else if ((ch === ')' || ch === ']' || ch === '}') && stack[stack.length - 1] === ch) {
      stack.pop();
    }
  }

  let changed = false;
  if (inDouble) {
    out += '"';
    changed = true;
  }
  while (stack.length > 0) {
    out += stack.pop() ?? '';
    changed = true;
  }
  return { text: out, changed };
}

/**
 * Repairs malformed OpenUI Lang lines in-flight while guaranteeing that already-valid lines
 * remain byte-for-byte untouched.
 */
export function sanitizeOpenUIInFlightLines(
  rawProgram: string,
  options?: SanitizeOpenUIInFlightOptions,
): SanitizeOpenUIInFlightResult {
  if (!rawProgram) {
    return { program: '', repairs: [], hadRepairs: false };
  }

  const isStreaming = options?.streaming === true;
  const lines = rawProgram.split(/\r?\n/u);
  const outLines: string[] = [];
  const repairs: OpenUIInFlightLineRepair[] = [];

  for (let idx = 0; idx < lines.length; idx += 1) {
    const rawLine = lines[idx] ?? '';
    const trimmed = rawLine.trim();
    const isLastLine = idx === lines.length - 1;

    // Preserve empty lines, comments, fences, and already-valid OpenUI statements untouched
    if (!trimmed || trimmed.startsWith('```') || trimmed.startsWith('~~~') || isValidOpenUILine(trimmed)) {
      outLines.push(rawLine);
      continue;
    }

    // During active streaming, do not rewrite an actively growing tail line unless it has complete parens
    if (isStreaming && isLastLine) {
      outLines.push(rawLine);
      continue;
    }

    let working = trimmed;
    const applied: OpenUIInFlightRepairRule[] = [];

    // 1. Strip markdown bullets / numbered list items / JS const|let|var keywords
    const strippedPrefix = working
      .replace(/^(?:[-*+]\s+|\d+\.\s+)/u, '')
      .replace(/^(?:export\s+)?(?:const|let|var)\s+/u, '');
    if (strippedPrefix !== working) {
      working = strippedPrefix;
      applied.push('strip_list_or_var_prefix');
    }

    // 2. Normalize accidental `:=` assignment operator
    const normalizedAssign = working.replace(/^(\$?[A-Za-z_][A-Za-z0-9_]{0,63})\s*:=\s*/u, '$1 = ');
    if (normalizedAssign !== working) {
      working = normalizedAssign;
      applied.push('normalize_assignment_op');
    }

    // 3. Strip trailing semicolon
    if (working.endsWith(';')) {
      working = working.replace(/;+\s*$/u, '');
      applied.push('strip_trailing_semicolon');
    }

    // 4. Convert single-quoted string literals to JSON double-quoted strings
    const sq = convertSingleQuotedStrings(working);
    if (sq.changed) {
      working = sq.text;
      applied.push('single_to_double_quotes');
    }

    // 5. Normalize Python/YAML True / False / None outside double-quoted strings
    const pyNorm = transformOutsideStrings(working, (seg) =>
      seg
        .replace(/\bTrue\b/gu, 'true')
        .replace(/\bFalse\b/gu, 'false')
        .replace(/\bNone\b/gu, 'null'),
    );
    if (pyNorm !== working) {
      working = pyNorm;
      applied.push('normalize_python_literals');
    }

    // 6. Quote unquoted inline JSON object keys `{ label: "X", count: 1 }` -> `{"label": "X", "count": 1}`
    const quotedKeys = transformOutsideStrings(working, (seg) =>
      seg.replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*:)/gu, '$1"$2"$3'),
    );
    if (quotedKeys !== working) {
      working = quotedKeys;
      applied.push('quote_object_keys');
    }

    // 7. Strip trailing commas before `)`, `]`, or `}`
    const noTrailingComma = transformOutsideStrings(working, (seg) =>
      seg.replace(/,\s*([)\]}])/gu, '$1'),
    );
    if (noTrailingComma !== working) {
      working = noTrailingComma;
      applied.push('strip_trailing_comma');
    }

    // 8. Close unbalanced quotes/brackets/parens when not streaming
    if (!isStreaming && !isValidOpenUILine(working)) {
      const closed = closeUnbalancedDelimiters(working);
      if (closed.changed) {
        // Re-strip any trailing comma exposed right before newly closed delimiter
        working = transformOutsideStrings(closed.text, (seg) => seg.replace(/,\s*([)\]}])/gu, '$1'));
        applied.push('close_unbalanced_delimiters');
      }
    }

    if (applied.length > 0 && working !== trimmed) {
      outLines.push(working);
      repairs.push({
        lineNumber: idx + 1,
        original: rawLine,
        repaired: working,
        rules: applied,
      });
    } else {
      outLines.push(rawLine);
    }
  }

  return {
    program: outLines.join('\n'),
    repairs,
    hadRepairs: repairs.length > 0,
  };
}
