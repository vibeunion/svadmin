/**
 * 基于 `acorn` ESTree 的统一零执行（Zero-Eval）公式解析与安全求值内核。
 *
 * 同时服务于 `useFormulaEngine.svelte.ts`（表单/BI 计算字段）与 `spreadsheet-engine.ts`（电子表格单元格与跨表区域），
 * 严格保证：
 * 1. `Object.create(null)` + `Object.hasOwn` 作用域读取，杜绝 `Object.prototype` 原型链穿透；
 * 2. 科学计数法（`1e-5`）与右结合幂运算（`^` / `**` 优先级高于 `*` / `/`）；
 * 3. 除零、未知运算符、比较表达式与尾部残余 Token 一律失败关闭（返回 `NaN` / 抛出结构化错误）；
 * 4. 括号深度、单目深度与求值步数预算可观测可控。
 */
import { parseExpressionAt, type Node as AcornNode } from 'acorn';

export interface SpreadsheetCellRef {
  readonly sheet?: string;
  readonly cell: string;
}

export interface SafeFormulaEvalHooks {
  readonly scope?: Readonly<Record<string, unknown>>;
  readonly maxDepth?: number;
  readonly initialDepth?: number;
  readonly consumeStep?: (cost?: number) => void;
  readonly spreadsheetMode?: boolean;
  readonly resolveCell?: (ref: SpreadsheetCellRef) => number;
  readonly resolveRange?: (start: SpreadsheetCellRef, end: SpreadsheetCellRef) => readonly number[];
}

interface EstreeNode extends AcornNode {
  readonly [key: string]: unknown;
}

const FORBIDDEN_SCOPE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const SYNTHETIC_PREFIX = '__SVF_';

interface PreprocessedFormula {
  readonly code: string;
  readonly cellTable: readonly SpreadsheetCellRef[];
  readonly rangeTable: readonly { readonly start: SpreadsheetCellRef; readonly end: SpreadsheetCellRef }[];
}

function parseRawRefToken(token: string): SpreadsheetCellRef {
  const trimmed = token.trim();
  if (trimmed.startsWith("'")) {
    const bangIdx = trimmed.lastIndexOf("'!");
    if (bangIdx <= 1) throw new Error('reference');
    const sheet = trimmed.slice(1, bangIdx);
    const cell = trimmed.slice(bangIdx + 2).trim().toUpperCase();
    return { sheet, cell };
  }
  const bangIdx = trimmed.indexOf('!');
  if (bangIdx > 0) {
    const sheet = trimmed.slice(0, bangIdx).trim();
    const cell = trimmed.slice(bangIdx + 1).trim().toUpperCase();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/u.test(sheet)) throw new Error('reference');
    return { sheet, cell };
  }
  return { cell: trimmed.toUpperCase() };
}

/**
 * 在交给 `acorn` 解析前，将幂运算符 `^` 转换为右结合 `**`、拆分连续单目正负号（`--1` -> `- -1`），
 * 并在电子表格模式下将跨表引用（`'Sheet 2'!$A$1`）与区域（`A1:B10`）映射为受控占位节点。
 */
function preprocessFormulaSource(rawSource: string, spreadsheetMode: boolean): PreprocessedFormula {
  if (rawSource.includes(SYNTHETIC_PREFIX)) {
    throw new Error('syntax');
  }

  const cellTable: SpreadsheetCellRef[] = [];
  const rangeTable: Array<{ readonly start: SpreadsheetCellRef; readonly end: SpreadsheetCellRef }> = [];
  let working = rawSource;

  if (spreadsheetMode) {
    // 拦截非法双 `$` 或函数名前带 `$`（如 `$$A1`、`A$$1`、`A1$`、`$SUM(...)`）
    if (/\$\$|\$[A-Za-z]+\s*\(|[A-Za-z]+\d+\$/u.test(working)) {
      throw new Error('reference');
    }

    const refPart = `(?:(?:'[^']+'|[A-Za-z_][A-Za-z0-9_]*)\\s*!\\s*)?\\$?[A-Za-z]+\\$?\\d+`;
    const rangeRe = new RegExp(`(${refPart})\\s*:\\s*(${refPart})`, 'gu');
    working = working.replace(rangeRe, (_full, leftRaw: string, rightRaw: string) => {
      const idx = rangeTable.length;
      rangeTable.push({
        start: parseRawRefToken(leftRaw),
        end: parseRawRefToken(rightRaw),
      });
      return `${SYNTHETIC_PREFIX}RANGE(${idx})`;
    });

    // 剩余未成对的冒号或单引号工作表前缀但无有效单元格时直接拒绝
    const qualifiedOrAbsCellRe = new RegExp(
      `(?:(?:'[^']+'|[A-Za-z_][A-Za-z0-9_]*)\\s*!\\s*)\\$?[A-Za-z]+\\$?\\d+|\\$[A-Za-z]+\\$?\\d+|[A-Za-z]+\\$\\d+`,
      'gu',
    );
    working = working.replace(qualifiedOrAbsCellRe, (full) => {
      const idx = cellTable.length;
      cellTable.push(parseRawRefToken(full));
      return `${SYNTHETIC_PREFIX}CELL_${idx}`;
    });

    // 若仍有残留的 `$` 或单引号，说明存在畸形绝对引用（如 `$A` 或未闭合 `'Sheet`）
    if (working.includes('$') || working.includes("'")) {
      throw new Error('reference');
    }
  }

  // 将幂运算符 `^` 翻转为 JS 原生右结合 `**`，并将连续单目 `--` / `++` 用空格隔开避免被解析为自增/自减
  let out = '';
  let quote = '';
  for (let i = 0; i < working.length; i += 1) {
    const ch = working.charAt(i);
    if (quote) {
      out += ch;
      if (ch === '\\') {
        i += 1;
        out += working.charAt(i);
      } else if (ch === quote) {
        quote = '';
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      if (spreadsheetMode) throw new Error('syntax');
      quote = ch;
      out += ch;
      continue;
    }
    if (ch === '^') {
      out += '**';
      continue;
    }
    if ((ch === '-' || ch === '+') && working.charAt(i + 1) === ch) {
      out += `${ch} `;
      continue;
    }
    out += ch;
  }

  return { code: out, cellTable, rangeTable };
}

/**
 * 将外部作用域浅拷贝至 `Object.create(null)` 空原型字典，彻底阻断原型链查找。
 */
export function createNullPrototypeScope(
  rawScope: Readonly<Record<string, unknown>>,
  depth = 0,
): Record<string, unknown> {
  const clean = Object.create(null) as Record<string, unknown>;
  if (depth > 16 || !rawScope || typeof rawScope !== 'object') return clean;
  for (const key of Object.keys(rawScope)) {
    if (FORBIDDEN_SCOPE_KEYS.has(key)) continue;
    const val = rawScope[key];
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      clean[key] = createNullPrototypeScope(val as Record<string, unknown>, depth + 1);
    } else {
      clean[key] = val;
    }
  }
  return clean;
}

function coerceScopeScalar(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : Number.NaN;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return 0;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
  }
  return Number.NaN;
}

function readScopeMemberChain(node: EstreeNode, nullScope: Record<string, unknown>): number {
  const segments: string[] = [];
  let curNode: EstreeNode = node;
  while (curNode.type === 'MemberExpression') {
    if (curNode['computed']) throw new Error('syntax');
    const prop = curNode['property'] as EstreeNode;
    if (prop.type !== 'Identifier') throw new Error('syntax');
    const propName = String(prop['name'] ?? '');
    if (FORBIDDEN_SCOPE_KEYS.has(propName)) throw new Error('unsafe');
    segments.unshift(propName);
    curNode = curNode['object'] as EstreeNode;
  }
  if (curNode.type !== 'Identifier') throw new Error('syntax');
  const rootName = String(curNode['name'] ?? '');
  if (FORBIDDEN_SCOPE_KEYS.has(rootName)) throw new Error('unsafe');
  segments.unshift(rootName);

  let cursor: unknown = nullScope;
  for (const seg of segments) {
    if (cursor === null || cursor === undefined || typeof cursor !== 'object' || Array.isArray(cursor)) {
      return Number.NaN;
    }
    if (!Object.hasOwn(cursor, seg)) {
      return 0;
    }
    cursor = (cursor as Record<string, unknown>)[seg];
  }
  return coerceScopeScalar(cursor);
}

export function evaluateSafeFormulaAst(rawSource: string, hooks: SafeFormulaEvalHooks = {}): number {
  const trimmed = rawSource.trim();
  if (!trimmed) throw new Error('empty');

  const maxDepth = hooks.maxDepth ?? 64;
  const baseDepth = hooks.initialDepth ?? 0;
  const spreadsheetMode = hooks.spreadsheetMode ?? false;
  const preprocessed = preprocessFormulaSource(trimmed, spreadsheetMode);
  const trimmedCode = preprocessed.code.trim();
  if (!trimmedCode) throw new Error('empty');

  let ast: EstreeNode;
  try {
    ast = parseExpressionAt(trimmedCode, 0, {
      ecmaVersion: 'latest',
      sourceType: 'script',
      preserveParens: true,
    }) as EstreeNode;
  } catch {
    throw new Error('syntax');
  }

  if (ast.end !== trimmedCode.length) {
    throw new Error('syntax');
  }

  const nullScope = createNullPrototypeScope(hooks.scope ?? {});

  const evalNumeric = (node: EstreeNode, depth: number): number => {
    if (depth > maxDepth) throw new Error('limit');

    switch (node.type) {
      case 'ParenthesizedExpression': {
        hooks.consumeStep?.(1);
        return evalNumeric(node['expression'] as EstreeNode, depth + 1);
      }

      case 'Literal': {
        hooks.consumeStep?.(1);
        if ('regex' in node && node['regex']) throw new Error('syntax');
        const val = node['value'];
        if (typeof val === 'number') {
          if (!Number.isFinite(val)) throw new Error('number');
          return val;
        }
        if (typeof val === 'boolean') return val ? 1 : 0;
        throw new Error('syntax');
      }

      case 'UnaryExpression': {
        hooks.consumeStep?.(1);
        const op = String(node['operator'] ?? '');
        if (op !== '-' && op !== '+') throw new Error('operator');
        const operand = evalNumeric(node['argument'] as EstreeNode, depth + 1);
        return op === '-' ? -operand : +operand;
      }

      case 'BinaryExpression': {
        const op = String(node['operator'] ?? '');
        if (op !== '+' && op !== '-' && op !== '*' && op !== '/' && op !== '%' && op !== '**') {
          throw new Error('operator');
        }
        const left = evalNumeric(node['left'] as EstreeNode, depth + 1);
        const right = evalNumeric(node['right'] as EstreeNode, depth + 1);
        if (!Number.isFinite(left) || !Number.isFinite(right)) return Number.NaN;
        if (op === '+') return left + right;
        if (op === '-') return left - right;
        if (op === '*') return left * right;
        if (op === '**') {
          const pow = left ** right;
          if (!Number.isFinite(pow)) throw new Error('number');
          return pow;
        }
        if (right === 0) throw new Error('division');
        return op === '/' ? left / right : left % right;
      }

      case 'Identifier': {
        hooks.consumeStep?.(1);
        const name = String(node['name'] ?? '');
        if (FORBIDDEN_SCOPE_KEYS.has(name)) throw new Error('unsafe');
        if (spreadsheetMode) {
          if (name.startsWith(`${SYNTHETIC_PREFIX}CELL_`)) {
            const idx = Number(name.slice(`${SYNTHETIC_PREFIX}CELL_`.length));
            const ref = preprocessed.cellTable[idx];
            if (!ref || !hooks.resolveCell) throw new Error('reference');
            return hooks.resolveCell(ref);
          }
          if (!hooks.resolveCell) throw new Error('reference');
          return hooks.resolveCell({ cell: name.toUpperCase() });
        }
        return readScopeMemberChain(node, nullScope);
      }

      case 'MemberExpression': {
        if (spreadsheetMode) throw new Error('syntax');
        hooks.consumeStep?.(1);
        return readScopeMemberChain(node, nullScope);
      }

      case 'CallExpression': {
        hooks.consumeStep?.(1);
        const callee = node['callee'] as EstreeNode;
        if (callee.type !== 'Identifier') throw new Error('function');
        const rawFnName = String(callee['name'] ?? '');
        const fnName = rawFnName.toUpperCase();
        const rawArgs = (node['arguments'] as readonly EstreeNode[] | undefined) ?? [];
        for (const arg of rawArgs) {
          if (arg.type === 'SpreadElement') throw new Error('function');
        }

        if (fnName === 'IF') {
          if (rawArgs.length < 2 || rawArgs.length > 3 || (spreadsheetMode && rawArgs.length !== 3)) {
            throw new Error('function');
          }
          const condition = rawArgs[0];
          const consequent = rawArgs[1];
          if (condition === undefined || consequent === undefined) throw new Error('function');
          const cond = evalNumeric(condition, depth + 1);
          if (!Number.isFinite(cond)) return Number.NaN;
          if (cond !== 0) return evalNumeric(consequent, depth + 1);
          return rawArgs[2] ? evalNumeric(rawArgs[2], depth + 1) : 0;
        }

        const collectFlatArgs = (): number[] => {
          const out: number[] = [];
          for (const arg of rawArgs) {
            if (
              spreadsheetMode &&
              arg.type === 'CallExpression' &&
              (arg['callee'] as EstreeNode)?.type === 'Identifier' &&
              String((arg['callee'] as EstreeNode)['name'] ?? '') === `${SYNTHETIC_PREFIX}RANGE`
            ) {
              const idxNode = ((arg['arguments'] as readonly EstreeNode[] | undefined) ?? [])[0];
              const idx = typeof idxNode?.['value'] === 'number' ? idxNode['value'] : -1;
              const entry = preprocessed.rangeTable[idx];
              if (!entry || !hooks.resolveRange) throw new Error('range');
              out.push(...hooks.resolveRange(entry.start, entry.end));
            } else {
              const v = evalNumeric(arg, depth + 1);
              if (!Number.isFinite(v)) throw new Error('number');
              out.push(v);
            }
          }
          return out;
        };

        if (fnName === 'SUM') {
          const vals = collectFlatArgs();
          if (vals.length === 0) throw new Error('function');
          return vals.reduce((a, b) => a + b, 0);
        }
        if (fnName === 'AVG' || fnName === 'AVERAGE') {
          const vals = collectFlatArgs();
          if (vals.length === 0) throw new Error('function');
          return vals.reduce((a, b) => a + b, 0) / vals.length;
        }
        if (fnName === 'COUNT') {
          const vals = collectFlatArgs();
          if (vals.length === 0) throw new Error('function');
          return vals.length;
        }
        if (fnName === 'MIN') {
          const vals = collectFlatArgs();
          if (vals.length === 0) throw new Error('function');
          return Math.min(...vals);
        }
        if (fnName === 'MAX') {
          const vals = collectFlatArgs();
          if (vals.length === 0) throw new Error('function');
          return Math.max(...vals);
        }
        if (fnName === 'ROUND') {
          if (rawArgs.length < 1 || rawArgs.length > 2) throw new Error('function');
          const rawValue = rawArgs[0];
          if (rawValue === undefined) throw new Error('function');
          const val = evalNumeric(rawValue, depth + 1);
          const decimals = rawArgs[1] ? evalNumeric(rawArgs[1], depth + 1) : 0;
          const factor = 10 ** decimals;
          return Math.round(val * factor) / factor;
        }
        if (fnName === 'ABS') {
          if (rawArgs.length !== 1) throw new Error('function');
          const rawValue = rawArgs[0];
          if (rawValue === undefined) throw new Error('function');
          return Math.abs(evalNumeric(rawValue, depth + 1));
        }
        throw new Error('function');
      }

      default:
        throw new Error('syntax');
    }
  };

  const result = evalNumeric(ast, baseDepth + 1);
  if (!Number.isFinite(result)) throw new Error('number');
  return result;
}
