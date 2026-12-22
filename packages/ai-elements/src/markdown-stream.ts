/**
 * 流式 Markdown 增量分段缓存、未闭合语法即时补全与货币金额公式误判防护引擎。
 *
 * 在不修改受哈希锁定的底层渲染器源码前提下，为 `<Response>` 提供：
 * 1. 正文美元金额（如 `$19.99 to $49.99`）转义保护，避免单美元定界符误触发 LaTeX 数学模式；
 * 2. 流式输出阶段的未闭合代码块、行内反引号、粗体/删除线、Markdown 链接及表格分隔行自动补全；
 * 3. 按一级至三级标题对已完成段落做增量分段记忆（Incremental Section Memoization），仅重处理正在增长的末尾段落。
 */

export interface StreamingMarkdownPreprocessOptions {
  readonly streaming?: boolean;
  readonly escapeHtml?: boolean;
  readonly protectCurrencyMath?: boolean;
  readonly completeIncompleteSyntax?: boolean;
  readonly incremental?: boolean;
}

export interface IncrementalMarkdownSplit {
  readonly frozenSections: readonly string[];
  readonly activeTail: string;
}

function escapeLineHtmlTags(line: string): string {
  return line.replace(/<\/?[A-Za-z][A-Za-z0-9:-]*(?:\s[^<>]*?)?\/?\s*>/gu, (tag) =>
    tag.replaceAll('<', '&lt;').replaceAll('>', '&gt;'),
  );
}

/**
 * 在非代码区保护字面量货币符号、电子表格单元格引用（如 `$A$1`、`$x$2`）及不满足 Pandoc 定界规则的孤立单 `$`：
 * 1. 货币格式（`$19.99`、`$-42.50`、`$1,200`、`$50k`）；
 * 2. 电子表格绝对引用（`$A$1`、`Sheet1!$B$12`）与紧跟数字的闭合 `$`（`$x$2`）；
 * 3. 违反 Pandoc 紧邻规则的空格包裹单美元对（如 `$ 19.99 and $ 49.99`），同时完整保留 `$$...$$` 块级公式与合法的 `$x + 1$` 内联数学公式。
 */
export function protectCurrencyDollarAmounts(line: string): string {
  if (!line.includes('$')) return line;
  const segments = line.split(/(`+[^`]*`+|\$\$[^$]*\$\$)/gu);
  return segments
    .map((segment, idx) => {
      if (idx % 2 === 1) return segment;
      const guarded = segment
        // 1. Spreadsheet absolute refs & Pandoc closing-digit rule ($A$1, $AA$12, $x$2)
        .replace(/(?<!\\|\$)\$([A-Za-z][A-Za-z0-9_]{0,7})\$(?=\d+)/gu, '\\$$$1\\$')
        // 2. Pandoc rule: closing `$` immediately followed by a digit on multi-token spans (`$a + b$2`)
        .replace(/(?<!\\|\$)\$([^\s$][^$]*?[^\s$\\])\$(?=\d)/gu, '\\$$$1\\$')
        // 3. Standard & signed currency amounts ($19.99, $-42.50, $1,200k)
        .replace(
          /(?<!\\|\$)\$(?=-?\d[\d,]*(?:\.\d+)?(?:\s*[kKmMbB%])?(?:[^\w$]|$))/gu,
          '\\$',
        )
        // 4. Pandoc rule: opening `$` followed immediately by whitespace + digit (`$ 10`) is never inline math
        .replace(/(?<!\\|\$)\$(?=\s+\d)/gu, '\\$');

      return guarded;
    })
    .join('');
}

function completeInlineTokens(line: string): string {
  let out = line;

  // 统计未转义的单反引号（排除三反引号围栏行）
  let inCode = false;
  let i = 0;
  while (i < out.length) {
    if (out.charAt(i) === '\\') {
      i += 2;
      continue;
    }
    if (out.charAt(i) === '`') {
      inCode = !inCode;
    }
    i += 1;
  }
  if (inCode) {
    return `${out}\``;
  }

  // 补全末尾未闭合的 Markdown 链接：`[label](https://...` 或 `[label`
  const openLinkUrl = /\[([^\]\n]+)\]\(([^)\s\n]*)$/u.exec(out);
  if (openLinkUrl) {
    out = `${out})`;
  } else if (/\[([^\]\n]+)$/u.test(out) && !/!\[[^\]\n]*$/u.test(out)) {
    out = `${out}]`;
  }

  // 补全非代码区偶数配对的 `**` 粗体与 `~~` 删除线
  const nonCode = out.replace(/`+[^`]*`+/gu, '');
  const boldCount = (nonCode.match(/\*\*/gu) ?? []).length;
  if (boldCount % 2 === 1) {
    out = `${out}**`;
  }
  const strikeCount = (nonCode.match(/~~/gu) ?? []).length;
  if (strikeCount % 2 === 1) {
    out = `${out}~~`;
  }

  return out;
}

/**
 * 在流式传输未结束时，自动闭合尚未完成的围栏代码块、表格头部分隔行与末尾行内标记。
 */
export function completeIncompleteStreamingMarkdown(markdown: string): string {
  if (!markdown) return '';
  const lines = markdown.split('\n');
  let activeFenceMarker: string | null = null;

  for (const line of lines) {
    const fenceMatch = /^\s{0,3}(`{3,}|~{3,})/u.exec(line);
    if (fenceMatch?.[1]) {
      const marker = fenceMatch[1];
      const char = marker.charAt(0);
      if (activeFenceMarker === null) {
        activeFenceMarker = marker;
      } else if (activeFenceMarker.charAt(0) === char && marker.length >= activeFenceMarker.length) {
        activeFenceMarker = null;
      }
    }
  }

  if (activeFenceMarker !== null) {
    return `${markdown}\n${activeFenceMarker}`;
  }

  const lastIdx = lines.length - 1;
  if (lastIdx < 0) return markdown;
  const lastLine = lines[lastIdx] ?? '';

  // GFM 表格首行刚流式到达、但分隔行尚未输出完毕时，自动补齐占位分隔行避免表格抖动退化为纯文本
  if (lastLine.trim().startsWith('|') && !/^\s*\|[\s:-]+\|?\s*$/u.test(lastLine)) {
    const prevLine = lastIdx > 0 ? (lines[lastIdx - 1] ?? '') : '';
    const prevIsTable = prevLine.trim().startsWith('|');
    if (!prevIsTable) {
      const pipeCount = (lastLine.match(/\|/gu) ?? []).length;
      const colCount = Math.max(1, lastLine.trim().endsWith('|') ? pipeCount - 1 : pipeCount);
      const closedHeader = lastLine.trim().endsWith('|') ? lastLine : `${lastLine} |`;
      const separator = `| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`;
      const updated = [...lines.slice(0, lastIdx), closedHeader, separator];
      return updated.join('\n');
    }
  }

  // 正在输入表格分隔行（例如 `| --- | --`）时补齐闭合
  if (/^\s*\|[\s:-]*$/u.test(lastLine) && lastIdx > 0 && (lines[lastIdx - 1] ?? '').trim().startsWith('|')) {
    const headerLine = (lines[lastIdx - 1] ?? '').trim();
    const pipeCount = (headerLine.match(/\|/gu) ?? []).length;
    const colCount = Math.max(1, headerLine.endsWith('|') ? pipeCount - 1 : pipeCount);
    const separator = `| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`;
    return [...lines.slice(0, lastIdx), separator].join('\n');
  }

  const completedLast = completeInlineTokens(lastLine);
  if (completedLast === lastLine) return markdown;
  return [...lines.slice(0, lastIdx), completedLast].join('\n');
}

/**
 * 将长篇 Markdown 按围栏代码块之外的 `#`~`###` 标题切分为已冻结前置章节与活跃末尾章节，
 * 以便流式增量更新时复用已冻结章节的预处理结果。
 */
export function splitIncrementalMarkdownSections(markdown: string): IncrementalMarkdownSplit {
  if (!markdown) return { frozenSections: [], activeTail: '' };
  const lines = markdown.split('\n');
  const sections: string[] = [];
  let current: string[] = [];
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;

  for (const line of lines) {
    const fenceMatch = /^\s{0,3}(`{3,}|~{3,})/u.exec(line);
    if (fenceMatch?.[1]) {
      const marker = fenceMatch[1];
      const ch = marker.charAt(0);
      if (!inFence) {
        inFence = true;
        fenceChar = ch;
        fenceLen = marker.length;
        current.push(line);
      } else if (ch === fenceChar && marker.length >= fenceLen) {
        inFence = false;
        current.push(line);
        sections.push(current.join('\n'));
        current = [];
      } else {
        current.push(line);
      }
      continue;
    }

    if (!inFence && /^#{1,3}\s+\S/u.test(line) && current.length > 0) {
      sections.push(current.join('\n'));
      current = [line];
      continue;
    }
    current.push(line);
  }

  const activeTail = current.join('\n');
  return {
    frozenSections: sections,
    activeTail,
  };
}

function transformStaticSection(
  section: string,
  escapeHtml: boolean,
  protectCurrencyMath: boolean,
): string {
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;
  return section
    .split('\n')
    .map((line) => {
      const fenceMatch = /^\s{0,3}(`{3,}|~{3,})/u.exec(line);
      if (fenceMatch?.[1]) {
        const marker = fenceMatch[1];
        const ch = marker.charAt(0);
        if (!inFence) {
          inFence = true;
          fenceChar = ch;
          fenceLen = marker.length;
        } else if (ch === fenceChar && marker.length >= fenceLen) {
          inFence = false;
        }
        return line;
      }
      if (inFence) return line;
      let processed = escapeHtml ? escapeLineHtmlTags(line) : line;
      if (protectCurrencyMath) {
        processed = protectCurrencyDollarAmounts(processed);
      }
      return processed;
    })
    .join('\n');
}

export interface IncrementalMarkdownProcessor {
  process(markdown: string, options?: StreamingMarkdownPreprocessOptions): string;
  clearCache(): void;
  cacheSize(): number;
}

export function createIncrementalMarkdownProcessor(maxCachedSections = 128): IncrementalMarkdownProcessor {
  const sectionCache = new Map<string, string>();

  function memoizeSection(raw: string, escapeHtml: boolean, protectCurrency: boolean): string {
    const cacheKey = `${escapeHtml ? '1' : '0'}:${protectCurrency ? '1' : '0'}:${raw}`;
    const hit = sectionCache.get(cacheKey);
    if (hit !== undefined) return hit;
    const computed = transformStaticSection(raw, escapeHtml, protectCurrency);
    if (sectionCache.size >= maxCachedSections) {
      const oldest = sectionCache.keys().next().value;
      if (oldest !== undefined) sectionCache.delete(oldest);
    }
    sectionCache.set(cacheKey, computed);
    return computed;
  }

  return {
    process(markdown: string, options: StreamingMarkdownPreprocessOptions = {}): string {
      if (!markdown) return '';
      const streaming = options.streaming === true;
      const escapeHtml = options.escapeHtml ?? true;
      const protectCurrency = options.protectCurrencyMath ?? true;
      const completeSyntax = options.completeIncompleteSyntax ?? streaming;
      const incremental = options.incremental ?? true;

      if (!incremental) {
        const base = transformStaticSection(markdown, escapeHtml, protectCurrency);
        return streaming && completeSyntax ? completeIncompleteStreamingMarkdown(base) : base;
      }

      const { frozenSections, activeTail } = splitIncrementalMarkdownSections(markdown);
      const renderedFrozen = frozenSections.map((sec) => memoizeSection(sec, escapeHtml, protectCurrency));
      let renderedTail = transformStaticSection(activeTail, escapeHtml, protectCurrency);
      if (streaming && completeSyntax) {
        renderedTail = completeIncompleteStreamingMarkdown(renderedTail);
      }
      return [...renderedFrozen, renderedTail].filter((part) => part.length > 0).join('\n');
    },
    clearCache() {
      sectionCache.clear();
    },
    cacheSize() {
      return sectionCache.size;
    },
  };
}

export {
  createGraphemeTypewriterController,
  createIncrementalHeadingMarkdownCache,
  escapeUntrustedMarkdownHtml,
  extractIncompleteMarkdownSkeletons,
  segmentGraphemeSafeUnits,
  splitMarkdownAtSafeAtxHeadings,
  type GraphemeTypewriterOptions,
  type IncompleteMarkdownSkeleton,
  type IncompleteMarkdownSkeletonKind,
  type IncrementalHeadingMarkdownOptions,
  type IncrementalHeadingMarkdownSnapshot,
  type MarkdownIncrementalSection,
} from './markdown-incremental-engine.js';
export { stabilizeStreamingMathAndTables, hasPendingStreamingStabilization, type StreamingMarkdownStabilizeOptions } from './markdown-stream-stabilizer.js';
