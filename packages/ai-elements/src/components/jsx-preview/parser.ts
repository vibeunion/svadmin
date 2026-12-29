import { Parser, type Node as AcornNode } from 'acorn';
import jsx from 'acorn-jsx';
import type { Component, Snippet } from 'svelte';
import type { TObject } from 'typebox';
import {
  decodeGeneratedObjectProps,
  type GeneratedComponentSchemaProps,
} from '../../generated-components.js';
import { completeJsxTags } from './completeJsxTags.js';

export interface JSXPreviewComponentProps {
  children?: Snippet;
}

export type JSXPreviewSchemaProps<Schema extends TObject> =
  GeneratedComponentSchemaProps<Schema> & JSXPreviewComponentProps;

type RuntimeJSXPreviewComponentProps = Record<string, unknown> & JSXPreviewComponentProps;

export interface JSXPreviewSvelteComponentDefinition<Schema extends TObject = TObject> {
  readonly component: Component<JSXPreviewSchemaProps<Schema>>;
  readonly schema: Schema;
}

export interface JSXPreviewSnippetDefinition<Schema extends TObject = TObject> {
  readonly snippet: Snippet<[JSXPreviewSchemaProps<Schema>]>;
  readonly schema: Schema;
}

export type JSXPreviewComponentDefinition =
  | { readonly component: Component<never>; readonly schema: TObject }
  | { readonly snippet: Snippet<[never]>; readonly schema: TObject };

export type JSXPreviewComponents = Record<string, JSXPreviewComponentDefinition>;
export type JSXPreviewBindings = Record<string, unknown>;

export type JSXPreviewNode = JSXPreviewTextNode | JSXPreviewElementNode;

export interface JSXPreviewTextNode {
  type: 'text';
  value: string;
}

export interface JSXPreviewElementNode {
  type: 'element';
  name: string;
  target: JSXPreviewElementTarget;
  props: Record<string, unknown>;
  children: JSXPreviewNode[];
}

export type JSXPreviewElementTarget =
  | { type: 'intrinsic'; tag: keyof HTMLElementTagNameMap }
  | { type: 'component'; component: Component<RuntimeJSXPreviewComponentProps>; schema: TObject }
  | { type: 'snippet'; snippet: Snippet<[RuntimeJSXPreviewComponentProps]>; schema: TObject };

export type JSXPreviewParseResult =
  | { ok: true; nodes: JSXPreviewNode[] }
  | { ok: false; error: Error };

interface ParsedAttribute {
  name: string;
  value: unknown;
  expression: boolean;
}

export interface JSXPreviewParserOptions {
  bindings?: JSXPreviewBindings;
  components?: JSXPreviewComponents;
  /** 流式模式下在交给 Acorn-JSX 解析前自动补齐未闭合标签与未完结属性/表达式。 */
  isStreaming?: boolean;
}

const INTRINSIC_TAGS = new Set<keyof HTMLElementTagNameMap>([
  'a', 'abbr', 'address', 'article', 'aside', 'b', 'blockquote', 'br', 'button',
  'caption', 'cite', 'code', 'col', 'colgroup', 'data', 'datalist', 'dd', 'del',
  'details', 'dfn', 'dialog', 'div', 'dl', 'dt', 'em', 'fieldset', 'figcaption',
  'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr',
  'i', 'img', 'input', 'ins', 'kbd', 'label', 'legend', 'li', 'main', 'mark',
  'menu', 'meter', 'nav', 'ol', 'optgroup', 'option', 'output', 'p', 'picture',
  'pre', 'progress', 'q', 's', 'samp', 'section', 'select', 'small', 'source',
  'span', 'strong', 'sub', 'summary', 'sup', 'table', 'tbody', 'td', 'textarea',
  'tfoot', 'th', 'thead', 'time', 'tr', 'u', 'ul', 'var', 'wbr',
]);

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr',
]);

const BLOCKED_ATTRIBUTE_NAMES = new Set([
  '__proto__', 'autofocus', 'children', 'command', 'commandfor', 'constructor',
  'dangerouslysetinnerhtml', 'formaction', 'innerhtml', 'outerhtml',
  'popovertarget', 'popovertargetaction', 'prototype', 'srcdoc', 'style',
]);

// Generated JSX must not associate controls with a host form or target host labels.
const NEUTRALIZED_FORM_ATTRIBUTE_NAMES = new Set([
  'form', 'formenctype', 'formmethod', 'formnovalidate', 'formtarget', 'name',
  'for', 'htmlfor',
]);

const URL_ATTRIBUTE_NAMES = new Set(['action', 'cite', 'href', 'poster', 'src']);

const ATTRIBUTE_ALIASES: Record<string, string> = {
  autoComplete: 'autocomplete',
  autoPlay: 'autoplay',
  className: 'class',
  colSpan: 'colspan',
  dateTime: 'datetime',
  htmlFor: 'for',
  maxLength: 'maxlength',
  minLength: 'minlength',
  readOnly: 'readonly',
  rowSpan: 'rowspan',
  tabIndex: 'tabindex',
};

const EVENT_ALIASES: Record<string, string> = {
  onDoubleClick: 'ondblclick',
};

const ALLOWED_EVENTS = new Set([
  'onblur', 'onchange', 'onclick', 'ondblclick', 'onfocus', 'oninput', 'onkeydown',
  'onkeypress', 'onkeyup', 'onmousedown', 'onmouseenter', 'onmouseleave',
  'onmousemove', 'onmouseout', 'onmouseover', 'onmouseup', 'onpointercancel',
  'onpointerdown', 'onpointerenter', 'onpointerleave', 'onpointermove',
  'onpointerup', 'onsubmit', 'ontouchcancel', 'ontouchend', 'ontouchmove',
  'ontouchstart',
]);

const FORBIDDEN_PATH_PARTS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_AST_DEPTH = 64;

let cachedAcornJsxParser: typeof Parser | null = null;

function getAcornJsxParser(): typeof Parser {
  if (cachedAcornJsxParser === null) {
    cachedAcornJsxParser = Parser.extend(jsx());
  }
  return cachedAcornJsxParser;
}

interface EstreeNode extends AcornNode {
  readonly [key: string]: unknown;
}

export function defineJSXPreviewComponent<const Schema extends TObject>(
  definition: JSXPreviewSvelteComponentDefinition<Schema>,
): JSXPreviewSvelteComponentDefinition<Schema> {
  return definition;
}

export function defineJSXPreviewSnippet<const Schema extends TObject>(
  definition: JSXPreviewSnippetDefinition<Schema>,
): JSXPreviewSnippetDefinition<Schema> {
  return definition;
}

/**
 * 将 HTML 风格未自闭合的 void 标签（如 `<br>`、`<input type="text">`）归一化为 `<br />`，
 * 以便标准 `acorn-jsx` 解析器在非自闭合 HTML void 元素上保持与浏览器一致的容错行为。
 */
function normalizeBareVoidTags(input: string): string {
  let out = '';
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (ch === '{') {
      const exprEnd = skipBalancedBraces(input, i);
      out += input.slice(i, exprEnd);
      i = exprEnd;
      continue;
    }
    if (ch !== '<' || input[i + 1] === '/' || input[i + 1] === '!' || input[i + 1] === '>') {
      out += ch;
      i += 1;
      continue;
    }
    const nameMatch = /^<\s*([A-Za-z][A-Za-z0-9_$.-]*)/u.exec(input.slice(i));
    if (!nameMatch) {
      out += ch;
      i += 1;
      continue;
    }
    const tagName = (nameMatch[1] ?? '').toLowerCase();
    const tagEnd = findTagCloseIndex(input, i + 1);
    if (tagEnd < 0) {
      out += input.slice(i);
      break;
    }
    const rawTag = input.slice(i, tagEnd + 1);
    if (VOID_TAGS.has(tagName) && !/\/\s*>$/u.test(rawTag)) {
      const afterTag = input.slice(tagEnd + 1);
      const hasExplicitClose = new RegExp(`^\\s*<\\/\\s*${tagName}\\s*>`, 'iu').test(afterTag);
      if (!hasExplicitClose) {
        out += `${rawTag.slice(0, -1)} />`;
        i = tagEnd + 1;
        continue;
      }
    }
    out += rawTag;
    i = tagEnd + 1;
  }
  return out;
}

function skipBalancedBraces(input: string, start: number): number {
  let i = start + 1;
  let depth = 0;
  let quote = '';
  while (i < input.length) {
    const c = input[i] ?? '';
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'" || c === '`') {
      quote = c;
    } else if (c === '{') {
      depth += 1;
    } else if (c === '}') {
      if (depth === 0) return i + 1;
      depth -= 1;
    }
    i += 1;
  }
  return input.length;
}

function findTagCloseIndex(input: string, start: number): number {
  let i = start;
  let quote = '';
  while (i < input.length) {
    const c = input[i] ?? '';
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'") {
      quote = c;
    } else if (c === '{') {
      i = skipBalancedBraces(input, i);
      continue;
    } else if (c === '>') {
      return i;
    }
    i += 1;
  }
  return -1;
}

export function parseJSXPreview(
  source: string,
  options: JSXPreviewParserOptions = {},
): JSXPreviewParseResult {
  try {
    const effectiveSource = options.isStreaming ? completeJsxTags(source) : source;
    return {
      ok: true,
      nodes: new JSXParser(effectiveSource, {
        bindings: options.bindings ?? {},
        components: options.components ?? {},
        isStreaming: options.isStreaming ?? false,
      }).parse(),
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

/**
 * 基于 `acorn` + `acorn-jsx` 的零执行（Zero-Eval）JSX 预览 AST 解析器。
 */
export class JSXParser {
  constructor(
    private readonly source: string,
    private readonly options: Required<JSXPreviewParserOptions>,
  ) {}

  parse(): JSXPreviewNode[] {
    if (this.source.length === 0) return [];
    const normalized = normalizeBareVoidTags(this.source);
    const wrapped = `<>${normalized}</>`;
    const AcornJsx = getAcornJsxParser();
    const rootExpr = AcornJsx.parseExpressionAt(wrapped, 0, {
      ecmaVersion: 'latest',
      sourceType: 'module',
    }) as EstreeNode;

    if (rootExpr.type !== 'JSXFragment' || rootExpr.end !== wrapped.length) {
      throw new Error('Unexpected trailing JSX');
    }

    return this.convertChildren((rootExpr['children'] as readonly EstreeNode[] | undefined) ?? [], 0);
  }

  private convertChildren(children: readonly EstreeNode[], depth: number): JSXPreviewNode[] {
    if (depth > MAX_AST_DEPTH) throw new Error('JSX nesting depth exceeded limit');
    const nodes: JSXPreviewNode[] = [];

    for (const child of children) {
      if (child.type === 'JSXText') {
        const text = typeof child['value'] === 'string' ? child['value'] : '';
        if (text.length > 0) {
          nodes.push({ type: 'text', value: text });
        }
        continue;
      }
      if (child.type === 'JSXFragment') {
        const inner = (child['children'] as readonly EstreeNode[] | undefined) ?? [];
        nodes.push(...this.convertChildren(inner, depth + 1));
        continue;
      }
      if (child.type === 'JSXElement') {
        nodes.push(this.convertElement(child, depth + 1));
        continue;
      }
      if (child.type === 'JSXExpressionContainer') {
        const expr = child['expression'] as EstreeNode | undefined;
        if (!expr || expr.type === 'JSXEmptyExpression') continue;
        const evaluated = evaluateEstreeExpression(expr, this.options.bindings, depth + 1);
        this.appendExpressionChildren(nodes, evaluated);
        continue;
      }
      throw new Error(`Unsupported JSX child node: ${child.type}`);
    }

    return nodes;
  }

  private convertElement(elementNode: EstreeNode, depth: number): JSXPreviewElementNode {
    const opening = elementNode['openingElement'] as EstreeNode;
    const name = readJsxElementName(opening['name'] as EstreeNode);
    const target = this.resolveTarget(name);
    const rawAttributes = (opening['attributes'] as readonly EstreeNode[] | undefined) ?? [];
    const parsedAttributes: ParsedAttribute[] = [];

    for (const attrNode of rawAttributes) {
      if (attrNode.type === 'JSXSpreadAttribute') {
        throw new Error('JSX spread attributes are not supported');
      }
      if (attrNode.type !== 'JSXAttribute') {
        throw new Error(`Unsupported JSX attribute node: ${attrNode.type}`);
      }
      const attrName = readJsxAttributeName(attrNode['name'] as EstreeNode);
      const valNode = attrNode['value'] as EstreeNode | null | undefined;
      if (valNode === null || valNode === undefined) {
        parsedAttributes.push({ name: attrName, value: true, expression: false });
      } else if (valNode.type === 'Literal') {
        parsedAttributes.push({ name: attrName, value: valNode['value'], expression: false });
      } else if (valNode.type === 'JSXExpressionContainer') {
        const innerExpr = valNode['expression'] as EstreeNode | undefined;
        if (!innerExpr || innerExpr.type === 'JSXEmptyExpression') {
          throw new Error(`Attribute ${attrName} cannot use an empty JSX expression`);
        }
        const evaluated = evaluateEstreeExpression(innerExpr, this.options.bindings, depth + 1);
        parsedAttributes.push({ name: attrName, value: evaluated, expression: true });
      } else {
        throw new Error(`Attribute ${attrName} must use a quoted or expression value`);
      }
    }

    const props = decodeTargetProps(target, sanitizeProps(target, parsedAttributes));
    const intrinsicVoid = target.type === 'intrinsic' && VOID_TAGS.has(target.tag);
    const selfClosing = Boolean(opening['selfClosing']);
    const rawChildren = (elementNode['children'] as readonly EstreeNode[] | undefined) ?? [];
    const children = selfClosing || intrinsicVoid ? [] : this.convertChildren(rawChildren, depth);

    return { type: 'element', name, target, props, children };
  }

  private appendExpressionChildren(nodes: JSXPreviewNode[], value: unknown): void {
    if (Array.isArray(value)) {
      for (const entry of value) this.appendExpressionChildren(nodes, entry);
      return;
    }
    if (value === null || value === undefined || typeof value === 'boolean') return;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint') {
      nodes.push({ type: 'text', value: String(value) });
      return;
    }
    throw new Error('JSX children bindings must resolve to text, numbers, or arrays of those values');
  }

  private resolveTarget(name: string): JSXPreviewElementTarget {
    if (name === name.toLowerCase()) {
      if (!INTRINSIC_TAGS.has(name as keyof HTMLElementTagNameMap)) {
        throw new Error(`Unsupported intrinsic element: ${name}`);
      }
      return { type: 'intrinsic', tag: name as keyof HTMLElementTagNameMap };
    }

    if (!Object.hasOwn(this.options.components, name)) {
      throw new Error(`Unknown JSX component: ${name}`);
    }
    const definition = this.options.components[name];
    if (
      definition &&
      typeof definition === 'object' &&
      'component' in definition &&
      typeof definition.component === 'function' &&
      isObjectSchema(definition.schema)
    ) {
      return {
        type: 'component',
        component: definition.component as Component<RuntimeJSXPreviewComponentProps>,
        schema: definition.schema,
      };
    }
    if (
      definition &&
      typeof definition === 'object' &&
      'snippet' in definition &&
      typeof definition.snippet === 'function' &&
      isObjectSchema(definition.schema)
    ) {
      return {
        type: 'snippet',
        snippet: definition.snippet as Snippet<[RuntimeJSXPreviewComponentProps]>,
        schema: definition.schema,
      };
    }
    throw new Error(`Invalid JSX component definition: ${name}`);
  }
}

function readJsxElementName(node: EstreeNode): string {
  if (node.type === 'JSXIdentifier') {
    return String(node['name'] ?? '');
  }
  if (node.type === 'JSXMemberExpression') {
    const obj = readJsxElementName(node['object'] as EstreeNode);
    const prop = readJsxElementName(node['property'] as EstreeNode);
    if (FORBIDDEN_PATH_PARTS.has(obj) || FORBIDDEN_PATH_PARTS.has(prop)) {
      throw new Error(`Unsafe JSX element name: ${obj}.${prop}`);
    }
    return `${obj}.${prop}`;
  }
  if (node.type === 'JSXNamespacedName') {
    const ns = readJsxElementName(node['namespace'] as EstreeNode);
    const local = readJsxElementName(node['name'] as EstreeNode);
    throw new Error(`JSX namespaced elements are not supported: ${ns}:${local}`);
  }
  throw new Error(`Unsupported JSX element name node: ${node.type}`);
}

function readJsxAttributeName(node: EstreeNode): string {
  if (node.type === 'JSXIdentifier') {
    return String(node['name'] ?? '');
  }
  if (node.type === 'JSXNamespacedName') {
    const ns = readJsxElementName(node['namespace'] as EstreeNode);
    const local = readJsxElementName(node['name'] as EstreeNode);
    return `${ns}:${local}`;
  }
  throw new Error(`Unsupported JSX attribute name node: ${node.type}`);
}

/**
 * 基于 `acorn` ESTree 严格白名单的数据绑定表达式求值器：禁止函数调用、赋值、原型链遍历及隐式 `toString` 小工具触发。
 */
export class SafeExpressionParser {
  constructor(
    private readonly source: string,
    private readonly bindings: JSXPreviewBindings,
  ) {}

  parse(): unknown {
    const trimmed = this.source.trim();
    if (!trimmed) throw new Error('Empty JSX expression');
    const AcornJsx = getAcornJsxParser();
    const expr = AcornJsx.parseExpressionAt(trimmed, 0, {
      ecmaVersion: 'latest',
      sourceType: 'module',
    }) as EstreeNode;
    if (expr.end !== trimmed.length) {
      throw new Error('Unsupported trailing tokens in JSX expression');
    }
    return evaluateEstreeExpression(expr, this.bindings, 0);
  }
}

function isSafePrimitive(val: unknown): val is string | number | boolean | null | undefined {
  return (
    val === null ||
    val === undefined ||
    typeof val === 'string' ||
    typeof val === 'boolean' ||
    (typeof val === 'number' && Number.isFinite(val))
  );
}

function evaluateEstreeExpression(node: EstreeNode, bindings: JSXPreviewBindings, depth: number): unknown {
  if (depth > MAX_AST_DEPTH) {
    throw new Error('JSX expression exceeded maximum AST depth');
  }

  switch (node.type) {
    case 'Literal': {
      if ('regex' in node && node['regex']) {
        throw new Error('RegExp literals are not supported in JSX expressions');
      }
      const val = node['value'];
      if (typeof val === 'number' && !Number.isFinite(val)) {
        throw new Error('Number literal must be finite');
      }
      return val;
    }

    case 'Identifier': {
      const name = String(node['name'] ?? '');
      if (name === 'undefined') return undefined;
      if (FORBIDDEN_PATH_PARTS.has(name) || !Object.hasOwn(bindings, name)) {
        throw new Error(`Unknown binding: ${name}`);
      }
      return bindings[name];
    }

    case 'ChainExpression':
      return evaluateEstreeExpression(node['expression'] as EstreeNode, bindings, depth + 1);

    case 'MemberExpression': {
      const targetObj = evaluateEstreeExpression(node['object'] as EstreeNode, bindings, depth + 1);
      if (Boolean(node['optional']) && (targetObj === null || targetObj === undefined)) {
        return undefined;
      }
      let keyStr: string;
      if (node['computed']) {
        const keyVal = evaluateEstreeExpression(node['property'] as EstreeNode, bindings, depth + 1);
        if (typeof keyVal !== 'string' && !(typeof keyVal === 'number' && Number.isFinite(keyVal))) {
          throw new Error('Computed JSX member key must be a string or finite number');
        }
        keyStr = String(keyVal);
      } else {
        const propNode = node['property'] as EstreeNode;
        if (propNode.type !== 'Identifier') {
          throw new Error('Unsupported member property node');
        }
        keyStr = String(propNode['name'] ?? '');
      }
      return readOwnProperty(targetObj, keyStr);
    }

    case 'UnaryExpression': {
      const op = String(node['operator'] ?? '');
      const arg = evaluateEstreeExpression(node['argument'] as EstreeNode, bindings, depth + 1);
      if (op === '!') return !arg;
      if (op === '-' || op === '+') {
        if (typeof arg !== 'number' || !Number.isFinite(arg)) {
          throw new Error(`Unary ${op} requires a finite number operand`);
        }
        const num = op === '-' ? -arg : +arg;
        if (!Number.isFinite(num)) throw new Error('Number literal must be finite');
        return num;
      }
      throw new Error(`Unsupported unary operator in JSX expression: ${op}`);
    }

    case 'ArrayExpression': {
      const elements = (node['elements'] as readonly (EstreeNode | null)[] | undefined) ?? [];
      return elements.map((el) => {
        if (!el) return undefined;
        if (el.type === 'SpreadElement') {
          throw new Error('Spread elements are not supported in JSX array expressions');
        }
        return evaluateEstreeExpression(el, bindings, depth + 1);
      });
    }

    case 'ObjectExpression': {
      const properties = (node['properties'] as readonly EstreeNode[] | undefined) ?? [];
      const result: Record<string, unknown> = {};
      for (const prop of properties) {
        if (prop.type !== 'Property' || prop['kind'] !== 'init' || Boolean(prop['method'])) {
          throw new Error('Unsupported property syntax in JSX object expression');
        }
        let key: string;
        const keyNode = prop['key'] as EstreeNode;
        if (prop['computed']) {
          const evaluatedKey = evaluateEstreeExpression(keyNode, bindings, depth + 1);
          if (typeof evaluatedKey !== 'string' && !(typeof evaluatedKey === 'number' && Number.isFinite(evaluatedKey))) {
            throw new Error('Unsafe computed object key');
          }
          key = String(evaluatedKey);
        } else if (keyNode.type === 'Identifier') {
          key = String(keyNode['name'] ?? '');
        } else if (keyNode.type === 'Literal' && (typeof keyNode['value'] === 'string' || typeof keyNode['value'] === 'number')) {
          key = String(keyNode['value']);
        } else {
          throw new Error('Unsupported object key in JSX expression');
        }
        if (FORBIDDEN_PATH_PARTS.has(key)) {
          throw new Error(`Unsafe object key: ${key}`);
        }
        result[key] = evaluateEstreeExpression(prop['value'] as EstreeNode, bindings, depth + 1);
      }
      return result;
    }

    case 'TemplateLiteral': {
      const quasis = (node['quasis'] as readonly EstreeNode[] | undefined) ?? [];
      const expressions = (node['expressions'] as readonly EstreeNode[] | undefined) ?? [];
      let out = '';
      for (let i = 0; i < quasis.length; i += 1) {
        const cooked = (quasis[i]?.['value'] as { cooked?: string | null } | undefined)?.cooked ?? '';
        out += cooked;
        if (i < expressions.length) {
          const expression = expressions[i];
          if (expression === undefined) throw new Error('Template literal interpolation is missing');
          const val = evaluateEstreeExpression(expression, bindings, depth + 1);
          if (!isSafePrimitive(val)) {
            throw new Error('Template literal interpolations must resolve to primitive values');
          }
          out += String(val ?? '');
        }
      }
      return out;
    }

    case 'LogicalExpression': {
      const op = String(node['operator'] ?? '');
      const left = evaluateEstreeExpression(node['left'] as EstreeNode, bindings, depth + 1);
      if (op === '&&') return left ? evaluateEstreeExpression(node['right'] as EstreeNode, bindings, depth + 1) : left;
      if (op === '||') return left ? left : evaluateEstreeExpression(node['right'] as EstreeNode, bindings, depth + 1);
      if (op === '??') {
        return left !== null && left !== undefined
          ? left
          : evaluateEstreeExpression(node['right'] as EstreeNode, bindings, depth + 1);
      }
      throw new Error(`Unsupported logical operator: ${op}`);
    }

    case 'ConditionalExpression': {
      const test = evaluateEstreeExpression(node['test'] as EstreeNode, bindings, depth + 1);
      const branch = test ? (node['consequent'] as EstreeNode) : (node['alternate'] as EstreeNode);
      return evaluateEstreeExpression(branch, bindings, depth + 1);
    }

    case 'BinaryExpression': {
      const op = String(node['operator'] ?? '');
      const left = evaluateEstreeExpression(node['left'] as EstreeNode, bindings, depth + 1);
      const right = evaluateEstreeExpression(node['right'] as EstreeNode, bindings, depth + 1);
      if (!isSafePrimitive(left) || !isSafePrimitive(right)) {
        throw new Error('Binary operators in JSX expressions require primitive operands');
      }
      if (op === '===') return left === right;
      if (op === '!==') return left !== right;
      if (op === '==') return left == right;
      if (op === '!=') return left != right;
      if (op === '+' && (typeof left === 'string' || typeof right === 'string')) {
        return `${String(left ?? '')}${String(right ?? '')}`;
      }
      if (typeof left === 'number' && typeof right === 'number') {
        if (op === '+') return left + right;
        if (op === '-') return left - right;
        if (op === '*') return left * right;
        if (op === '/') {
          if (right === 0) throw new Error('Division by zero in JSX expression');
          return left / right;
        }
        if (op === '%') {
          if (right === 0) throw new Error('Modulo by zero in JSX expression');
          return left % right;
        }
        if (op === '<') return left < right;
        if (op === '<=') return left <= right;
        if (op === '>') return left > right;
        if (op === '>=') return left >= right;
      }
      throw new Error(`Unsupported binary operator or operand types: ${op}`);
    }

    default:
      throw new Error(`Executable or unsupported JSX expression node: ${node.type}`);
  }
}

function decodeTargetProps(target: JSXPreviewElementTarget, props: Record<string, unknown>): Record<string, unknown> {
  return target.type === 'intrinsic' ? props : decodeGeneratedObjectProps(target.schema, props);
}

function isObjectSchema(value: unknown): value is TObject {
  return Boolean(
    value && typeof value === 'object' &&
    (value as { type?: unknown }).type === 'object' &&
    typeof (value as { properties?: unknown }).properties === 'object' &&
    (value as { properties?: unknown }).properties !== null,
  );
}

function sanitizeProps(target: JSXPreviewElementTarget, attributes: ParsedAttribute[]): Record<string, unknown> {
  const props: Record<string, unknown> = {};
  const intrinsic = target.type === 'intrinsic';

  for (const attribute of attributes) {
    const lowerName = attribute.name.toLowerCase();
    if (attribute.name.includes(':') || attribute.name.includes('.')) {
      throw new Error(`JSX directives and namespaced attributes are not supported: ${attribute.name}`);
    }
    if (BLOCKED_ATTRIBUTE_NAMES.has(lowerName)) throw new Error(`Unsafe JSX attribute: ${attribute.name}`);
    if (intrinsic && NEUTRALIZED_FORM_ATTRIBUTE_NAMES.has(lowerName)) continue;

    const eventName = intrinsic ? normalizeEventName(attribute.name) : null;
    if (eventName) {
      if (!ALLOWED_EVENTS.has(eventName) || !attribute.expression || typeof attribute.value !== 'function') {
        throw new Error(`Event attribute ${attribute.name} must reference an allowed function binding`);
      }
      props[eventName] = attribute.value;
      continue;
    }

    if (intrinsic && typeof attribute.value === 'function') {
      throw new Error(`Function bindings are only allowed for event attributes: ${attribute.name}`);
    }
    if (intrinsic && attribute.value !== null && attribute.value !== undefined && !['string', 'number', 'boolean'].includes(typeof attribute.value)) {
      throw new Error(`Intrinsic attribute ${attribute.name} must resolve to a primitive value`);
    }

    const normalizedName = intrinsic ? (ATTRIBUTE_ALIASES[attribute.name] ?? attribute.name) : attribute.name;
    if (Object.hasOwn(props, normalizedName)) throw new Error(`Duplicate JSX attribute: ${normalizedName}`);
    props[normalizedName] = URL_ATTRIBUTE_NAMES.has(normalizedName.toLowerCase())
      ? sanitizeUrlAttribute(normalizedName, attribute.value)
      : attribute.value;
  }

  if (intrinsic && target.tag === 'button') props['type'] = 'button';
  if (intrinsic && target.tag === 'input' && typeof props['type'] === 'string' && ['submit', 'reset', 'image'].includes(props['type'].toLowerCase())) {
    props['type'] = 'text';
  }
  if (intrinsic && target.tag === 'img' && props['alt'] === undefined) props['alt'] = '';
  if (intrinsic && target.tag === 'a' && props['target'] === '_blank') props['rel'] = mergeRel(props['rel']);
  if (intrinsic && target.tag === 'form') {
    delete props['onsubmit'];
    delete props['action'];
  }
  return props;
}

function normalizeEventName(name: string): string | null {
  if (EVENT_ALIASES[name]) return EVENT_ALIASES[name];
  return /^on[A-Za-z]/u.test(name) ? `on${name.slice(2).toLowerCase()}` : null;
}

function sanitizeUrlAttribute(name: string, value: unknown): unknown {
  if (value === undefined || value === null || value === '') return value;
  if (typeof value !== 'string') throw new Error(`URL attribute ${name} must resolve to a string`);
  let normalizedUrl = '';
  for (const ch of value.trim()) {
    if (ch.charCodeAt(0) > 0x20) normalizedUrl += ch;
  }
  if (/^(?:javascript|vbscript|data):/iu.test(normalizedUrl)) throw new Error(`Unsafe URL in JSX attribute: ${name}`);
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/u.test(normalizedUrl) && !/^(?:https?|mailto|tel|blob):/iu.test(normalizedUrl)) {
    throw new Error(`Unsupported URL protocol in JSX attribute: ${name}`);
  }
  return value.trim();
}

function mergeRel(value: unknown): string {
  const values = new Set(typeof value === 'string' ? value.split(/\s+/u).filter(Boolean) : []);
  values.add('noopener');
  values.add('noreferrer');
  return [...values].join(' ');
}

function readOwnProperty(value: unknown, key: string): unknown {
  if (FORBIDDEN_PATH_PARTS.has(key) || (typeof value !== 'object' && typeof value !== 'function') || value === null || !Object.hasOwn(value, key)) {
    throw new Error('Unsafe binding path');
  }
  return (value as Record<string, unknown>)[key];
}
