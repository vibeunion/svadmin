/**
 * Horizon-16 Lane 3: streaming `<think>...</think>` / `<thinking>...</thinking>`
 * state-machine parser.
 *
 * The scanner is strictly linear (single forward pass with sticky regexes and
 * bounded tag literals) so untrusted model output can never trigger catastrophic
 * regex backtracking. Triple-backtick fenced code blocks in normal prose are
 * respected so literal `<think>` examples stay plain text.
 */

export type StreamingThinkSegment =
  | { readonly kind: 'text'; readonly content: string }
  | {
      readonly kind: 'think';
      readonly content: string;
      readonly closed: boolean;
      readonly tagName: 'think' | 'thinking';
    };

export interface SplitStreamingThinkOptions {
  readonly streaming?: boolean | undefined;
}

export type StreamingThinkTagName = 'think' | 'thinking';

const OPEN_TAG_PATTERN = /<(think|thinking)>/iyu;
const CLOSE_TAG_PATTERN = /<\/(think|thinking)>/iyu;
const OPEN_TAG_LITERALS: readonly string[] = ['<think>', '<thinking>'];
const CLOSE_TAG_LITERALS: readonly string[] = ['</think>', '</thinking>'];

interface StreamingThinkScanResult {
  readonly segments: readonly StreamingThinkSegment[];
  /** True when a trailing partial tag prefix was suppressed while streaming. */
  readonly pendingPrefix: boolean;
}

function normalizeTagName(raw: string): StreamingThinkTagName {
  return raw.toLowerCase() === 'thinking' ? 'thinking' : 'think';
}

/** 判断输入尾部是否为未闭合标签的合法前缀（`<thi`、`</thinking` 等）。 */
function isTagPrefixAt(input: string, index: number, literals: readonly string[]): boolean {
  const tail = input.slice(index).toLowerCase();
  for (const literal of literals) {
    if (literal.length > tail.length && literal.startsWith(tail)) return true;
  }
  return false;
}

function scanStreamingThink(
  input: string,
  streaming: boolean,
): StreamingThinkScanResult {
  const segments: StreamingThinkSegment[] = [];
  let textBuffer = '';
  let thinkBuffer = '';
  let openTag: StreamingThinkTagName | null = null;
  let fenceTicks = 0;
  let pendingPrefix = false;
  let index = 0;
  const length = input.length;

  const flushText = (): void => {
    if (textBuffer.length > 0) {
      segments.push({ kind: 'text', content: textBuffer });
      textBuffer = '';
    }
  };

  const flushThink = (closed: boolean): void => {
    segments.push({
      kind: 'think',
      content: thinkBuffer,
      closed,
      tagName: openTag ?? 'think',
    });
    thinkBuffer = '';
    openTag = null;
  };

  while (index < length) {
    const ch = input[index];

    if (openTag === null) {
      if (ch === '`') {
        let runEnd = index;
        while (runEnd < length && input[runEnd] === '`') runEnd += 1;
        const count = runEnd - index;
        textBuffer += input.slice(index, runEnd);
        if (fenceTicks === 0) {
          if (count >= 3) fenceTicks = count;
        } else if (count >= fenceTicks) {
          fenceTicks = 0;
        }
        index = runEnd;
        continue;
      }

      if (fenceTicks > 0) {
        textBuffer += ch;
        index += 1;
        continue;
      }

      if (ch === '<') {
        OPEN_TAG_PATTERN.lastIndex = index;
        const openMatch = OPEN_TAG_PATTERN.exec(input);
        if (openMatch) {
          flushText();
          openTag = normalizeTagName(openMatch[1] ?? 'think');
          thinkBuffer = '';
          index = OPEN_TAG_PATTERN.lastIndex;
          continue;
        }
        if (streaming && isTagPrefixAt(input, index, OPEN_TAG_LITERALS)) {
          pendingPrefix = true;
          break;
        }
      }

      textBuffer += ch;
      index += 1;
      continue;
    }

    if (ch === '<') {
      CLOSE_TAG_PATTERN.lastIndex = index;
      const closeMatch = CLOSE_TAG_PATTERN.exec(input);
      if (closeMatch) {
        flushThink(true);
        index = CLOSE_TAG_PATTERN.lastIndex;
        continue;
      }
      if (streaming && isTagPrefixAt(input, index, CLOSE_TAG_LITERALS)) {
        pendingPrefix = true;
        break;
      }
    }

    thinkBuffer += ch;
    index += 1;
  }

  if (openTag !== null) flushThink(false);
  else flushText();

  return { segments, pendingPrefix };
}

/**
 * Splits streamed markdown/plain text into ordered `text` and `think` segments.
 *
 * - `<think>...</think>` and `<thinking>...</thinking>` (case-insensitive) become
 *   `think` segments; an unclosed block reports `closed: false`.
 * - Fenced code blocks (` ``` `) are never scanned for think tags.
 * - With `streaming: true`, a trailing partial opening/closing tag prefix is
 *   suppressed so half-typed `<thi` or `</thi` never flashes in the UI.
 */
export function splitStreamingThinkSegments(
  input: string,
  options?: SplitStreamingThinkOptions,
): readonly StreamingThinkSegment[] {
  if (input.length === 0) return [];
  const streaming = options?.streaming === true;
  return scanStreamingThink(input, streaming).segments;
}

/** 返回流式扫描是否抑制了尾部未闭合的 `<think>` / `</think>` 标签前缀。 */
export function hasPendingStreamingThinkPrefix(input: string): boolean {
  if (!input.includes('<')) return false;
  return scanStreamingThink(input, true).pendingPrefix;
}
