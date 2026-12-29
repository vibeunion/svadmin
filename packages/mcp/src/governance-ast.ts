/**
 * `@svadmin/mcp` 基于 `acorn` 的无副作用 JS/TS AST 解析与 Svelte 模板词法扫描辅助模块。
 *
 * 在不改变任何换行位置的前提下剥离 TypeScript 类型语法，确保 `acorn.parse(..., { locations: true })`
 * 产出精确到原始行号的 `CallExpression` / `MemberExpression` 节点，杜绝多行模板字面量与注释误报。
 */
import { parse as acornParse, type Comment as AcornComment, type Node as AcornNode } from 'acorn';

export interface ExtractedComment {
  readonly text: string;
  readonly startLine: number;
  readonly endLine: number;
}

export interface UnmanagedNetworkCallHit {
  readonly line: number;
  readonly calleeText: string;
}

export interface NonSemanticClickTagHit {
  readonly line: number;
  readonly tagName: string;
}

const GLOBAL_FETCH_HOSTS = new Set(['window', 'globalThis', 'self']);

const TYPE_ONLY_KEYWORDS = new Set(['interface', 'type']);

function isIdentStart(ch: string): boolean {
  return /[A-Za-z_$]/u.test(ch);
}

function isIdentPart(ch: string): boolean {
  return /[A-Za-z0-9_$]/u.test(ch);
}

function blankRange(chars: string[], start: number, end: number): void {
  for (let i = start; i < end && i < chars.length; i += 1) {
    const c = chars[i];
    if (c !== '\n' && c !== '\r') {
      chars[i] = ' ';
    }
  }
}

function skipSpaces(source: string, pos: number): number {
  let i = pos;
  while (i < source.length && (source[i] === ' ' || source[i] === '\t' || source[i] === '\n' || source[i] === '\r')) {
    i += 1;
  }
  return i;
}

function findMatchingDelimiter(
  source: string,
  openIndex: number,
  openChar: string,
  closeChar: string,
): number {
  let depth = 0;
  let quote: '"' | "'" | '`' | null = null;
  for (let i = openIndex; i < source.length; i += 1) {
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
    if (ch === openChar) {
      depth += 1;
    } else if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * 在保持每一行行号与换行符 1:1 不变的前提下，将常见 TypeScript 类型语法替换为空格，
 * 以便纯标准 ES 模块解析器 `acorn.parse` 直接构建精确 AST。
 */
export function stripTypeScriptForAcorn(source: string): string {
  const chars = Array.from(source);
  const len = source.length;

  // 第一遍：仅在非字符串/非注释区域擦除 `import type`、`export type {`、`interface`、`type X =`、泛型调用 `<T>(` 与 `: Type`
  let i = 0;
  const skipStringOrComment = (idx: number): number => {
    const ch = source.charAt(idx);
    if (ch === '/' && source[idx + 1] === '/') {
      let cur = idx + 2;
      while (cur < len && source[cur] !== '\n') cur += 1;
      return cur;
    }
    if (ch === '/' && source[idx + 1] === '*') {
      let cur = idx + 2;
      while (cur < len && !(source[cur] === '*' && source[cur + 1] === '/')) cur += 1;
      return Math.min(len, cur + 2);
    }
    if (ch === '"' || ch === "'") {
      let cur = idx + 1;
      while (cur < len) {
        if (source[cur] === '\\') {
          cur += 2;
          continue;
        }
        if (source[cur] === ch) return cur + 1;
        cur += 1;
      }
      return len;
    }
    if (ch === '`') {
      let cur = idx + 1;
      while (cur < len) {
        if (source[cur] === '\\') {
          cur += 2;
          continue;
        }
        if (source[cur] === '`') return cur + 1;
        if (source[cur] === '$' && source[cur + 1] === '{') {
          const closeBrace = findMatchingDelimiter(source, cur + 1, '{', '}');
          if (closeBrace > cur) {
            const inner = stripTypeScriptForAcorn(source.slice(cur + 2, closeBrace));
            for (let k = 0; k < inner.length; k += 1) {
              chars[cur + 2 + k] = inner.charAt(k);
            }
            cur = closeBrace + 1;
            continue;
          }
        }
        cur += 1;
      }
      return len;
    }
    return -1;
  };

  const scanTypeExpressionEnd = (startPos: number, stopAtArrowOrBrace: boolean): number => {
    let angle = 0;
    let paren = 0;
    let bracket = 0;
    let brace = 0;
    let cur = startPos;
    while (cur < len) {
      const jumped = skipStringOrComment(cur);
      if (jumped !== -1) {
        cur = jumped;
        continue;
      }
      const ch = source.charAt(cur);
      if (angle === 0 && paren === 0 && bracket === 0 && brace === 0) {
        if (ch === ';' || ch === ',' || ch === ')' || ch === ']' || ch === '}') break;
        if (ch === '=' && source[cur + 1] !== '>') break;
        if (stopAtArrowOrBrace && ch === '=' && source[cur + 1] === '>') break;
        if (stopAtArrowOrBrace && ch === '{') {
          // 区分对象字面量类型 `: { a: string } = ...` 与函数体 `): ReturnType {`
          // 若紧接在函数 `): Type {` 场景，`stopAtArrowOrBrace` 为 true，但返回值也可能是 `: { ok: boolean } {`
          const closeObj = findMatchingDelimiter(source, cur, '{', '}');
          if (closeObj > cur) {
            const afterClose = skipSpaces(source, closeObj + 1);
            const nextCh = source[afterClose];
            if (
              nextCh === '{' ||
              nextCh === '=' ||
              nextCh === '|' ||
              nextCh === '&' ||
              nextCh === '[' ||
              nextCh === ';'
            ) {
              cur = closeObj + 1;
              continue;
            }
          }
          break;
        }
      }
      if (ch === '<') angle += 1;
      else if (ch === '>' && source[cur - 1] !== '=' && angle > 0) angle -= 1;
      else if (ch === '(') paren += 1;
      else if (ch === ')' && paren > 0) paren -= 1;
      else if (ch === '[') bracket += 1;
      else if (ch === ']' && bracket > 0) bracket -= 1;
      else if (ch === '{') brace += 1;
      else if (ch === '}' && brace > 0) brace -= 1;
      cur += 1;
    }
    return cur;
  };

  let ternaryDepth = 0;
  let lastWord = '';

  while (i < len) {
    const jumped = skipStringOrComment(i);
    if (jumped !== -1) {
      i = jumped;
      continue;
    }

    const ch = source.charAt(i);

    if (isIdentStart(ch)) {
      let end = i + 1;
      while (end < len && isIdentPart(source.charAt(end))) end += 1;
      const word = source.slice(i, end);

      // `import type ...` 或 `export type { ... }`
      if ((word === 'import' || word === 'export') && (i === 0 || !isIdentPart(source.charAt(i - 1)))) {
        const afterKw = skipSpaces(source, end);
        if (source.startsWith('type', afterKw) && !isIdentPart(source.charAt(afterKw + 4))) {
          const afterType = skipSpaces(source, afterKw + 4);
          if (word === 'import' || source[afterType] === '{' || source[afterType] === '*') {
            let stmtEnd = afterType;
            while (stmtEnd < len && source[stmtEnd] !== ';' && source[stmtEnd] !== '\n') {
              if (source[stmtEnd] === '{') {
                const close = findMatchingDelimiter(source, stmtEnd, '{', '}');
                if (close > stmtEnd) {
                  stmtEnd = close + 1;
                  continue;
                }
              }
              stmtEnd += 1;
            }
            if (source[stmtEnd] === ';') stmtEnd += 1;
            blankRange(chars, i, stmtEnd);
            i = stmtEnd;
            continue;
          }
          if (word === 'export' && isIdentStart(source.charAt(afterType))) {
            // `export type Foo = ...`
            blankRange(chars, i, afterKw);
            i = afterKw;
            continue;
          }
        }
        // `import { a, type B } from '...'` 内联 type 说明符
        if (word === 'import' && source[afterKw] === '{') {
          const closeBrace = findMatchingDelimiter(source, afterKw, '{', '}');
          if (closeBrace > afterKw) {
            const specText = source.slice(afterKw + 1, closeBrace);
            const inlineTypeRe = /\btype\s+[A-Za-z_$][A-Za-z0-9_$]*(?:\s+as\s+[A-Za-z_$][A-Za-z0-9_$]*)?\s*,?/gu;
            for (const m of specText.matchAll(inlineTypeRe)) {
              const mStart = afterKw + 1 + (m.index ?? 0);
              blankRange(chars, mStart, mStart + m[0].length);
            }
          }
        }
      }

      // `declare ...`
      if (word === 'declare' && (i === 0 || !isIdentPart(source.charAt(i - 1)))) {
        let stmtEnd = end;
        while (stmtEnd < len && source[stmtEnd] !== ';' && source[stmtEnd] !== '\n') {
          if (source[stmtEnd] === '{') {
            const close = findMatchingDelimiter(source, stmtEnd, '{', '}');
            if (close > stmtEnd) {
              stmtEnd = close + 1;
              break;
            }
          }
          stmtEnd += 1;
        }
        if (source[stmtEnd] === ';') stmtEnd += 1;
        blankRange(chars, i, stmtEnd);
        i = stmtEnd;
        continue;
      }

      // `interface Foo { ... }` 或 `type Foo = ...`
      if (TYPE_ONLY_KEYWORDS.has(word) && lastWord !== '.' && (i === 0 || /\s|;/u.test(source.charAt(i - 1)))) {
        const afterKw = skipSpaces(source, end);
        if (isIdentStart(source.charAt(afterKw))) {
          if (word === 'interface') {
            let bracePos = afterKw;
            while (bracePos < len && source[bracePos] !== '{') bracePos += 1;
            const close = bracePos < len ? findMatchingDelimiter(source, bracePos, '{', '}') : -1;
            const endPos = close > bracePos ? close + 1 : bracePos;
            blankRange(chars, i, endPos);
            i = endPos;
            continue;
          }
          if (word === 'type') {
            let cur = afterKw;
            while (cur < len && isIdentPart(source.charAt(cur))) cur += 1;
            cur = skipSpaces(source, cur);
            if (source[cur] === '<') {
              const closeAngle = findMatchingDelimiter(source, cur, '<', '>');
              if (closeAngle > cur) cur = skipSpaces(source, closeAngle + 1);
            }
            if (source[cur] === '=') {
              const rhsEnd = scanTypeExpressionEnd(cur + 1, false);
              const finalEnd = source[rhsEnd] === ';' ? rhsEnd + 1 : rhsEnd;
              blankRange(chars, i, finalEnd);
              i = finalEnd;
              continue;
            }
          }
        }
      }

      // `as Type` 或 `satisfies Type`
      if ((word === 'as' || word === 'satisfies') && lastWord !== '.' && lastWord !== 'import' && lastWord !== '*') {
        const prevNonSpace = (() => {
          let p = i - 1;
          while (p >= 0 && (source[p] === ' ' || source[p] === '\t')) p -= 1;
          return p >= 0 ? source.charAt(p) : '';
        })();
        const afterAs = skipSpaces(source, end);
        if (
          prevNonSpace &&
          /[A-Za-z0-9_$)\]}'"`]/u.test(prevNonSpace) &&
          afterAs > end &&
          /[A-Za-z_${[(]/u.test(source.charAt(afterAs))
        ) {
          const typeEnd = scanTypeExpressionEnd(afterAs, true);
          blankRange(chars, i, typeEnd);
          i = typeEnd;
          continue;
        }
      }

      // 泛型调用或函数泛型参数：`foo<Bar | Baz>(`、`$state<T | undefined>(`
      const afterIdent = skipSpaces(source, end);
      if (source[afterIdent] === '<') {
        const closeAngle = findMatchingDelimiter(source, afterIdent, '<', '>');
        if (closeAngle > afterIdent) {
          const afterClose = skipSpaces(source, closeAngle + 1);
          if (source[afterClose] === '(' || source[afterClose] === '`') {
            blankRange(chars, afterIdent, closeAngle + 1);
            lastWord = word;
            i = closeAngle + 1;
            continue;
          }
        }
      }

      lastWord = word;
      i = end;
      continue;
    }

    // 处理可选参数 `?: Type` 或普通类型注解 `: Type`（排除三元运算符 `? a : b` 与对象属性键 `{ k: v }`）
    if (ch === '?' && source[i + 1] !== '.' && source[i + 1] !== '?') {
      const nextNonSpace = skipSpaces(source, i + 1);
      if (source[nextNonSpace] === ':' || source[nextNonSpace] === ',' || source[nextNonSpace] === ')' || source[nextNonSpace] === '=') {
        chars[i] = ' ';
        i += 1;
        continue;
      }
      ternaryDepth += 1;
      i += 1;
      continue;
    }

    if (ch === ':') {
      if (ternaryDepth > 0) {
        ternaryDepth -= 1;
        i += 1;
        continue;
      }
      // 判断左侧是否为参数/解构/变量名或 `)` 返回类型
      let prev = i - 1;
      while (prev >= 0 && (source[prev] === ' ' || source[prev] === '\t')) prev -= 1;
      const prevCh = prev >= 0 ? source.charAt(prev) : '';

      if (prevCh === ')' || prevCh === '}' || prevCh === ']') {
        const typeEnd = scanTypeExpressionEnd(i + 1, true);
        blankRange(chars, i, typeEnd);
        i = typeEnd;
        continue;
      }

      if (isIdentPart(prevCh)) {
        // 回退标识符起点，检查前面是否为 `const`/`let`/`var`/`(`/`,`（即变量声明或函数参数，而非对象属性 `{ key: val }`）
        let idStart = prev;
        while (idStart > 0 && isIdentPart(source.charAt(idStart - 1))) idStart -= 1;
        let beforeId = idStart - 1;
        while (beforeId >= 0 && /\s/u.test(source.charAt(beforeId))) beforeId -= 1;
        const beforeCh = beforeId >= 0 ? source.charAt(beforeId) : '';

        let isParamOrVar = beforeCh === '(' || beforeCh === ',';
        if (!isParamOrVar && isIdentPart(beforeCh)) {
          let kwStart = beforeId;
          while (kwStart > 0 && isIdentPart(source.charAt(kwStart - 1))) kwStart -= 1;
          const kw = source.slice(kwStart, beforeId + 1);
          if (
            kw === 'const' ||
            kw === 'let' ||
            kw === 'var' ||
            kw === 'public' ||
            kw === 'private' ||
            kw === 'protected' ||
            kw === 'readonly'
          ) {
            isParamOrVar = true;
          }
        }
        // 对于 `,` 之后需要区分对象字面量 `{ a: 1, b: 2 }` 与函数参数 `(a: number, b: string)`
        if (beforeCh === ',') {
          // 向左寻找最近未闭合括号：`(`/`,` 属于参数列表，`{` 属于对象字面量
          let depthParen = 0;
          let depthBrace = 0;
          let depthBracket = 0;
          let cursor = beforeId - 1;
          let enclosing = '';
          while (cursor >= 0) {
            const c = source.charAt(cursor);
            if (c === ')') depthParen += 1;
            else if (c === '(') {
              if (depthParen === 0) {
                enclosing = '(';
                break;
              }
              depthParen -= 1;
            } else if (c === '}') depthBrace += 1;
            else if (c === '{') {
              if (depthBrace === 0) {
                enclosing = '{';
                break;
              }
              depthBrace -= 1;
            } else if (c === ']') depthBracket += 1;
            else if (c === '[') {
              if (depthBracket === 0) {
                enclosing = '[';
                break;
              }
              depthBracket -= 1;
            }
            cursor -= 1;
          }
          isParamOrVar = enclosing === '(';
        }

        if (isParamOrVar) {
          const typeEnd = scanTypeExpressionEnd(i + 1, true);
          blankRange(chars, i, typeEnd);
          i = typeEnd;
          continue;
        }
      }
    }

    i += 1;
  }

  return chars.join('');
}

interface AstNodeRecord {
  readonly type: string;
  readonly loc?: {
    readonly start: { readonly line: number; readonly column: number };
    readonly end: { readonly line: number; readonly column: number };
  } | null;
  readonly [key: string]: unknown;
}

function unwrapExpression(raw: unknown): AstNodeRecord | null {
  let current = raw as AstNodeRecord | null | undefined;
  while (current && typeof current === 'object') {
    if (current.type === 'ChainExpression' && current['expression']) {
      current = current['expression'] as AstNodeRecord;
    } else if (current.type === 'ParenthesizedExpression' && current['expression']) {
      current = current['expression'] as AstNodeRecord;
    } else {
      return current;
    }
  }
  return null;
}

function getMemberPropertyName(member: AstNodeRecord): string | null {
  const computed = Boolean(member['computed']);
  const prop = unwrapExpression(member['property']);
  if (!prop) return null;
  if (!computed && prop.type === 'Identifier' && typeof prop['name'] === 'string') {
    return prop['name'];
  }
  if (computed && prop.type === 'Literal' && typeof prop['value'] === 'string') {
    return prop['value'];
  }
  return null;
}

function isGlobalHostObject(node: AstNodeRecord | null): boolean {
  if (!node) return false;
  if (node.type === 'Identifier' && typeof node['name'] === 'string') {
    return GLOBAL_FETCH_HOSTS.has(node['name']);
  }
  if (node.type === 'MemberExpression') {
    const obj = unwrapExpression(node['object']);
    const prop = getMemberPropertyName(node);
    return isGlobalHostObject(obj) && prop !== null && GLOBAL_FETCH_HOSTS.has(prop);
  }
  return false;
}

function isAxiosReference(node: AstNodeRecord | null): boolean {
  if (!node) return false;
  if (node.type === 'Identifier' && node['name'] === 'axios') return true;
  if (node.type === 'MemberExpression') {
    const obj = unwrapExpression(node['object']);
    const prop = getMemberPropertyName(node);
    return isGlobalHostObject(obj) && prop === 'axios';
  }
  return false;
}

function classifyUnmanagedCallee(rawCallee: unknown): string | null {
  const callee = unwrapExpression(rawCallee);
  if (!callee) return null;

  if (callee.type === 'Identifier') {
    const name = callee['name'];
    if (name === 'fetch' || name === 'axios') return name;
    return null;
  }

  if (callee.type === 'MemberExpression') {
    const obj = unwrapExpression(callee['object']);
    const prop = getMemberPropertyName(callee);
    if (!obj || !prop) return null;

    if (prop === 'fetch' && isGlobalHostObject(obj)) {
      return `global.fetch`;
    }
    if (isAxiosReference(obj)) {
      return `axios.${prop}`;
    }
  }

  return null;
}

function walkAcornAst(node: unknown, hits: UnmanagedNetworkCallHit[]): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) walkAcornAst(item, hits);
    return;
  }
  const rec = node as AstNodeRecord;
  if (typeof rec.type !== 'string') return;

  if (rec.type === 'CallExpression') {
    const matched = classifyUnmanagedCallee(rec['callee']);
    if (matched !== null) {
      const line = rec.loc?.start.line ?? 1;
      hits.push({ line, calleeText: matched });
    }
  }

  for (const [key, val] of Object.entries(rec)) {
    if (key === 'loc' || key === 'start' || key === 'end' || key === 'type') continue;
    if (val && typeof val === 'object') {
      walkAcornAst(val, hits);
    }
  }
}

/**
 * 使用 `acorn.parse` 解析带精确行号偏移的 JS/TS 代码块，提取所有注释与未托管 `fetch`/`axios` 调用。
 * 若代码并非合法 JS（例如 Svelte 模板中的普通自然语言段落），返回 `parsed: false`。
 */
export function analyzeJsWithAcorn(
  rawSource: string,
  lineOffset = 0,
): {
  readonly parsed: boolean;
  readonly calls: readonly UnmanagedNetworkCallHit[];
  readonly comments: readonly ExtractedComment[];
} {
  const stripped = stripTypeScriptForAcorn(rawSource);
  const acornComments: AcornComment[] = [];
  let ast: AcornNode;
  try {
    ast = acornParse(stripped, {
      ecmaVersion: 'latest',
      sourceType: 'module',
      locations: true,
      allowAwaitOutsideFunction: true,
      allowImportExportEverywhere: true,
      allowReturnOutsideFunction: true,
      onComment: acornComments,
    });
  } catch {
    return { parsed: false, calls: [], comments: [] };
  }

  const rawHits: UnmanagedNetworkCallHit[] = [];
  walkAcornAst(ast, rawHits);

  return {
    parsed: true,
    calls: rawHits.map((h) => ({ line: h.line + lineOffset, calleeText: h.calleeText })),
    comments: acornComments.map((c) => ({
      text: c.value,
      startLine: (c.loc?.start.line ?? 1) + lineOffset,
      endLine: (c.loc?.end.line ?? 1) + lineOffset,
    })),
  };
}
