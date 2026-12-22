/**
 * Column-0 ATX Heading Incremental Streaming Markdown Cache (`keepSectionsOnEnd`),
 * Incomplete Syntax Skeleton Detector (`link`, `image`, `table`, `xml`), Code-Aware Raw HTML
 * Sanitizer (`escapeRawHtml`), and `Intl.Segmenter` Grapheme-Safe Typewriter Controller
 * (`@svadmin/ai-elements` — Horizon-10 `h10-7`).
 */

export type IncompleteMarkdownSkeletonKind = 'link' | 'image' | 'table' | 'xml' | 'code-fence';

export interface IncompleteMarkdownSkeleton {
  readonly kind: IncompleteMarkdownSkeletonKind;
  readonly rawFragment: string;
  readonly label?: string;
}

export interface MarkdownIncrementalSection {
  readonly index: number;
  readonly key: string;
  readonly headingLevel: number;
  readonly rawContent: string;
  readonly frozen: boolean;
}

export interface IncrementalHeadingMarkdownSnapshot {
  readonly sections: readonly MarkdownIncrementalSection[];
  readonly tailSkeletons: readonly IncompleteMarkdownSkeleton[];
  /** Number of frozen prefix sections reused directly from cache without re-parsing on this push. */
  readonly cachedSectionHits: number;
  readonly reparsedSectionCount: number;
}

export interface IncrementalHeadingMarkdownOptions {
  /** Retain section boundaries when `finish()` is called so mounted custom blocks never remount. Defaults to `true`. */
  readonly keepSectionsOnEnd?: boolean;
  /** Escape raw untrusted HTML tags outside code spans/fences. Defaults to `true`. */
  readonly escapeRawHtml?: boolean;
  /** Optional custom section parser/renderer cached per frozen section key. */
  readonly transformSection?: (rawMarkdown: string) => string;
}

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Escapes raw HTML tags (`<script>`, `<iframe ...>`, `<div onclick=...>`) outside backtick code spans
 * and fenced code blocks while preserving Markdown blockquotes (`> text`) and comparison spacing (`a < b`).
 */
export function escapeUntrustedMarkdownHtml(markdown: string): string {
  const lines = markdown.split('\n');
  let activeFence: string | null = null;
  const out: string[] = [];

  for (const line of lines) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/u.exec(line);
    if (fenceMatch?.[1]) {
      const markerChar = fenceMatch[1].charAt(0);
      if (!activeFence) {
        activeFence = fenceMatch[1];
      } else if (activeFence.charAt(0) === markerChar && fenceMatch[1].length >= activeFence.length) {
        activeFence = null;
      }
      out.push(line);
      continue;
    }
    if (activeFence) {
      out.push(line);
      continue;
    }

    // Outside fenced blocks, protect inline `...` code spans before escaping raw HTML tags
    let cursor = 0;
    let lineOut = '';
    while (cursor < line.length) {
      const tickIdx = line.indexOf('`', cursor);
      if (tickIdx < 0) {
        lineOut += line.slice(cursor).replace(/<(\/?[A-Za-z!][^>\n]*)>?/gu, '&lt;$1&gt;');
        break;
      }
      lineOut += line.slice(cursor, tickIdx).replace(/<(\/?[A-Za-z!][^>\n]*)>?/gu, '&lt;$1&gt;');
      let tickRun = 1;
      while (tickIdx + tickRun < line.length && line[tickIdx + tickRun] === '`') tickRun += 1;
      const closingFence = '`'.repeat(tickRun);
      const closeIdx = line.indexOf(closingFence, tickIdx + tickRun);
      if (closeIdx < 0) {
        lineOut += line.slice(tickIdx);
        break;
      }
      lineOut += line.slice(tickIdx, closeIdx + tickRun);
      cursor = closeIdx + tickRun;
    }
    out.push(lineOut);
  }

  return out.join('\n');
}

/**
 * Splits Markdown at column-0 ATX headings (`# ` .. `###### `) strictly outside fenced code blocks
 * and `$$` display math blocks so `# shell comment` inside code never splits a section.
 */
export function splitMarkdownAtSafeAtxHeadings(markdown: string): Array<{
  readonly headingLevel: number;
  readonly text: string;
}> {
  if (!markdown) return [];
  const lines = markdown.split('\n');
  const chunks: Array<{ headingLevel: number; lines: string[] }> = [];
  let current: { headingLevel: number; lines: string[] } = { headingLevel: 0, lines: [] };
  let activeFence: string | null = null;
  let inDisplayMath = false;

  for (const line of lines) {
    const fenceMatch = /^(`{3,}|~{3,})/u.exec(line);
    if (fenceMatch?.[1]) {
      const ch = fenceMatch[1].charAt(0);
      if (!activeFence) {
        activeFence = fenceMatch[1];
      } else if (activeFence.charAt(0) === ch && fenceMatch[1].length >= activeFence.length) {
        activeFence = null;
      }
      current.lines.push(line);
      continue;
    }

    if (!activeFence && /^\s*\$\$\s*$/u.test(line)) {
      inDisplayMath = !inDisplayMath;
      current.lines.push(line);
      continue;
    }

    if (!activeFence && !inDisplayMath) {
      const headingMatch = /^(#{1,6})[ \t]+\S/u.exec(line);
      if (headingMatch?.[1] && current.lines.length > 0) {
        chunks.push(current);
        current = { headingLevel: headingMatch[1].length, lines: [line] };
        continue;
      }
      if (headingMatch?.[1] && current.lines.length === 0) {
        current.headingLevel = headingMatch[1].length;
      }
    }
    current.lines.push(line);
  }

  if (current.lines.length > 0) {
    chunks.push(current);
  }

  return chunks.map((c) => ({
    headingLevel: c.headingLevel,
    text: c.lines.join('\n'),
  }));
}

/**
 * Detects incomplete trailing syntax at the active streaming tail so callers can render clean
 * skeleton placeholders instead of flashing broken `[label](ht...`, half-written pipes, or raw `<Tag`.
 */
export function extractIncompleteMarkdownSkeletons(
  tailMarkdown: string,
  isStreaming: boolean,
): {
  readonly sanitizedTail: string;
  readonly skeletons: readonly IncompleteMarkdownSkeleton[];
} {
  if (!isStreaming || !tailMarkdown) {
    return { sanitizedTail: tailMarkdown, skeletons: [] };
  }

  const skeletons: IncompleteMarkdownSkeleton[] = [];
  let working = tailMarkdown;

  // 1. Unclosed trailing image `![alt](partial...` or `![partial`
  const imgMatch = /!\[([^\]]*)\]\(([^)\n]*)$/u.exec(working) ?? /!\[([^\]\n]*)$/u.exec(working);
  if (imgMatch) {
    skeletons.push({
      kind: 'image',
      rawFragment: imgMatch[0],
      ...(imgMatch[1] ? { label: imgMatch[1] } : {}),
    });
    working = working.slice(0, imgMatch.index);
  } else {
    // 2. Unclosed trailing link `[label](partial...`
    const linkMatch = /\[([^\]]+)\]\(([^)\n]*)$/u.exec(working);
    if (linkMatch) {
      skeletons.push({
        kind: 'link',
        rawFragment: linkMatch[0],
        ...(linkMatch[1] ? { label: linkMatch[1] } : {}),
      });
      working = working.slice(0, linkMatch.index);
    }
  }

  // 3. Incomplete single-row Markdown table header without separator row yet (`| Col A | Col B`)
  const trailingLines = working.split('\n');
  const lastLine = trailingLines[trailingLines.length - 1] ?? '';
  const prevLine = trailingLines.length >= 2 ? (trailingLines[trailingLines.length - 2] ?? '') : '';
  if (
    /^\s*\|.+\|/u.test(lastLine) &&
    !/^\s*\|[\s:-]+\|/u.test(lastLine) &&
    !/^\s*\|.+\|/u.test(prevLine)
  ) {
    skeletons.push({ kind: 'table', rawFragment: lastLine });
    working = trailingLines.slice(0, -1).join('\n');
  }

  // 4. Unclosed trailing PascalCase component/XML tag (`<DataCard title="...`)
  const xmlMatch = /<([A-Z][A-Za-z0-9_.-]*)(?:\s[^>]*)?$/u.exec(working);
  if (xmlMatch) {
    skeletons.push({
      kind: 'xml',
      rawFragment: xmlMatch[0],
      ...(xmlMatch[1] ? { label: xmlMatch[1] } : {}),
    });
    working = working.slice(0, xmlMatch.index);
  }

  return { sanitizedTail: working, skeletons };
}

export function createIncrementalHeadingMarkdownCache(
  options?: IncrementalHeadingMarkdownOptions,
) {
  const keepSectionsOnEnd = options?.keepSectionsOnEnd ?? true;
  const shouldEscapeHtml = options?.escapeRawHtml ?? true;
  const transform = options?.transformSection ?? ((s: string) => s);
  const frozenCache = new Map<string, string>();
  let fullBuffer = '';

  function evaluate(isStreaming: boolean): IncrementalHeadingMarkdownSnapshot {
    if (!isStreaming && !keepSectionsOnEnd) {
      const processed = transform(shouldEscapeHtml ? escapeUntrustedMarkdownHtml(fullBuffer) : fullBuffer);
      return {
        sections: fullBuffer
          ? [{ index: 0, key: `full:${fnv1aHex(fullBuffer)}`, headingLevel: 0, rawContent: processed, frozen: true }]
          : [],
        tailSkeletons: [],
        cachedSectionHits: 0,
        reparsedSectionCount: fullBuffer ? 1 : 0,
      };
    }

    const rawSections = splitMarkdownAtSafeAtxHeadings(fullBuffer);
    const sections: MarkdownIncrementalSection[] = [];
    let cachedSectionHits = 0;
    let reparsedSectionCount = 0;
    let tailSkeletons: readonly IncompleteMarkdownSkeleton[] = [];

    rawSections.forEach((sec, idx) => {
      const isTail = idx === rawSections.length - 1;
      const isFrozen = !isStreaming || !isTail;
      const cacheKey = `sec:${idx}:${fnv1aHex(sec.text)}`;

      if (isFrozen && frozenCache.has(cacheKey)) {
        cachedSectionHits += 1;
        sections.push({
          index: idx,
          key: cacheKey,
          headingLevel: sec.headingLevel,
          rawContent: frozenCache.get(cacheKey) ?? sec.text,
          frozen: true,
        });
        return;
      }

      reparsedSectionCount += 1;
      let textToTransform = sec.text;
      if (isTail && isStreaming) {
        const extracted = extractIncompleteMarkdownSkeletons(textToTransform, true);
        textToTransform = extracted.sanitizedTail;
        tailSkeletons = extracted.skeletons;
      }
      const safeText = shouldEscapeHtml ? escapeUntrustedMarkdownHtml(textToTransform) : textToTransform;
      const transformed = transform(safeText);

      if (isFrozen) {
        frozenCache.set(cacheKey, transformed);
      }

      sections.push({
        index: idx,
        key: isFrozen ? cacheKey : `sec:${idx}:live`,
        headingLevel: sec.headingLevel,
        rawContent: transformed,
        frozen: isFrozen,
      });
    });

    return {
      sections,
      tailSkeletons,
      cachedSectionHits,
      reparsedSectionCount,
    };
  }

  return {
    push(delta: string): IncrementalHeadingMarkdownSnapshot {
      fullBuffer += delta;
      return evaluate(true);
    },
    setContent(nextFullText: string, isStreaming: boolean): IncrementalHeadingMarkdownSnapshot {
      fullBuffer = nextFullText;
      return evaluate(isStreaming);
    },
    finish(): IncrementalHeadingMarkdownSnapshot {
      return evaluate(false);
    },
    reset(): void {
      fullBuffer = '';
      frozenCache.clear();
    },
  };
}

export interface GraphemeTypewriterOptions {
  readonly unit?: 'char' | 'sentence';
  readonly minCps?: number;
  readonly maxCps?: number;
  readonly maxSentenceChars?: number;
  readonly locale?: string;
}

/**
 * Splits text using `Intl.Segmenter` (`grapheme` or `sentence`) so multi-codepoint Emoji ZWJ
 * clusters (`👨‍👩‍👧‍👦`, `🇸🇬`) and CJK punctuation are never torn across streaming animation frames.
 */
export function segmentGraphemeSafeUnits(
  text: string,
  options?: GraphemeTypewriterOptions,
): readonly string[] {
  if (!text) return [];
  const unit = options?.unit ?? 'char';
  const maxSentenceChars = Math.max(16, options?.maxSentenceChars ?? 120);
  const locale = options?.locale ?? 'zh-CN';

  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const granularity = unit === 'sentence' ? 'sentence' : 'grapheme';
    const seg = new Intl.Segmenter(locale, { granularity });
    const units: string[] = [];
    for (const item of seg.segment(text)) {
      if (unit === 'sentence' && item.segment.length > maxSentenceChars) {
        // Sub-split overly long sentences safely on grapheme boundaries
        const charSeg = new Intl.Segmenter(locale, { granularity: 'grapheme' });
        let buf = '';
        let count = 0;
        for (const g of charSeg.segment(item.segment)) {
          buf += g.segment;
          count += 1;
          if (count >= maxSentenceChars) {
            units.push(buf);
            buf = '';
            count = 0;
          }
        }
        if (buf) units.push(buf);
      } else {
        units.push(item.segment);
      }
    }
    return units;
  }

  return Array.from(text);
}

export function createGraphemeTypewriterController(options?: GraphemeTypewriterOptions) {
  const minCps = Math.max(4, options?.minCps ?? 24);
  const maxCps = Math.max(minCps, options?.maxCps ?? 3000);
  let targetText = '';
  let revealedGraphemes = 0;

  function getTargetUnits(): readonly string[] {
    return segmentGraphemeSafeUnits(targetText, options);
  }

  return {
    setTarget(nextText: string): void {
      targetText = nextText;
    },
    /** Advances the typewriter by `elapsedMs`, scaling speed smoothly between `minCps` and `maxCps` with backlog size. */
    step(elapsedMs: number): { readonly visibleText: string; readonly done: boolean } {
      const units = getTargetUnits();
      if (revealedGraphemes >= units.length) {
        return { visibleText: targetText, done: true };
      }
      const backlog = units.length - revealedGraphemes;
      const adaptiveCps = Math.min(maxCps, Math.max(minCps, backlog * 8));
      const advanceCount = Math.max(1, Math.floor((adaptiveCps * Math.max(1, elapsedMs)) / 1000));
      revealedGraphemes = Math.min(units.length, revealedGraphemes + advanceCount);
      return {
        visibleText: units.slice(0, revealedGraphemes).join(''),
        done: revealedGraphemes >= units.length,
      };
    },
    flushAll(): string {
      revealedGraphemes = getTargetUnits().length;
      return targetText;
    },
  };
}

export {
  stabilizeStreamingMathAndTables,
  hasPendingStreamingStabilization,
  type StreamingMarkdownStabilizeOptions,
} from './markdown-stream-stabilizer.js';
