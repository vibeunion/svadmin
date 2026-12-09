/**
 * 微应用 CSS 词法级作用域隔离器。
 * 跳过 CSS 字符串（`'...'` / `"..."`）、注释（`/* ... *\/`）与 `url(...)`，
 * 避免其中的 `{`、`}`、`;` 破坏样式块边界识别。
 */

function readQuotedSegment(source: string, start: number): number {
  const quote = source[start];
  let i = start + 1;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === quote) {
      return i + 1;
    }
    i += 1;
  }
  return source.length;
}

function readCommentSegment(source: string, start: number): number {
  const end = source.indexOf('*/', start + 2);
  return end === -1 ? source.length : end + 2;
}

function readUrlSegment(source: string, start: number): number {
  let i = start + 4; // 跳过 "url("
  while (i < source.length) {
    const ch = source[i];
    if (ch === '"' || ch === "'") {
      i = readQuotedSegment(source, i);
      continue;
    }
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === ')') {
      return i + 1;
    }
    i += 1;
  }
  return source.length;
}

function stripCssCommentsPreservingStrings(css: string): string {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const ch = css[i];
    if (ch === '"' || ch === "'") {
      const next = readQuotedSegment(css, i);
      out += css.slice(i, next);
      i = next;
      continue;
    }
    if (ch === '/' && css[i + 1] === '*') {
      i = readCommentSegment(css, i);
      continue;
    }
    if (
      (ch === 'u' || ch === 'U')
      && css.slice(i, i + 4).toLowerCase() === 'url('
    ) {
      const next = readUrlSegment(css, i);
      out += css.slice(i, next);
      i = next;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function findNextTopToken(css: string, start: number): { index: number; token: '{' | ';' } | null {
  let i = start;
  while (i < css.length) {
    const ch = css[i];
    if (ch === '"' || ch === "'") {
      i = readQuotedSegment(css, i);
      continue;
    }
    if (ch === '/' && css[i + 1] === '*') {
      i = readCommentSegment(css, i);
      continue;
    }
    if ((ch === 'u' || ch === 'U') && css.slice(i, i + 4).toLowerCase() === 'url(') {
      i = readUrlSegment(css, i);
      continue;
    }
    if (ch === '{' || ch === ';') {
      return { index: i, token: ch };
    }
    i += 1;
  }
  return null;
}

function findMatchingCloseBrace(css: string, openBraceIndex: number): number {
  let depth = 1;
  let i = openBraceIndex + 1;
  while (i < css.length && depth > 0) {
    const ch = css[i];
    if (ch === '"' || ch === "'") {
      i = readQuotedSegment(css, i);
      continue;
    }
    if (ch === '/' && css[i + 1] === '*') {
      i = readCommentSegment(css, i);
      continue;
    }
    if ((ch === 'u' || ch === 'U') && css.slice(i, i + 4).toLowerCase() === 'url(') {
      i = readUrlSegment(css, i);
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    i += 1;
  }
  return i;
}

function splitTopLevelSelectors(selectorList: string): string[] {
  const parts: string[] = [];
  let current = '';
  let parenDepth = 0;
  let bracketDepth = 0;
  let i = 0;

  while (i < selectorList.length) {
    const ch = selectorList[i] ?? '';
    if (ch === '"' || ch === "'") {
      const next = readQuotedSegment(selectorList, i);
      current += selectorList.slice(i, next);
      i = next;
      continue;
    }
    if (ch === '(') parenDepth += 1;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === '[') bracketDepth += 1;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);

    if (ch === ',' && parenDepth === 0 && bracketDepth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
    i += 1;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function scopeSingleSelector(selector: string, scopeSelector: string): string {
  const trimmed = selector.trim();
  if (!trimmed) return trimmed;
  if (
    trimmed === scopeSelector
    || trimmed.startsWith(`${scopeSelector} `)
    || trimmed.startsWith(`${scopeSelector}.`)
    || trimmed.startsWith(`${scopeSelector}:`)
    || trimmed.startsWith(`${scopeSelector}>`)
  ) {
    return trimmed;
  }
  const rootReplaced = trimmed.replace(/^(?::root|html|body)(?=$|[\s.:#>+~[])/i, scopeSelector);
  if (rootReplaced !== trimmed) {
    return rootReplaced;
  }
  return `${scopeSelector} ${trimmed}`;
}

/** Rewrite CSS selectors so rules are scoped beneath `scopeSelector` using a quote/comment-aware lexer. */
export function scopeCss(css: string, scopeSelector: string): string {
  const scope = scopeSelector.trim();
  if (!scope || !css.trim()) return css;

  const cleaned = stripCssCommentsPreservingStrings(css);
  let out = '';
  let cursor = 0;
  const len = cleaned.length;

  while (cursor < len) {
    while (cursor < len && /\s/.test(cleaned[cursor] ?? '')) {
      out += cleaned[cursor];
      cursor += 1;
    }
    if (cursor >= len) break;

    const nextTok = findNextTopToken(cleaned, cursor);
    if (!nextTok) {
      out += cleaned.slice(cursor);
      break;
    }
    if (nextTok.token === ';') {
      out += cleaned.slice(cursor, nextTok.index + 1);
      cursor = nextTok.index + 1;
      continue;
    }

    const openBrace = nextTok.index;
    const header = cleaned.slice(cursor, openBrace).trim();
    const scanEnd = findMatchingCloseBrace(cleaned, openBrace);
    const closeIdx = cleaned[scanEnd - 1] === '}' ? scanEnd - 1 : scanEnd;
    const blockBody = cleaned.slice(openBrace + 1, Math.max(openBrace + 1, closeIdx));
    cursor = scanEnd;

    if (header.startsWith('@')) {
      const lowerHeader = header.toLowerCase();
      if (
        lowerHeader.startsWith('@keyframes')
        || lowerHeader.startsWith('@-webkit-keyframes')
        || lowerHeader.startsWith('@font-face')
        || lowerHeader.startsWith('@property')
      ) {
        out += `${header} {${blockBody}}`;
      } else {
        out += `${header} {${scopeCss(blockBody, scope)}}`;
      }
      continue;
    }

    const scopedSelectors = splitTopLevelSelectors(header)
      .map((sel) => scopeSingleSelector(sel, scope))
      .join(', ');
    out += `${scopedSelectors} {${blockBody}}`;
  }

  return out;
}
