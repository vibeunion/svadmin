/**
 * `@svadmin/mcp/governance`
 *
 * 基于 `acorn` AST 与多行 Svelte 模板词法分析器的纯内存架构治理引擎。
 * MCP 工具 `svadmin_verifyGovernance` 与 `scripts/check-vibe-governance.ts` 共享同一规则实现。
 */
import {
  analyzeJsWithAcorn,
  type ExtractedComment,
  type NonSemanticClickTagHit,
  type UnmanagedNetworkCallHit,
} from './governance-ast';

export type GovernanceRuleId =
  | 'no-unmanaged-fetch'
  | 'escape-hatch-discipline'
  | 'agent-control-semantics';

export interface GovernanceSource {
  /** Path used in reports and error messages */
  path: string;
  /** Full source text of the file */
  content: string;
}

export interface GovernanceViolation {
  file: string;
  line: number;
  rule: GovernanceRuleId;
  message: string;
  remediation: string;
}

export interface VibeGovernanceReport {
  passed: boolean;
  totalFilesScanned: number;
  rulesChecked: GovernanceRuleId[];
  violations: GovernanceViolation[];
  summary: string;
}

export interface VibeGovernanceOptions {
  /**
   * Strict mode: a `@vibe-escape` annotation only suppresses a violation when it
   * carries a non-empty reason. Non-strict mode honours any annotation but still
   * reports annotations that are missing a reason.
   */
  strict?: boolean;
  /**
   * Opt-in agent operability scan verifying interactive elements expose semantic
   * button/role/label metadata so browser agents do not hit unlabeled div clicks.
   */
  checkAgentSemantics?: boolean;
}

const ESCAPE_MARKER = /@vibe-escape\b/u;
const ESCAPE_REASON_CAPTURE = /@vibe-escape\s*:\s*([^\r\n]*)/u;
const INTERACTIVE_ROLES = new Set([
  'button',
  'link',
  'menuitem',
  'tab',
  'option',
  'switch',
  'checkbox',
]);

function countNewlines(text: string, start: number, end: number): number {
  let count = 0;
  for (let i = start; i < end && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) count += 1;
  }
  return count;
}

function padToLineOffset(slice: string, targetStartLine: number): string {
  return targetStartLine > 1 ? `${'\n'.repeat(targetStartLine - 1)}${slice}` : slice;
}

function hasNonEmptyEscapeReason(commentText: string): boolean {
  const match = ESCAPE_REASON_CAPTURE.exec(commentText);
  if (!match) return false;
  const cleaned = (match[1] ?? '').replace(/(?:-->|\*\/)\s*$/u, '').trim();
  return cleaned.length > 0;
}

function findMatchingJsBrace(source: string, openBraceIdx: number): number {
  let depth = 0;
  let quote: '"' | "'" | '`' | null = null;
  for (let i = openBraceIdx; i < source.length; i += 1) {
    const ch = source.charAt(i);
    if (quote) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      i += 1;
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return source.length - 1;
}

function extractSvelteMustacheJs(innerRaw: string): string | null {
  const trimmedLeading = innerRaw.trimStart();
  const leadPad = ' '.repeat(innerRaw.length - trimmedLeading.length);
  if (!trimmedLeading || trimmedLeading.startsWith('/') && !trimmedLeading.startsWith('//') && !trimmedLeading.startsWith('/*')) {
    return null;
  }
  if (/^:(?:else\b(?!\s+if\b)|catch\b|then\b)/u.test(trimmedLeading)) {
    return null;
  }
  const replacePrefix = (pattern: RegExp, replacement = ''): string | null => {
    const m = pattern.exec(trimmedLeading);
    if (!m) return null;
    const prefixSpaces = ' '.repeat(m[0].length - replacement.length);
    return `${leadPad}${replacement}${prefixSpaces}${trimmedLeading.slice(m[0].length)}`;
  };

  if (trimmedLeading.startsWith('#snippet')) {
    const m = /^#snippet\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/u.exec(trimmedLeading);
    if (!m) return null;
    return `${leadPad}function ${m[1]}(${trimmedLeading.slice(m[0].length)} {}`;
  }
  if (trimmedLeading.startsWith('#each')) {
    const body = replacePrefix(/^#each\s+/u);
    if (body === null) return null;
    const asIdx = body.search(/\s+as\s+/u);
    return asIdx >= 0 ? body.slice(0, asIdx) : body;
  }
  if (trimmedLeading.startsWith('#await')) {
    const body = replacePrefix(/^#await\s+/u);
    if (body === null) return null;
    const thenIdx = body.search(/\s+(?:then|catch)\s+/u);
    return thenIdx >= 0 ? body.slice(0, thenIdx) : body;
  }
  for (const pat of [
    /^#if\s+/u,
    /^:else\s+if\s+/u,
    /^#key\s+/u,
    /^@html\s+/u,
    /^@render\s+/u,
    /^@debug\s+/u,
  ]) {
    const hit = replacePrefix(pat);
    if (hit !== null) return hit;
  }
  if (trimmedLeading.startsWith('@const')) {
    const hit = replacePrefix(/^@const\s+/u, 'const ');
    return hit;
  }
  if (trimmedLeading.startsWith('#') || trimmedLeading.startsWith(':') || trimmedLeading.startsWith('@')) {
    return null;
  }
  return `(${innerRaw})`;
}

interface ParsedCommentSpan {
  readonly comment: ExtractedComment;
  readonly endLineIsCommentOnly: boolean;
}

function buildBlankedCommentLines(content: string): string[] {
  // 将所有 `<!-- ... -->`、`/* ... */` 与 `// ...` 注释体替换为空格（保留字符串字面量与换行），用于判定注释所在行是否含其他代码或标签
  const chars = Array.from(content);
  const len = content.length;
  let quote: '"' | "'" | '`' | null = null;
  for (let i = 0; i < len; i += 1) {
    const ch = content.charAt(i);
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }
    if (content.startsWith('<!--', i)) {
      const end = content.indexOf('-->', i + 4);
      const stop = end === -1 ? len : end + 3;
      for (let k = i; k < stop; k += 1) {
        if (chars[k] !== '\n' && chars[k] !== '\r') chars[k] = ' ';
      }
      i = stop - 1;
      continue;
    }
    if (ch === '/' && content[i + 1] === '*') {
      const end = content.indexOf('*/', i + 2);
      const stop = end === -1 ? len : end + 2;
      for (let k = i; k < stop; k += 1) {
        if (chars[k] !== '\n' && chars[k] !== '\r') chars[k] = ' ';
      }
      i = stop - 1;
      continue;
    }
    if (ch === '/' && content[i + 1] === '/') {
      let stop = i + 2;
      while (stop < len && content[stop] !== '\n') stop += 1;
      for (let k = i; k < stop; k += 1) {
        if (chars[k] !== '\r') chars[k] = ' ';
      }
      i = stop - 1;
    }
  }
  return chars.join('').split(/\r?\n/u);
}

interface FileScanArtifacts {
  readonly calls: UnmanagedNetworkCallHit[];
  readonly nonSemanticClicks: NonSemanticClickTagHit[];
  readonly comments: ParsedCommentSpan[];
}

function scanSvelteOrTsFile(content: string, isSvelteFile: boolean): FileScanArtifacts {
  const calls: UnmanagedNetworkCallHit[] = [];
  const nonSemanticClicks: NonSemanticClickTagHit[] = [];
  const rawComments: ExtractedComment[] = [];
  const blankedLines = buildBlankedCommentLines(content);

  const recordComments = (items: readonly ExtractedComment[]): void => {
    for (const c of items) rawComments.push(c);
  };

  if (!isSvelteFile) {
    const analyzed = analyzeJsWithAcorn(content, 0);
    calls.push(...analyzed.calls);
    recordComments(analyzed.comments);
  } else {
    // 若整个 `.svelte` 输入本身是无标签的纯 JS 测试片段，直接用 `acorn` 解析
    if (!content.includes('<')) {
      const analyzed = analyzeJsWithAcorn(content, 0);
      calls.push(...analyzed.calls);
      recordComments(analyzed.comments);
    } else {
      const len = content.length;
      let pos = 0;
      let line = 1;
      let rawTextStart = 0;
      let rawTextStartLine = 1;

      const flushRawTextAsJsIfValid = (endPos: number): void => {
        if (endPos <= rawTextStart) return;
        const chunk = content.slice(rawTextStart, endPos);
        if (chunk.trim().length > 0 && /[A-Za-z_$(/*]/u.test(chunk)) {
          const analyzed = analyzeJsWithAcorn(padToLineOffset(chunk, rawTextStartLine), 0);
          if (analyzed.parsed) {
            calls.push(...analyzed.calls);
            recordComments(analyzed.comments);
          }
        }
      };

      while (pos < len) {
        // 1. HTML 注释 `<!-- ... -->`（支持跨行，内部一切标签与代码均不触发告警）
        if (content.startsWith('<!--', pos)) {
          flushRawTextAsJsIfValid(pos);
          const startLine = line;
          const closeIdx = content.indexOf('-->', pos + 4);
          const endIdx = closeIdx === -1 ? len : closeIdx + 3;
          const commentBody = content.slice(pos + 4, closeIdx === -1 ? len : closeIdx);
          line += countNewlines(content, pos, endIdx);
          rawComments.push({ text: commentBody, startLine, endLine: line });
          pos = endIdx;
          rawTextStart = pos;
          rawTextStartLine = line;
          continue;
        }

        // 2. `<script ...>...</script>` 与 `<style ...>...</style>`
        const blockTagMatch = /^<(script|style)\b/iu.exec(content.slice(pos));
        if (blockTagMatch?.[1]) {
          flushRawTextAsJsIfValid(pos);
          const kind = blockTagMatch[1].toLowerCase();
          let openEnd = pos + blockTagMatch[0].length;
          let quote: '"' | "'" | null = null;
          while (openEnd < len) {
            const c = content.charAt(openEnd);
            if (quote) {
              if (c === quote) quote = null;
            } else if (c === '"' || c === "'") {
              quote = c;
            } else if (c === '>') {
              openEnd += 1;
              break;
            }
            openEnd += 1;
          }
          line += countNewlines(content, pos, openEnd);
          const bodyStart = openEnd;
          const bodyStartLine = line;
          const closeRe = new RegExp(`</${kind}\\s*>`, 'iu');
          const closeMatch = closeRe.exec(content.slice(bodyStart));
          const bodyEnd = closeMatch ? bodyStart + (closeMatch.index ?? 0) : len;
          const afterClose = closeMatch ? bodyEnd + closeMatch[0].length : len;

          if (kind === 'script') {
            const scriptBody = content.slice(bodyStart, bodyEnd);
            const analyzed = analyzeJsWithAcorn(padToLineOffset(scriptBody, bodyStartLine), 0);
            calls.push(...analyzed.calls);
            recordComments(analyzed.comments);
          }

          line += countNewlines(content, bodyStart, afterClose);
          pos = afterClose;
          rawTextStart = pos;
          rawTextStartLine = line;
          continue;
        }

        // 3. Svelte 模板花括号表达式 `{...}`（包括 `{#snippet}`、`{#if}`、`{@const}` 等）
        if (content.charAt(pos) === '{') {
          flushRawTextAsJsIfValid(pos);
          const exprStartLine = line;
          const closeBrace = findMatchingJsBrace(content, pos);
          const inner = content.slice(pos + 1, closeBrace);
          const jsCandidate = extractSvelteMustacheJs(inner);
          if (jsCandidate !== null) {
            const analyzed = analyzeJsWithAcorn(padToLineOffset(jsCandidate, exprStartLine), 0);
            calls.push(...analyzed.calls);
            recordComments(analyzed.comments);
          }
          line += countNewlines(content, pos, closeBrace + 1);
          pos = closeBrace + 1;
          rawTextStart = pos;
          rawTextStartLine = line;
          continue;
        }

        // 4. HTML / 组件闭合标签 `</tag>`
        if (content.startsWith('</', pos) && /[A-Za-z]/u.test(content.charAt(pos + 2))) {
          flushRawTextAsJsIfValid(pos);
          const closeGt = content.indexOf('>', pos + 2);
          const nextPos = closeGt === -1 ? len : closeGt + 1;
          line += countNewlines(content, pos, nextPos);
          pos = nextPos;
          rawTextStart = pos;
          rawTextStartLine = line;
          continue;
        }

        // 5. 多行开始标签 `<tagName ... >`（捕获跨行 `<div\n class="..."\n onclick={...}\n>`）
        if (content.charAt(pos) === '<' && /[A-Za-z]/u.test(content.charAt(pos + 1))) {
          flushRawTextAsJsIfValid(pos);
          const tagStartLine = line;
          let cur = pos + 1;
          while (cur < len && /[A-Za-z0-9:_-]/u.test(content.charAt(cur))) cur += 1;
          const tagName = content.slice(pos + 1, cur);

          let hasClickAttr = false;
          let hasSemanticInteractiveAttr = false;

          while (cur < len) {
            // 跳过标签内空白并统计跨行
            while (cur < len && /\s/u.test(content.charAt(cur))) {
              if (content.charCodeAt(cur) === 10) line += 1;
              cur += 1;
            }
            if (cur >= len) break;
            if (content.charAt(cur) === '>') {
              cur += 1;
              break;
            }
            if (content.startsWith('/>', cur)) {
              cur += 2;
              break;
            }
            // Svelte 展开或简写属性 `{...props}` / `{onclick}`
            if (content.charAt(cur) === '{') {
              const attrExprLine = line;
              const closeBrace = findMatchingJsBrace(content, cur);
              const inner = content.slice(cur + 1, closeBrace);
              if (inner.trim() === 'onclick') hasClickAttr = true;
              const analyzed = analyzeJsWithAcorn(
                padToLineOffset(`(${inner.trim().startsWith('...') ? `{${inner}}` : inner})`, attrExprLine),
                0,
              );
              calls.push(...analyzed.calls);
              recordComments(analyzed.comments);
              line += countNewlines(content, cur, closeBrace + 1);
              cur = closeBrace + 1;
              continue;
            }

            // 读取属性名
            const attrStart = cur;
            while (cur < len && !/[\s=/>{]/u.test(content.charAt(cur))) cur += 1;
            const attrName = content.slice(attrStart, cur);
            if (attrName === 'onclick' || attrName === 'on:click') {
              hasClickAttr = true;
            }
            if (attrName === 'tabindex') {
              hasSemanticInteractiveAttr = true;
            }

            while (cur < len && (content.charAt(cur) === ' ' || content.charAt(cur) === '\t')) cur += 1;
            if (content.charAt(cur) === '=') {
              cur += 1;
              while (cur < len && /\s/u.test(content.charAt(cur))) {
                if (content.charCodeAt(cur) === 10) line += 1;
                cur += 1;
              }
              const valCh = content.charAt(cur);
              if (valCh === '"' || valCh === "'") {
                const qStart = cur + 1;
                cur += 1;
                while (cur < len && content.charAt(cur) !== valCh) {
                  if (content.charCodeAt(cur) === 10) line += 1;
                  cur += 1;
                }
                const staticVal = content.slice(qStart, cur).trim();
                if (attrName === 'role' && INTERACTIVE_ROLES.has(staticVal)) {
                  hasSemanticInteractiveAttr = true;
                }
                if (cur < len) cur += 1;
              } else if (valCh === '{') {
                const exprLine = line;
                const closeBrace = findMatchingJsBrace(content, cur);
                const inner = content.slice(cur + 1, closeBrace);
                const analyzed = analyzeJsWithAcorn(padToLineOffset(`(${inner})`, exprLine), 0);
                calls.push(...analyzed.calls);
                recordComments(analyzed.comments);
                line += countNewlines(content, cur, closeBrace + 1);
                cur = closeBrace + 1;
              } else {
                const uStart = cur;
                while (cur < len && !/[\s/>]/u.test(content.charAt(cur))) cur += 1;
                const staticVal = content.slice(uStart, cur).trim();
                if (attrName === 'role' && INTERACTIVE_ROLES.has(staticVal)) {
                  hasSemanticInteractiveAttr = true;
                }
              }
            } else if (attrStart === cur) {
              cur += 1;
            }
          }

          if ((tagName === 'div' || tagName === 'span') && hasClickAttr && !hasSemanticInteractiveAttr) {
            nonSemanticClicks.push({ line: tagStartLine, tagName });
          }

          pos = cur;
          rawTextStart = pos;
          rawTextStartLine = line;
          continue;
        }

        if (content.charCodeAt(pos) === 10) line += 1;
        pos += 1;
      }

      flushRawTextAsJsIfValid(len);
    }
  }

  // 按位置去重注释并计算其结束行是否为纯注释行
  const seenCommentKeys = new Set<string>();
  const comments: ParsedCommentSpan[] = [];
  for (const comment of rawComments) {
    const key = `${comment.startLine}:${comment.endLine}:${comment.text}`;
    if (seenCommentKeys.has(key)) continue;
    seenCommentKeys.add(key);
    const endLineCode = (blankedLines[comment.endLine - 1] ?? '').trim();
    comments.push({
      comment,
      endLineIsCommentOnly: endLineCode.length === 0,
    });
  }

  return { calls, nonSemanticClicks, comments };
}

/**
 * Scans in-memory sources for architectural violations.
 *
 * Rules:
 * 1. `no-unmanaged-fetch` — view code must not call `fetch()` / `window.fetch()` /
 *    `globalThis.fetch()` / `self.fetch()` / `axios` directly unless the specific
 *    statement (same line or immediately preceding comment-only line) carries
 *    `// @vibe-escape: <reason>`.
 * 2. `escape-hatch-discipline` — every `@vibe-escape` marker must carry a reason.
 * 3. `agent-control-semantics` (opt-in) — clickable `<div>`/`<span>` elements
 *    (including multiline opening tags) must declare an explicit interactive `role`
 *    or `tabindex`, or become `<button>`.
 */
export function scanVibeGovernance(
  sources: GovernanceSource[],
  options: VibeGovernanceOptions = {},
): VibeGovernanceReport {
  const strict = options.strict ?? false;
  const checkAgentSemantics = options.checkAgentSemantics ?? false;
  const violations: GovernanceViolation[] = [];

  for (const source of sources) {
    const lines = source.content.split(/\r?\n/u);
    const isSvelteFile = source.path.endsWith('.svelte');
    const { calls, nonSemanticClicks, comments } = scanSvelteOrTsFile(source.content, isSvelteFile);

    const suppressedLines = new Set<number>();
    const fileViolations: GovernanceViolation[] = [];

    for (const { comment, endLineIsCommentOnly } of comments) {
      const markerMatch = ESCAPE_MARKER.exec(comment.text);
      if (!markerMatch) continue;
      const offsetLines = comment.text.slice(0, markerMatch.index).split(/\r?\n/u).length - 1;
      const markerLine = comment.startLine + offsetLines;
      const hasReason = hasNonEmptyEscapeReason(comment.text);

      if (!hasReason) {
        const lineText = (lines[markerLine - 1] ?? '').trim();
        fileViolations.push({
          file: source.path,
          line: markerLine,
          rule: 'escape-hatch-discipline',
          message: `Escape hatch annotation is missing a reason: "${lineText}"`,
          remediation: 'Use "// @vibe-escape: <reason>" on or immediately above the bypassed statement.',
        });
      }

      if (!strict || hasReason) {
        for (let ln = comment.startLine; ln <= comment.endLine; ln += 1) {
          suppressedLines.add(ln);
        }
        // 仅当注释结束行不含任何可执行代码/标签时，才允许豁免紧邻的下一行（空白行不会继续向下传递豁免）
        if (endLineIsCommentOnly) {
          suppressedLines.add(comment.endLine + 1);
        }
      }
    }

    const reportedFetchLines = new Set<number>();
    for (const hit of calls) {
      if (suppressedLines.has(hit.line) || reportedFetchLines.has(hit.line)) continue;
      reportedFetchLines.add(hit.line);
      const lineText = (lines[hit.line - 1] ?? '').trim();
      fileViolations.push({
        file: source.path,
        line: hit.line,
        rule: 'no-unmanaged-fetch',
        message: `Direct unmanaged network call detected: "${lineText}"`,
        remediation:
          'Use DataProvider hooks from @svadmin/core (useList, useOne, useCreate, useUpdate, useCustom) or place "// @vibe-escape: <reason>" directly above this statement.',
      });
    }

    if (checkAgentSemantics && isSvelteFile) {
      const reportedClickLines = new Set<number>();
      for (const hit of nonSemanticClicks) {
        if (suppressedLines.has(hit.line) || reportedClickLines.has(hit.line)) continue;
        reportedClickLines.add(hit.line);
        const lineText = (lines[hit.line - 1] ?? '').trim();
        fileViolations.push({
          file: source.path,
          line: hit.line,
          rule: 'agent-control-semantics',
          message: `Non-semantic clickable container hides action from browser A11y tree: "${lineText}"`,
          remediation:
            'Replace clickable <div>/<span> with <button type="button"> (or @svadmin/ui Button), or declare role="button", tabindex="0", and keyboard handlers.',
        });
      }
    }

    fileViolations.sort((a, b) => a.line - b.line);
    violations.push(...fileViolations);
  }

  const rulesChecked: GovernanceRuleId[] = checkAgentSemantics
    ? ['no-unmanaged-fetch', 'escape-hatch-discipline', 'agent-control-semantics']
    : ['no-unmanaged-fetch', 'escape-hatch-discipline'];
  const passed = violations.length === 0;
  return {
    passed,
    totalFilesScanned: sources.length,
    rulesChecked,
    violations,
    summary: passed
      ? `Vibe Governance passed! Scanned ${sources.length} files with zero architectural violations.`
      : `Vibe Governance failed with ${violations.length} violation(s) across ${sources.length} scanned files.`,
  };
}

/** Dedicated helper running full Vibe + Agent operability semantics checks. */
export function scanAgentReadiness(
  sources: GovernanceSource[],
  options: Omit<VibeGovernanceOptions, 'checkAgentSemantics'> = {},
): VibeGovernanceReport {
  return scanVibeGovernance(sources, { ...options, checkAgentSemantics: true });
}
