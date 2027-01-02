/**
 * 零依赖纯 TypeScript 微应用 CSS 作用域隔离器。
 *
 * 替代 `postcss` 与 `postcss-selector-parser`：精确处理引号字符串、转义、注释、
 * `url(...)`、CSS 原生嵌套 `&` 规则以及 `:where(body)` / `:is(html, body)` / `:root` / `html` / `body` 宿主容器改写。
 */

const UNSCOPED_AT_RULES = new Set([
  'keyframes',
  '-webkit-keyframes',
  '-moz-keyframes',
  'font-face',
  'property',
  'page',
]);

function isIdentChar(ch: string | undefined): boolean {
  if (ch === undefined || ch.length === 0) return false;
  return /[A-Za-z0-9_-]/u.test(ch);
}

function isUrlStart(css: string, i: number): boolean {
  if (i > 0 && isIdentChar(css[i - 1])) return false;
  return css.slice(i, i + 4).toLowerCase() === 'url(';
}

function skipQuoted(text: string, start: number): number {
  const quote = text[start];
  let i = start + 1;
  const n = text.length;
  while (i < n) {
    const ch = text[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === quote) {
      return i + 1;
    }
    i += 1;
  }
  return n;
}

function skipUnquotedUrl(text: string, start: number): number {
  let i = start + 4;
  const n = text.length;
  while (i < n) {
    const ch = text[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = skipQuoted(text, i);
      continue;
    }
    if (ch === ')') {
      return i + 1;
    }
    i += 1;
  }
  return n;
}

function needsCommentSeparator(prev: string | undefined, next: string | undefined): boolean {
  if (prev === undefined || next === undefined) return false;
  if (/\s/u.test(prev) || /\s/u.test(next)) return false;
  const isWord = (ch: string): boolean => /[A-Za-z0-9_-]/u.test(ch);
  const isDigit = (ch: string): boolean => ch >= '0' && ch <= '9';
  if ((isWord(prev) || prev === '#' || prev === '@') && isWord(next)) return true;
  if (isDigit(prev) && (next === '.' || next === '%')) return true;
  if (prev === '.' && isDigit(next)) return true;
  if ((prev === '+' || prev === '-') && isDigit(next)) return true;
  if (isWord(prev) && next === '(') return true;
  if (prev === '/' && next === '*') return true;
  if (prev === '*' && next === '/') return true;
  if ((prev === '~' || prev === '|' || prev === '^' || prev === '$' || prev === '*') && next === '=') return true;
  return false;
}

/** 移除引号与 `url(...)` 外部的 CSS 块注释，并在可能发生 token 粘连处保留单个空格。 */
function stripComments(css: string): string {
  let out = '';
  let i = 0;
  const n = css.length;
  while (i < n) {
    const ch = css[i];
    if (ch === '"' || ch === "'") {
      const end = skipQuoted(css, i);
      out += css.slice(i, end);
      i = end;
      continue;
    }
    if (isUrlStart(css, i)) {
      const end = skipUnquotedUrl(css, i);
      out += css.slice(i, end);
      i = end;
      continue;
    }
    if (ch === '/' && css[i + 1] === '*') {
      const close = css.indexOf('*/', i + 2);
      if (close < 0) break;
      const prev = out[out.length - 1];
      const next = css[close + 2];
      if (needsCommentSeparator(prev, next)) {
        out += ' ';
      }
      i = close + 2;
      continue;
    }
    out += ch ?? '';
    i += 1;
  }
  return out;
}

function findMatchingChar(text: string, start: number, open: string, close: string): number {
  let depth = 0;
  let i = start;
  const n = text.length;
  while (i < n) {
    const ch = text[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = skipQuoted(text, i);
      continue;
    }
    if (isUrlStart(text, i)) {
      i = skipUnquotedUrl(text, i);
      continue;
    }
    if (ch === open) {
      depth += 1;
    } else if (ch === close) {
      depth -= 1;
      if (depth === 0) return i;
    }
    i += 1;
  }
  return n;
}

/** 在不拆断括号、方括号与引号的前提下按顶层逗号拆分选择器列表。 */
function splitTopLevelCommas(input: string): string[] {
  const parts: string[] = [];
  let start = 0;
  let parenDepth = 0;
  let bracketDepth = 0;
  let i = 0;
  const n = input.length;

  while (i < n) {
    const ch = input[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = skipQuoted(input, i);
      continue;
    }
    if (ch === '(') parenDepth += 1;
    else if (ch === ')' && parenDepth > 0) parenDepth -= 1;
    else if (ch === '[') bracketDepth += 1;
    else if (ch === ']' && bracketDepth > 0) bracketDepth -= 1;
    else if (ch === ',' && parenDepth === 0 && bracketDepth === 0) {
      parts.push(input.slice(start, i));
      start = i + 1;
    }
    i += 1;
  }

  parts.push(input.slice(start));
  return parts;
}

function isCompoundBoundary(ch: string | undefined): boolean {
  return ch === undefined
    || ch === '.'
    || ch === '#'
    || ch === '['
    || ch === ':'
    || ch === ' '
    || ch === '\t'
    || ch === '\n'
    || ch === '\r'
    || ch === '>'
    || ch === '+'
    || ch === '~'
    || ch === ','
    || ch === ')';
}

/** 若复合选择器以独立 `html`、`body` 或 `:root` 根标记开头，则改写为 `scope`。 */
function rewriteCompoundRoot(compound: string, scope: string): string {
  const lower = compound.toLowerCase();
  if (lower.startsWith(':root') && isCompoundBoundary(compound[5])) {
    return `${scope}${compound.slice(5)}`;
  }
  if (lower.startsWith('html') && isCompoundBoundary(compound[4])) {
    return `${scope}${compound.slice(4)}`;
  }
  if (lower.startsWith('body') && isCompoundBoundary(compound[4])) {
    return `${scope}${compound.slice(4)}`;
  }
  return compound;
}

function isExactHtmlCompound(compound: string): boolean {
  return compound.toLowerCase() === 'html';
}

function startsWithRootToken(compound: string): boolean {
  const lower = compound.toLowerCase();
  return (lower.startsWith(':root') && isCompoundBoundary(compound[5]))
    || (lower.startsWith('html') && isCompoundBoundary(compound[4]))
    || (lower.startsWith('body') && isCompoundBoundary(compound[4]));
}

function startsWithBodyToken(compound: string): boolean {
  return compound.toLowerCase().startsWith('body') && isCompoundBoundary(compound[4]);
}

interface SelectorPart {
  readonly kind: 'compound' | 'combinator';
  readonly text: string;
}

/** 将单个顶层选择器拆分为复合选择器段与组合符（空白、`>`、`+`、`~`）。 */
function splitSelectorParts(selector: string): SelectorPart[] {
  const parts: SelectorPart[] = [];
  let i = 0;
  const n = selector.length;

  while (i < n) {
    const ch = selector[i] ?? '';
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '>' || ch === '+' || ch === '~') {
      const start = i;
      while (i < n) {
        const c = selector[i] ?? '';
        if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '>' || c === '+' || c === '~') {
          i += 1;
        } else {
          break;
        }
      }
      parts.push({ kind: 'combinator', text: selector.slice(start, i) });
      continue;
    }

    const start = i;
    while (i < n) {
      const c = selector[i] ?? '';
      if (c === '\\') {
        i += 2;
        continue;
      }
      if (c === '"' || c === "'") {
        i = skipQuoted(selector, i);
        continue;
      }
      if (c === '(') {
        const end = findMatchingChar(selector, i, '(', ')');
        i = end < n ? end + 1 : n;
        continue;
      }
      if (c === '[') {
        const end = findMatchingChar(selector, i, '[', ']');
        i = end < n ? end + 1 : n;
        continue;
      }
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '>' || c === '+' || c === '~') {
        break;
      }
      i += 1;
    }
    parts.push({ kind: 'compound', text: selector.slice(start, i) });
  }

  return parts;
}

function foldLeadingHtmlBody(
  parts: SelectorPart[],
  scope: string,
): { parts: SelectorPart[]; folded: boolean } {
  const first = parts[0];
  const second = parts[1];
  const third = parts[2];
  if (
    first?.kind === 'compound'
    && isExactHtmlCompound(first.text)
    && second?.kind === 'combinator'
    && (second.text.trim() === '' || second.text.trim() === '>')
    && third?.kind === 'compound'
    && startsWithBodyToken(third.text)
  ) {
    return {
      parts: [{ kind: 'compound', text: rewriteCompoundRoot(third.text, scope) }, ...parts.slice(3)],
      folded: true,
    };
  }
  return { parts, folded: false };
}

/** 改写 `:where(...)` / `:is(...)` 参数列表内部的根容器引用（支持递归嵌套与 `html body` 折叠）。 */
function rewriteFunctionalRoots(
  selector: string,
  scope: string,
): { result: string; rewrote: boolean } {
  let out = '';
  let rewrote = false;
  let i = 0;
  const n = selector.length;

  while (i < n) {
    const ch = selector[i];
    if (ch === '\\') {
      out += selector.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const end = skipQuoted(selector, i);
      out += selector.slice(i, end);
      i = end;
      continue;
    }
    if (ch === '[') {
      const end = findMatchingChar(selector, i, '[', ']');
      const sliceEnd = end < n ? end + 1 : n;
      out += selector.slice(i, sliceEnd);
      i = sliceEnd;
      continue;
    }
    if (ch === ':') {
      const restLower = selector.slice(i).toLowerCase();
      const fnName = restLower.startsWith(':where(')
        ? ':where('
        : restLower.startsWith(':is(')
          ? ':is('
          : null;
      if (fnName !== null) {
        const openIdx = i + fnName.length - 1;
        const closeIdx = findMatchingChar(selector, openIdx, '(', ')');
        if (closeIdx < n) {
          const inner = selector.slice(openIdx + 1, closeIdx);
          const innerArgs = splitTopLevelCommas(inner).map((arg) => {
            const leading = arg.match(/^\s*/u)?.[0] ?? '';
            const trailing = arg.match(/\s*$/u)?.[0] ?? '';
            const trimmed = arg.trim();
            if (!trimmed) return arg;
            const nested = rewriteFunctionalRoots(trimmed, scope);
            if (nested.rewrote) rewrote = true;
            const foldedResult = foldLeadingHtmlBody(splitSelectorParts(nested.result), scope);
            if (foldedResult.folded) rewrote = true;
            const parts = foldedResult.parts.map((part) => {
              if (part.kind !== 'compound') return part.text;
              const rewritten = rewriteCompoundRoot(part.text, scope);
              if (rewritten !== part.text) rewrote = true;
              return rewritten;
            });
            return `${leading}${parts.join('')}${trailing}`;
          });
          out += `${selector.slice(i, openIdx + 1)}${innerArgs.join(',')})`;
          i = closeIdx + 1;
          continue;
        }
      }
    }
    out += ch ?? '';
    i += 1;
  }

  return { result: out, rewrote };
}

function isAlreadyScoped(trimmed: string, scope: string): boolean {
  if (!trimmed.startsWith(scope)) return false;
  const next = trimmed[scope.length];
  return next === undefined || /^[\s.:>[+~]/u.test(next);
}

/**
 * 检查顶层复合选择器内的 `:where(...)` / `:is(...)`：
 * 若同一伪类内同时包含已 scoped 与未 scoped 分支，将未 scoped 分支前置 `scope`，防止泄漏到宿主；
 * 若至少一个顶层 `:where(...)` / `:is(...)` 的所有非空分支均已 scoped，则无需再给整条选择器前置 `scope`。
 */
function normalizeTopLevelFunctionalPseudos(
  compound: string,
  scope: string,
): { text: string; hasFullyScopedPseudo: boolean } {
  let out = '';
  let hasFullyScopedPseudo = false;
  let i = 0;
  const n = compound.length;

  while (i < n) {
    const ch = compound[i];
    if (ch === '\\') {
      out += compound.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const end = skipQuoted(compound, i);
      out += compound.slice(i, end);
      i = end;
      continue;
    }
    if (ch === '[') {
      const end = findMatchingChar(compound, i, '[', ']');
      const sliceEnd = end < n ? end + 1 : n;
      out += compound.slice(i, sliceEnd);
      i = sliceEnd;
      continue;
    }
    if (ch === ':') {
      const restLower = compound.slice(i).toLowerCase();
      const fnName = restLower.startsWith(':where(')
        ? ':where('
        : restLower.startsWith(':is(')
          ? ':is('
          : null;
      if (fnName !== null) {
        const openIdx = i + fnName.length - 1;
        const closeIdx = findMatchingChar(compound, openIdx, '(', ')');
        if (closeIdx < n) {
          const inner = compound.slice(openIdx + 1, closeIdx);
          const branches = splitTopLevelCommas(inner);
          const analyzed = branches.map((branch) => {
            const leading = branch.match(/^\s*/u)?.[0] ?? '';
            const trailing = branch.match(/\s*$/u)?.[0] ?? '';
            const trimmed = branch.trim();
            return {
              raw: branch,
              leading,
              trailing,
              trimmed,
              scoped: trimmed.length > 0 && isAlreadyScoped(trimmed, scope),
            };
          });
          const nonEmpty = analyzed.filter((item) => item.trimmed.length > 0);
          const hasScoped = nonEmpty.some((item) => item.scoped);
          const hasUnscoped = nonEmpty.some((item) => !item.scoped);
          if (hasScoped && hasUnscoped) {
            const rewritten = analyzed.map((item) =>
              item.trimmed.length > 0 && !item.scoped
                ? `${item.leading}${scope} ${item.trimmed}${item.trailing}`
                : item.raw,
            );
            out += `${compound.slice(i, openIdx + 1)}${rewritten.join(',')})`;
            hasFullyScopedPseudo = true;
          } else {
            if (nonEmpty.length > 0 && nonEmpty.every((item) => item.scoped)) {
              hasFullyScopedPseudo = true;
            }
            out += compound.slice(i, closeIdx + 1);
          }
          i = closeIdx + 1;
          continue;
        }
      }
    }
    out += ch ?? '';
    i += 1;
  }

  return { text: out, hasFullyScopedPseudo };
}

function scopeSingleSelector(rawSelector: string, scope: string, isNestedRule: boolean): string {
  const leading = rawSelector.match(/^\s*/u)?.[0] ?? '';
  const trailing = rawSelector.match(/\s*$/u)?.[0] ?? '';
  const trimmed = rawSelector.trim();
  if (!trimmed) return rawSelector;

  const { result: functionalRewritten } = rewriteFunctionalRoots(trimmed, scope);
  const parts = splitSelectorParts(functionalRewritten);

  if (isNestedRule) {
    const rewritten = parts.map((part) =>
      part.kind === 'compound' ? rewriteCompoundRoot(part.text, scope) : part.text,
    );
    return `${leading}${rewritten.join('')}${trailing}`;
  }

  if (isAlreadyScoped(functionalRewritten, scope)) {
    return `${leading}${functionalRewritten}${trailing}`;
  }

  const first = parts[0];
  if (!first || first.kind !== 'compound') {
    return `${leading}${scope} ${functionalRewritten}${trailing}`;
  }

  // 折叠连续的 `html body` 或 `html > body`，避免残留宿主 `body` 导致匹配失败
  const folded = foldLeadingHtmlBody(parts, scope);
  if (folded.folded) {
    return `${leading}${folded.parts.map((part) => part.text).join('')}${trailing}`;
  }

  const normalizedFirst = normalizeTopLevelFunctionalPseudos(first.text, scope);
  if (normalizedFirst.hasFullyScopedPseudo) {
    const rest = parts.slice(1).map((part) => part.text).join('');
    return `${leading}${normalizedFirst.text}${rest}${trailing}`;
  }

  if (startsWithRootToken(first.text)) {
    const rest = parts.slice(1).map((part) => part.text).join('');
    return `${leading}${rewriteCompoundRoot(first.text, scope)}${rest}${trailing}`;
  }

  return `${leading}${scope} ${functionalRewritten}${trailing}`;
}

function scopeSelectorList(rawSelectorList: string, scope: string, isNestedRule: boolean): string {
  return splitTopLevelCommas(rawSelectorList)
    .map((sel) => scopeSingleSelector(sel, scope, isNestedRule))
    .join(',');
}

function isUnscopedAtRuleHeader(trimmedHeader: string): boolean {
  if (!trimmedHeader.startsWith('@')) return false;
  const name = /^@([A-Za-z-]+)/u.exec(trimmedHeader)?.[1]?.toLowerCase();
  return name !== undefined && UNSCOPED_AT_RULES.has(name);
}

function transformBlock(css: string, scope: string, isNestedRule: boolean): string {
  let out = '';
  let segStart = 0;
  let parenDepth = 0;
  let bracketDepth = 0;
  let i = 0;
  const n = css.length;

  while (i < n) {
    const ch = css[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = skipQuoted(css, i);
      continue;
    }
    if (isUrlStart(css, i)) {
      i = skipUnquotedUrl(css, i);
      continue;
    }
    if (ch === '(') {
      parenDepth += 1;
      i += 1;
      continue;
    }
    if (ch === ')' && parenDepth > 0) {
      parenDepth -= 1;
      i += 1;
      continue;
    }
    if (ch === '[') {
      bracketDepth += 1;
      i += 1;
      continue;
    }
    if (ch === ']' && bracketDepth > 0) {
      bracketDepth -= 1;
      i += 1;
      continue;
    }
    if (parenDepth === 0 && bracketDepth === 0) {
      if (ch === ';') {
        out += css.slice(segStart, i + 1);
        i += 1;
        segStart = i;
        continue;
      }
      if (ch === '{') {
        const closeIdx = findMatchingChar(css, i, '{', '}');
        if (closeIdx >= n) {
          out += css.slice(segStart);
          return out;
        }
        const header = css.slice(segStart, i);
        const body = css.slice(i + 1, closeIdx);
        const trimmedHeader = header.trim();

        if (trimmedHeader.startsWith('@')) {
          if (isUnscopedAtRuleHeader(trimmedHeader)) {
            out += `${header}{${body}}`;
          } else {
            out += `${header}{${transformBlock(body, scope, isNestedRule)}}`;
          }
        } else {
          const scopedHeader = scopeSelectorList(header, scope, isNestedRule);
          out += `${scopedHeader}{${transformBlock(body, scope, true)}}`;
        }

        i = closeIdx + 1;
        segStart = i;
        continue;
      }
    }
    i += 1;
  }

  out += css.slice(segStart);
  return out;
}

/** Rewrite CSS selectors via a zero-dependency quote/url/comment-aware scanner so rules are scoped beneath `scopeSelector`. */
export function scopeCss(css: string, scopeSelector: string): string {
  const scope = scopeSelector.trim();
  if (!scope || !css.trim()) return css;
  const withoutComments = stripComments(css);
  return transformBlock(withoutComments, scope, false);
}
