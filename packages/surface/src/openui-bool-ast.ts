/**
 * OpenUI 1.0 Recursive-Descent Expression AST (`@svadmin/surface/openui` — Horizon-13 `h13-7`).
 *
 * Pure TypeScript tokenizer + recursive-descent parser + evaluator with zero `eval` and zero
 * `new Function`. Supports identifiers (`row.amount`), `$state` params (`$region`), literals,
 * array/object literals, `@Function(...)` calls, unary `!`/`-`/`+`, arithmetic, comparisons,
 * short-circuit `&&`/`||`, nullish `??`, and nested ternary `cond ? a : b`.
 *
 * Dependency leaf (type-only imports) so parser layers can import it without circular edges;
 * `@Function(...)` evaluation is late-bound to `evaluateOpenUIComputed` by `openui-expressions.ts`
 * (or `openui-lang-core.ts`) through `setOpenUIExpressionComputedDelegate`.
 */
import type { JsonPrimitive, JsonValue, SurfaceVisibilityCondition } from './types.js';
export interface OpenUIExpressionEvalDiagnostic {
  readonly code: 'unknown-function' | 'runtime-error';
  readonly fn?: string;
  readonly message: string;
}
export interface OpenUIExpressionEvalContext {
  readonly data?: Readonly<Record<string, unknown>>;
  readonly params?: Readonly<Record<string, JsonPrimitive>>;
  readonly onDiagnostic?: (diagnostic: OpenUIExpressionEvalDiagnostic) => void;
}
export type OpenUIExpressionAst =
  | { readonly kind: 'literal'; readonly value: JsonValue }
  | { readonly kind: 'identifier'; readonly path: string }
  | { readonly kind: 'param'; readonly name: string }
  | { readonly kind: 'array'; readonly items: readonly OpenUIExpressionAst[] }
  | { readonly kind: 'object'; readonly entries: readonly { readonly key: string; readonly value: OpenUIExpressionAst }[] }
  | { readonly kind: 'call'; readonly fn: string; readonly args: readonly OpenUIExpressionAst[] }
  | { readonly kind: 'unary'; readonly operator: '!' | '-' | '+'; readonly operand: OpenUIExpressionAst }
  | { readonly kind: 'binary'; readonly operator: string; readonly left: OpenUIExpressionAst; readonly right: OpenUIExpressionAst }
  | { readonly kind: 'ternary'; readonly condition: OpenUIExpressionAst; readonly consequent: OpenUIExpressionAst; readonly alternate: OpenUIExpressionAst };
export interface OpenUICompiledConditionPair { readonly truthy: SurfaceVisibilityCondition; readonly falsy: SurfaceVisibilityCondition }
export type OpenUIComputedDelegate = (fn: string, args: readonly unknown[], context: OpenUIExpressionEvalContext) => JsonValue;
const MAX_SOURCE_LENGTH = 4096;
const MAX_TOKENS = 512;
const MAX_DEPTH = 24;
const MAX_NODES = 512;
const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const ACTION_TAGS = new Set(['@Set', '@Reset', '@Run', '@ToAssistant', '@OpenUrl']);
const BINARY_LEVELS: readonly (readonly string[])[] = [['??'], ['||'], ['&&'], ['==', '!='], ['>', '>=', '<', '<='], ['+', '-'], ['*', '/', '%']];
const STRING_SRC = String.raw`(?:"(?:[^"\\]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"|'(?:[^'\\]|\\(?:['\\/bfnrt]|u[0-9a-fA-F]{4}))*')`;
const TOKEN_RE = new RegExp(`\\s+|${STRING_SRC}|(?:0|[1-9][0-9]*)(?:\\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|\\$[A-Za-z_][A-Za-z0-9_]{0,63}|@[A-Za-z_][A-Za-z0-9_]{0,63}|[A-Za-z_][A-Za-z0-9_]*(?:\\.[A-Za-z_][A-Za-z0-9_]*)*|\\?\\?|&&|\\|\\||==|!=|>=|<=|[><+\\-*/%!?:()\\[\\]{},]`, 'uy');
let computedDelegate: OpenUIComputedDelegate | undefined;
/** Late-binds the real `evaluateOpenUIComputed` implementation (avoids a module cycle). */
export function setOpenUIExpressionComputedDelegate(delegate: OpenUIComputedDelegate | undefined): void {
  computedDelegate = delegate;
}
export function isOpenUIExpressionActionTag(fn: string): boolean {
  return ACTION_TAGS.has(fn);
}
type TokenType = 'number' | 'string' | 'ident' | 'param' | 'fn' | 'op' | 'eof';
interface Token { readonly type: TokenType; readonly text: string; readonly value?: JsonValue }
const EOF_TOKEN: Token = { type: 'eof', text: '' };
const FORBIDDEN_KEY_LIST = [...FORBIDDEN_KEYS];
function withoutForbidden<T>(value: Record<string, unknown>, map: (key: string, inner: unknown) => T): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [key, inner] of Object.entries(value)) if (!FORBIDDEN_KEY_LIST.includes(key)) out[key] = map(key, inner);
  return out;
}
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
function unescapeSingleQuoted(raw: string): string {
  const map: Record<string, string> = { n: '\n', t: '\t', r: '\r' };
  return raw.replace(/\\(u[0-9a-fA-F]{4}|.)/gu, (_all, seq: string) => {
    if (seq.startsWith('u')) {
      if (!/^u[0-9a-fA-F]{4}$/u.test(seq)) throw new SyntaxError('Invalid unicode escape');
      return String.fromCharCode(Number.parseInt(seq.slice(1), 16));
    }
    return map[seq] ?? seq;
  });
}
function tokenize(source: string): Token[] {
  if (source.length > MAX_SOURCE_LENGTH) throw new SyntaxError('Expression source exceeds character limit');
  const tokens: Token[] = [];
  let offset = 0;
  while (offset < source.length) {
    TOKEN_RE.lastIndex = offset;
    const m = TOKEN_RE.exec(source);
    if (!m || m.index !== offset) throw new SyntaxError(`Unexpected character "${source.charAt(offset)}"`);
    const raw = m[0];
    offset = TOKEN_RE.lastIndex;
    if (!raw.trim()) continue;
    if (tokens.length >= MAX_TOKENS) throw new SyntaxError('Expression token limit exceeded');
    const first = raw.charAt(0);
    if (first === '"' || first === "'") {
      let value: unknown;
      try { value = first === '"' ? JSON.parse(raw) : unescapeSingleQuoted(raw.slice(1, -1)); } catch { throw new SyntaxError('Invalid string literal'); }
      if (typeof value !== 'string' || value.length > 2048) throw new SyntaxError('Invalid string literal');
      tokens.push({ type: 'string', text: raw, value });
    } else if (/[0-9]/u.test(first)) {
      const value = Number(raw);
      if (!Number.isFinite(value)) throw new SyntaxError('Non-finite numeric literal');
      tokens.push({ type: 'number', text: raw, value });
    } else if (first === '$') tokens.push({ type: 'param', text: raw });
    else if (first === '@') tokens.push({ type: 'fn', text: raw });
    else if (/[A-Za-z_]/u.test(first)) tokens.push({ type: 'ident', text: raw });
    else tokens.push({ type: 'op', text: raw });
  }
  tokens.push(EOF_TOKEN);
  return tokens;
}
class ExpressionParser {
  private index = 0;
  private nodes = 0;
  constructor(private readonly tokens: readonly Token[]) {}
  private peek(): Token { return this.tokens[this.index] ?? EOF_TOKEN; }
  private isOp(op: string): boolean { const tok = this.peek(); return tok.type === 'op' && tok.text === op; }
  private consume(): Token { const tok = this.peek(); this.index += 1; return tok; }
  private expectOp(op: string): void {
    if (!this.isOp(op)) throw new SyntaxError(`Expected "${op}"`);
    this.index += 1;
  }
  private node<T extends OpenUIExpressionAst>(node: T): T {
    this.nodes += 1;
    if (this.nodes > MAX_NODES) throw new SyntaxError('Expression AST node limit exceeded');
    return node;
  }
  parse(): OpenUIExpressionAst {
    const ast = this.parseTernary(0);
    if (this.peek().type !== 'eof') throw new SyntaxError(`Unexpected token "${this.peek().text}"`);
    return ast;
  }
  private parseTernary(depth: number): OpenUIExpressionAst {
    if (depth > MAX_DEPTH) throw new SyntaxError('Expression nesting depth exceeded');
    const condition = this.parseBinary(0, depth);
    if (!this.isOp('?')) return condition;
    this.consume();
    const consequent = this.parseTernary(depth + 1);
    this.expectOp(':');
    return this.node({ kind: 'ternary', condition, consequent, alternate: this.parseTernary(depth + 1) });
  }
  private parseBinary(level: number, depth: number): OpenUIExpressionAst {
    const ops = BINARY_LEVELS[level];
    if (!ops) return this.parseUnary(depth);
    let left = this.parseBinary(level + 1, depth);
    for (;;) {
      const tok = this.peek();
      if (tok.type !== 'op' || !ops.includes(tok.text)) return left;
      this.consume();
      left = this.node({ kind: 'binary', operator: tok.text, left, right: this.parseBinary(level + 1, depth) });
    }
  }
  private parseUnary(depth: number): OpenUIExpressionAst {
    const tok = this.peek();
    if (tok.type === 'op' && (tok.text === '!' || tok.text === '-' || tok.text === '+')) {
      this.consume();
      return this.node({ kind: 'unary', operator: tok.text as '!' | '-' | '+', operand: this.parseUnary(depth + 1) });
    }
    return this.parsePrimary(depth);
  }
  private parseArgList(depth: number, close: string): OpenUIExpressionAst[] {
    const args: OpenUIExpressionAst[] = [];
    if (this.isOp(close)) { this.consume(); return args; }
    for (;;) {
      args.push(this.parseTernary(depth + 1));
      if (!this.isOp(',')) break;
      this.consume();
    }
    this.expectOp(close);
    return args;
  }
  private parsePrimary(depth: number): OpenUIExpressionAst {
    if (depth > MAX_DEPTH) throw new SyntaxError('Expression nesting depth exceeded');
    const tok = this.consume();
    if (tok.type === 'number' || tok.type === 'string') return this.node({ kind: 'literal', value: (tok.value ?? null) as JsonValue });
    if (tok.type === 'param') return this.node({ kind: 'param', name: tok.text.slice(1) });
    if (tok.type === 'ident') {
      if (tok.text === 'true') return this.node({ kind: 'literal', value: true });
      if (tok.text === 'false') return this.node({ kind: 'literal', value: false });
      if (tok.text === 'null') return this.node({ kind: 'literal', value: null });
      if (tok.text.split('.').some((seg) => FORBIDDEN_KEYS.has(seg))) throw new SyntaxError('Forbidden identifier segment');
      return this.node({ kind: 'identifier', path: tok.text });
    }
    if (tok.type === 'fn') {
      this.expectOp('(');
      return this.node({ kind: 'call', fn: tok.text, args: this.parseArgList(depth, ')') });
    }
    if (tok.type !== 'op') throw new SyntaxError(`Unexpected token "${tok.text}"`);
    if (tok.text === '(') {
      const inner = this.parseTernary(depth + 1);
      this.expectOp(')');
      return inner;
    }
    if (tok.text === '[') return this.node({ kind: 'array', items: this.parseArgList(depth, ']') });
    if (tok.text === '{') {
      const entries: Array<{ key: string; value: OpenUIExpressionAst }> = [];
      const seen = new Set<string>();
      while (!this.isOp('}')) {
        const keyTok = this.consume();
        if (keyTok.type !== 'string' && keyTok.type !== 'ident') throw new SyntaxError('Object key must be a string');
        const key = keyTok.type === 'string' ? String(keyTok.value ?? '') : keyTok.text;
        if (FORBIDDEN_KEYS.has(key) || seen.has(key)) throw new SyntaxError(`Duplicate or unsafe object key "${key}"`);
        seen.add(key);
        this.expectOp(':');
        entries.push({ key, value: this.parseTernary(depth + 1) });
        if (!this.isOp(',')) break;
        this.consume();
      }
      this.expectOp('}');
      return this.node({ kind: 'object', entries });
    }
    throw new SyntaxError(`Unexpected token "${tok.text}"`);
  }
}
export function parseOpenUIExpressionAst(source: string): OpenUIExpressionAst {
  if (typeof source !== 'string' || !source.trim()) throw new SyntaxError('Empty OpenUI expression');
  return new ExpressionParser(tokenize(source.trim())).parse();
}
export function tryParseOpenUIExpressionAst(source: string): OpenUIExpressionAst | null {
  try { return parseOpenUIExpressionAst(source); } catch { return null; }
}
function toJsonValue(value: unknown): JsonValue {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (Array.isArray(value)) return value.map((item) => toJsonValue(item));
  if (isPlainObject(value)) return withoutForbidden(value, (_key, inner) => toJsonValue(inner));
  return null;
}
function followIdentifierPath(current: unknown, segments: readonly string[], index: number): unknown {
  if (index >= segments.length) return current;
  if (Array.isArray(current)) {
    const rest = segments.slice(index);
    const plucked: unknown[] = [];
    for (const item of current) {
      const cell = followIdentifierPath(item, rest, 0);
      if (cell !== undefined) plucked.push(cell);
    }
    return plucked;
  }
  const seg = segments[index] as string;
  if (isPlainObject(current) && Object.hasOwn(current, seg)) return followIdentifierPath(current[seg], segments, index + 1);
  return undefined;
}
export function isTruthyOpenUIExpressionValue(value: unknown): boolean {
  return value !== null && value !== undefined && value !== false && value !== 0 && value !== '';
}
function toFiniteOrZero(value: JsonValue): number {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : 0;
}
export function evaluateOpenUIExpressionAst(astOrSource: OpenUIExpressionAst | string, context: OpenUIExpressionEvalContext = {}): JsonValue {
  let ast: OpenUIExpressionAst;
  if (typeof astOrSource === 'string') {
    try { ast = parseOpenUIExpressionAst(astOrSource); } catch (error) {
      context.onDiagnostic?.({ code: 'runtime-error', message: error instanceof Error ? error.message : 'Invalid OpenUI expression' });
      return null;
    }
  } else ast = astOrSource;
  return evaluateNode(ast, context);
}
function evaluateNode(ast: OpenUIExpressionAst, context: OpenUIExpressionEvalContext): JsonValue {
  switch (ast.kind) {
    case 'literal': return ast.value;
    case 'param': {
      if (FORBIDDEN_KEYS.has(ast.name)) return null;
      const params = context.params;
      return params && Object.hasOwn(params, ast.name) ? (params[ast.name] ?? null) : null;
    }
    case 'identifier': {
      const segments = ast.path.split('.').filter((seg) => seg.length > 0 && !FORBIDDEN_KEYS.has(seg));
      return segments.length === 0 || !context.data ? null : toJsonValue(followIdentifierPath(context.data, segments, 0));
    }
    case 'array': return ast.items.map((item) => evaluateNode(item, context));
    case 'object': {
      const out: Record<string, JsonValue> = {};
      for (const entry of ast.entries) if (!FORBIDDEN_KEYS.has(entry.key)) out[entry.key] = evaluateNode(entry.value, context);
      return out;
    }
    case 'unary': {
      const operand = evaluateNode(ast.operand, context);
      if (ast.operator === '!') return !isTruthyOpenUIExpressionValue(operand);
      const num = toFiniteOrZero(operand);
      return ast.operator === '-' ? -num : num;
    }
    case 'ternary':
      return isTruthyOpenUIExpressionValue(evaluateNode(ast.condition, context))
        ? evaluateNode(ast.consequent, context) : evaluateNode(ast.alternate, context);
    case 'binary': return evaluateBinary(ast.operator, ast.left, ast.right, context);
    case 'call': {
      if (ACTION_TAGS.has(ast.fn)) return null;
      const args = ast.args.map((arg) => evaluateNode(arg, context));
      if (computedDelegate) return computedDelegate(ast.fn, args, context);
      context.onDiagnostic?.({ code: 'unknown-function', fn: ast.fn, message: `Unknown computed function "${ast.fn}"` });
      return null;
    }
    default: return null;
  }
}
function evaluateBinary(operator: string, leftAst: OpenUIExpressionAst, rightAst: OpenUIExpressionAst, context: OpenUIExpressionEvalContext): JsonValue {
  const left = evaluateNode(leftAst, context);
  if (operator === '&&') return isTruthyOpenUIExpressionValue(left) ? evaluateNode(rightAst, context) : false;
  if (operator === '||') return isTruthyOpenUIExpressionValue(left) ? left : evaluateNode(rightAst, context);
  if (operator === '??') return left === null || left === undefined ? evaluateNode(rightAst, context) : left;
  const right = evaluateNode(rightAst, context);
  switch (operator) {
    case '==': return left === right;
    case '!=': return left !== right;
    case '>': return typeof left === 'number' && typeof right === 'number' && left > right;
    case '>=': return typeof left === 'number' && typeof right === 'number' && left >= right;
    case '<': return typeof left === 'number' && typeof right === 'number' && left < right;
    case '<=': return typeof left === 'number' && typeof right === 'number' && left <= right;
    case '+':
      return typeof left === 'string' || typeof right === 'string'
        ? `${left === null ? '' : String(left)}${right === null ? '' : String(right)}` : toFiniteOrZero(left) + toFiniteOrZero(right);
    case '-': return toFiniteOrZero(left) - toFiniteOrZero(right);
    case '*': return toFiniteOrZero(left) * toFiniteOrZero(right);
    case '/': { const divisor = toFiniteOrZero(right); return divisor === 0 ? null : toFiniteOrZero(left) / divisor; }
    case '%': { const divisor = toFiniteOrZero(right); return divisor === 0 ? null : toFiniteOrZero(left) % divisor; }
    default: return null;
  }
}
function walkAst(ast: OpenUIExpressionAst, visit: (node: OpenUIExpressionAst) => void): void {
  visit(ast);
  switch (ast.kind) {
    case 'array': ast.items.forEach((item) => walkAst(item, visit)); break;
    case 'object': ast.entries.forEach((entry) => walkAst(entry.value, visit)); break;
    case 'call': ast.args.forEach((arg) => walkAst(arg, visit)); break;
    case 'unary': walkAst(ast.operand, visit); break;
    case 'binary': walkAst(ast.left, visit); walkAst(ast.right, visit); break;
    case 'ternary': walkAst(ast.condition, visit); walkAst(ast.consequent, visit); walkAst(ast.alternate, visit); break;
    default: break;
  }
}
/** Collects every `$param` name referenced by an AST (used for visibility validation). */
export function collectOpenUIExpressionParamNames(astOrSource: OpenUIExpressionAst | string): readonly string[] {
  const ast = typeof astOrSource === 'string' ? tryParseOpenUIExpressionAst(astOrSource) : astOrSource;
  if (!ast) return [];
  const names = new Set<string>();
  walkAst(ast, (node) => { if (node.kind === 'param') names.add(node.name); });
  return [...names];
}
/** Collects every `@Function` call name referenced by an AST (used for allowlist validation). */
export function collectOpenUIExpressionCallNames(astOrSource: OpenUIExpressionAst | string): readonly string[] {
  const ast = typeof astOrSource === 'string' ? tryParseOpenUIExpressionAst(astOrSource) : astOrSource;
  if (!ast) return [];
  const names = new Set<string>();
  walkAst(ast, (node) => { if (node.kind === 'call') names.add(node.fn); });
  return [...names];
}
/** Compiles any compound condition into declarative `SurfaceVisibilityCondition`s carrying its source. */
export function compileCompoundCondition(conditionText: string): OpenUICompiledConditionPair | null {
  const trimmed = conditionText.trim();
  if (!trimmed) return null;
  const ast = tryParseOpenUIExpressionAst(trimmed);
  if (!ast) return null;
  const param = collectOpenUIExpressionParamNames(ast)[0] ?? 'state';
  return { truthy: { param, operator: 'truthy', expression: trimmed }, falsy: { param, operator: 'falsy', expression: `!(${trimmed})` } };
}
/** Evaluates a stored `SurfaceVisibilityCondition.expression` source against live state. */
export function evaluateOpenUICompoundCondition(expression: string, context: OpenUIExpressionEvalContext): boolean {
  return isTruthyOpenUIExpressionValue(evaluateOpenUIExpressionAst(expression, context));
}
/** Horizon-13 contract alias for compound visibility condition evaluation. */
export const evaluateCompoundVisibilityCondition = evaluateOpenUICompoundCondition;
/** Conservative gate: decides whether a prop string must be evaluated as a zero-eval expression. */
export function isOpenUIExpressionLikeString(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 3 || trimmed.includes('://')) return false;
  if (trimmed.startsWith('!')) return true;
  if (trimmed.startsWith('@') && trimmed.includes('(')) return true;
  if (trimmed.includes('?') && trimmed.includes(':')) return true;
  return /(?:^|[^!=<>])(?:==|!=|>=|<=|&&|\|\||\?\?)(?:[^=]|$)/u.test(trimmed);
}
