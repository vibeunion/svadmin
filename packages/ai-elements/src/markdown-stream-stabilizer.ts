/**
 * Streaming Markdown stabilization for in-flight LaTeX math and partial GFM tables.
 *
 * - Pending display math (`$$...`, `\[...`) becomes `.svadmin-math-block`.
 * - Pending inline math (`$...`) becomes `.svadmin-math-inline` while currency amounts such
 *   as `$19.99` and `$49.99` stay untouched.
 * - A trailing partial table row is padded to the header column count so columns do not jitter.
 */
export interface StreamingMarkdownStabilizeOptions {
  /** Ignore currency-style dollar amounts when detecting inline math. Defaults to true. */
  readonly protectCurrency?: boolean;
}
const MATH_BLOCK_CLASSES =
  'svadmin-math-block my-2 block overflow-x-auto border-s-2 border-primary bg-muted px-3 py-2 font-serif text-foreground';
const MATH_INLINE_CLASSES = 'svadmin-math-inline font-serif text-foreground';

function escapeHtmlText(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
function isFenceLine(line: string): { readonly char: string; readonly len: number } | null {
  const match = /^\s{0,3}(`{3,}|~{3,})/u.exec(line);
  if (!match?.[1]) return null;
  return { char: match[1].charAt(0), len: match[1].length };
}
function splitTableCells(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/u, '').replace(/\|$/u, '');
  const cells: string[] = [];
  let current = '';
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed.charAt(i);
    if (ch === '\\' && trimmed.charAt(i + 1) === '|') {
      current += '\\|';
      i += 1;
      continue;
    }
    if (ch === '|') {
      cells.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  cells.push(current);
  return cells;
}
function isSeparatorRow(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('-') || !trimmed.includes('|')) return false;
  if (!/^[\s|:-]+$/u.test(trimmed)) return false;
  return splitTableCells(trimmed).every((cell) => /^:?-{1,}:?$/u.test(cell.trim()));
}
function isTableRow(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.includes('|') && trimmed.length > 1;
}
function padTableRow(line: string, headerCols: number): string {
  const cells = splitTableCells(line);
  if (cells.length >= headerCols) return line;
  while (cells.length < headerCols) cells.push('');
  return `| ${cells.map((cell) => cell.trim()).join(' | ')} |`;
}
function stabilizeTables(chunk: string): string {
  if (!chunk.includes('|')) return chunk;
  const lines = chunk.split('\n');
  const out: string[] = [];
  let headerCols = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    const next = lines[i + 1] ?? '';
    if (headerCols === 0) {
      if (isTableRow(line) && isSeparatorRow(next)) {
        const headerCells = splitTableCells(line).length;
        const sepCells = splitTableCells(next).length;
        headerCols = Math.max(headerCells, sepCells, 1);
        out.push(padTableRow(line, headerCols));
        continue;
      }
      out.push(line);
      continue;
    }
    if (!isTableRow(line)) {
      if (line.trim() === '') {
        headerCols = 0;
      }
      out.push(line);
      continue;
    }
    if (isSeparatorRow(line)) {
      out.push(line);
      continue;
    }
    const isTrailing = i === lines.length - 1;
    const endsWithPipe = line.trim().endsWith('|');
    if ((isTrailing || !endsWithPipe) && splitTableCells(line).length < headerCols) {
      out.push(padTableRow(line, headerCols));
    } else {
      out.push(line);
    }
  }
  return out.join('\n');
}
function stabilizeDisplayMath(
  chunk: string,
  placeholders: Map<string, string>,
): string {
  let out = '';
  let i = 0;
  let inInlineCode = false;
  let codeTickLen = 0;
  const placeholderSeq = 0;
  while (i < chunk.length) {
    const ch = chunk.charAt(i);
    if (ch === '\\' && chunk.charAt(i + 1) === '`') {
      out += chunk.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (ch === '`') {
      let run = 1;
      while (chunk.charAt(i + run) === '`') run += 1;
      if (!inInlineCode) {
        inInlineCode = true;
        codeTickLen = run;
      } else if (run >= codeTickLen) {
        inInlineCode = false;
        codeTickLen = 0;
      }
      out += chunk.slice(i, i + run);
      i += run;
      continue;
    }
    if (inInlineCode) {
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '\\' && chunk.charAt(i + 1) === '[') {
      const closeIdx = chunk.indexOf('\\]', i + 2);
      if (closeIdx < 0) {
        const pending = chunk.slice(i + 2).trim();
        const html = `<div class="${MATH_BLOCK_CLASSES}" data-math-pending="true">${escapeHtmlText(pending)}</div>`;
        const token = `\u0000MATHBLOCK${placeholderSeq}\u0000`;
        placeholders.set(token, html);
        out += token;
        break;
      }
      out += chunk.slice(i, closeIdx + 2);
      i = closeIdx + 2;
      continue;
    }
    if (ch === '$' && chunk.charAt(i + 1) === '$') {
      const closeIdx = chunk.indexOf('$$', i + 2);
      if (closeIdx < 0) {
        const pending = chunk.slice(i + 2).trim();
        const html = `<div class="${MATH_BLOCK_CLASSES}" data-math-pending="true">${escapeHtmlText(pending)}</div>`;
        const token = `\u0000MATHBLOCK${placeholderSeq}\u0000`;
        placeholders.set(token, html);
        out += token;
        break;
      }
      out += chunk.slice(i, closeIdx + 2);
      i = closeIdx + 2;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}
function looksLikeCurrencyAt(line: string, index: number): boolean {
  const rest = line.slice(index);
  // `$19.99`, `$-42.50`, `$ 10`, `$1,200k` are currency, never an inline math opener.
  return /^\s*-?\d[\d,]*(?:\.\d+)?(?:\s*[kKmMbB%])?(?=$|[\s.,;:!?)/])/u.test(
    rest.charAt(0) === '$' ? rest.slice(1) : rest,
  );
}
function stabilizeInlineMathInLine(line: string, protectCurrency: boolean): string {
  if (!line.includes('$')) return line;
  let out = '';
  let i = 0;
  let inCode = false;
  let codeTickLen = 0;
  while (i < line.length) {
    const ch = line.charAt(i);
    if (ch === '\\') {
      out += line.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (ch === '`') {
      let run = 1;
      while (line.charAt(i + run) === '`') run += 1;
      if (!inCode) {
        inCode = true;
        codeTickLen = run;
      } else if (run >= codeTickLen) {
        inCode = false;
        codeTickLen = 0;
      }
      out += line.slice(i, i + run);
      i += run;
      continue;
    }
    if (inCode) {
      out += ch;
      i += 1;
      continue;
    }
    if (ch !== '$' || line.charAt(i + 1) === '$') {
      if (ch === '$' && line.charAt(i + 1) === '$') {
        out += '$$';
        i += 2;
      } else {
        out += ch;
        i += 1;
      }
      continue;
    }
    const next = line.charAt(i + 1);
    if (!next || /\s/u.test(next)) {
      out += ch;
      i += 1;
      continue;
    }
    if (protectCurrency && looksLikeCurrencyAt(line, i)) {
      out += ch;
      i += 1;
      continue;
    }
    // Find a matching unescaped single-dollar closer on this line.
    let closeIdx = -1;
    for (let j = i + 1; j < line.length; j += 1) {
      const candidate = line.charAt(j);
      if (candidate === '\\') {
        j += 1;
        continue;
      }
      if (candidate === '`') break;
      if (candidate === '$' && line.charAt(j + 1) !== '$') {
        closeIdx = j;
        break;
      }
      if (candidate === '$' && line.charAt(j + 1) === '$') break;
    }
    if (closeIdx >= 0) {
      out += line.slice(i, closeIdx + 1);
      i = closeIdx + 1;
      continue;
    }
    const pending = line.slice(i + 1).trim();
    if (!pending) {
      out += ch;
      i += 1;
      continue;
    }
    out += `<span class="${MATH_INLINE_CLASSES}" data-math-pending="true">${escapeHtmlText(pending)}</span>`;
    i = line.length;
  }
  return out;
}
function stabilizeNonFenceChunk(
  chunk: string,
  isStreaming: boolean,
  protectCurrency: boolean,
): string {
  const placeholders = new Map<string, string>();
  let working = stabilizeDisplayMath(chunk, placeholders);
  if (isStreaming) {
    working = working
      .split('\n')
      .map((line) => stabilizeInlineMathInLine(line, protectCurrency))
      .join('\n');
    working = stabilizeTables(working);
  }
  for (const [token, html] of placeholders) {
    working = working.replaceAll(token, html);
  }
  return working;
}
/**
 * Stabilizes in-flight Markdown math and partial tables while streaming.
 * Completed documents (`isStreaming === false`) are returned verbatim.
 */
export function stabilizeStreamingMathAndTables(
  rawMarkdown: string,
  isStreaming: boolean,
  options?: StreamingMarkdownStabilizeOptions,
): string {
  if (!rawMarkdown || !isStreaming) return rawMarkdown;
  const protectCurrency = options?.protectCurrency ?? true;
  const lines = rawMarkdown.split('\n');
  const out: string[] = [];
  let buffer: string[] = [];
  let activeFence: { readonly char: string; readonly len: number } | null = null;
  function flushBuffer(): void {
    if (buffer.length === 0) return;
    out.push(stabilizeNonFenceChunk(buffer.join('\n'), true, protectCurrency));
    buffer = [];
  }
  for (const line of lines) {
    const fence = isFenceLine(line);
    if (fence) {
      if (!activeFence) {
        flushBuffer();
        activeFence = fence;
        out.push(line);
        continue;
      }
      if (activeFence.char === fence.char && fence.len >= activeFence.len) {
        activeFence = null;
        out.push(line);
        continue;
      }
    }
    if (activeFence) {
      out.push(line);
    } else {
      buffer.push(line);
    }
  }
  flushBuffer();
  return out.join('\n');
}
/** Detects whether stabilized streaming output contains pending math or padded table markers. */
export function hasPendingStreamingStabilization(stabilizedMarkdown: string): boolean {
  return stabilizedMarkdown.includes('data-math-pending="true"');
}
