import { createSurfaceCatalogManifest } from './agent-contract.js';
import { isJsonValue } from './json.js';
import {
  SURFACE_LIMITS,
  type JsonValue,
  type SurfaceBinding,
  type SurfaceCatalog,
  type SurfaceDataSource,
  type SurfaceGridSpan,
  type SurfaceValidationIssue,
} from './types.js';

export const SURFACE_DSL_VERSION = 'surface-dsl/v1' as const;
export const SURFACE_DSL_FENCE_TAG = 'surface-dsl' as const;

export const SURFACE_DSL_LIMITS = Object.freeze({
  maxCharacters: 131_072,
  maxStatementCharacters: 32_768,
  maxStatements: 128,
  maxDepth: 32,
  maxTokensPerStatement: 12_000,
  maxRootReferences: 32,
});

export type SurfaceDslErrorCode = 'syntax' | 'limit' | 'unsupported' | 'invalid_surface' | 'closed';

export class SurfaceDslError extends Error {
  readonly code: SurfaceDslErrorCode;
  readonly issues?: readonly SurfaceValidationIssue[];

  constructor(code: SurfaceDslErrorCode, message: string, issues?: readonly SurfaceValidationIssue[]) {
    super(message);
    this.name = 'SurfaceDslError';
    this.code = code;
    if (issues !== undefined) this.issues = issues;
  }
}

export interface DslRefToken {
  readonly kind: 'ref';
  readonly name: string;
}

export type DslArgValue = JsonValue | DslRefToken | readonly DslArgValue[];

export interface ParsedDslStatement {
  readonly name: string;
  readonly callName: string;
  readonly args: readonly DslArgValue[];
}

export const DSL_IDENTIFIER_RE = /^[A-Za-z_][A-Za-z0-9_]*$/u;
export const DSL_FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

function toPascalCallName(widgetType: string): string {
  const pascal = widgetType
    .split(/[^A-Za-z0-9]+/u)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  if (!/^[A-Z][A-Za-z0-9]*$/u.test(pascal) || ['Surface', 'Source', 'CannotFulfill'].includes(pascal)) {
    throw new Error(`Widget type "${widgetType}" cannot be mapped to a unique Surface DSL call name`);
  }
  return pascal;
}

export function buildSurfaceDslCallMap(catalog: SurfaceCatalog): ReadonlyMap<string, string> {
  createSurfaceCatalogManifest(catalog);
  const map = new Map<string, string>();
  for (const widget of catalog.widgets) {
    const callName = toPascalCallName(widget.type);
    if (map.has(callName)) {
      throw new Error(`Duplicate Surface DSL call name "${callName}" for widget "${widget.type}"`);
    }
    map.set(callName, widget.type);
  }
  return map;
}

export function isDslRefToken(value: unknown): value is DslRefToken {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value) && (value as DslRefToken).kind === 'ref');
}

export function isValidDslGridSpan(value: unknown): value is SurfaceGridSpan {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12;
}

export function isValidDslDataSource(value: unknown): value is SurfaceDataSource {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !isJsonValue(value)) return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate['id'] !== 'string' || typeof candidate['resource'] !== 'string') return false;
  if (candidate['type'] === 'resource-one') {
    return typeof candidate['recordId'] === 'string' || typeof candidate['recordId'] === 'number';
  }
  if (candidate['type'] !== 'resource-list') return false;
  if (candidate['pageSize'] !== undefined && typeof candidate['pageSize'] !== 'number') return false;
  return true;
}

export function isValidDslBinding(value: unknown): value is SurfaceBinding {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !isJsonValue(value)) return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate['sourceId'] !== 'string' || !candidate['sourceId']) return false;
  if (candidate['pointer'] !== undefined && typeof candidate['pointer'] !== 'string') return false;
  const keys = Object.keys(candidate);
  return keys.every((key) => key === 'sourceId' || key === 'pointer');
}

function tokenizeStatement(text: string): string[] {
  const tokens: string[] = [];
  const lexer = /\s+|"(?:[^"\\]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"|-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|[A-Za-z_][A-Za-z0-9_]*|[=(),[\]{}:]/uy;
  let offset = 0;
  while (offset < text.length) {
    lexer.lastIndex = offset;
    const match = lexer.exec(text);
    if (!match) {
      throw new SurfaceDslError('syntax', 'Surface DSL allows only static component declarations and JSON literals');
    }
    offset = lexer.lastIndex;
    const raw = match[0];
    if (raw.trim().length > 0) {
      tokens.push(raw);
      if (tokens.length > SURFACE_DSL_LIMITS.maxTokensPerStatement) {
        throw new SurfaceDslError('limit', 'Surface DSL statement exceeds token limit');
      }
    }
  }
  return tokens;
}

export function parseDslStatementTokens(
  text: string,
  allowedCalls: ReadonlySet<string>,
): ParsedDslStatement {
  const tokens = tokenizeStatement(text);
  let cursor = 0;

  function take(expected: string): void {
    const actual = tokens[cursor++];
    if (actual !== expected) {
      throw new SurfaceDslError('syntax', `Expected "${expected}" in Surface DSL statement`);
    }
  }

  function parseJsonValue(depth: number): JsonValue {
    if (depth > SURFACE_DSL_LIMITS.maxDepth) {
      throw new SurfaceDslError('limit', 'Surface DSL nesting depth exceeded');
    }
    const token = tokens[cursor++];
    if (token === undefined) {
      throw new SurfaceDslError('syntax', 'Unexpected end of Surface DSL expression');
    }
    if (token.startsWith('"') || /^(?:-?[0-9]|true$|false$|null$)/u.test(token)) {
      const parsed: unknown = JSON.parse(token);
      if (typeof parsed === 'number' && !Number.isFinite(parsed)) {
        throw new SurfaceDslError('syntax', 'Numbers in Surface DSL must be finite');
      }
      return parsed as JsonValue;
    }
    if (token === '[') {
      const items: JsonValue[] = [];
      if (tokens[cursor] !== ']') {
        for (;;) {
          items.push(parseJsonValue(depth + 1));
          if (tokens[cursor] !== ',') break;
          cursor += 1;
        }
      }
      take(']');
      return items;
    }
    if (token === '{') {
      const obj: Record<string, JsonValue> = {};
      const seenKeys = new Set<string>();
      if (tokens[cursor] !== '}') {
        for (;;) {
          const keyToken = tokens[cursor++];
          if (!keyToken || !keyToken.startsWith('"')) {
            throw new SurfaceDslError('syntax', 'Object keys in Surface DSL must be double-quoted JSON strings');
          }
          const key = JSON.parse(keyToken) as string;
          if (DSL_FORBIDDEN_KEYS.has(key) || seenKeys.has(key)) {
            throw new SurfaceDslError('syntax', `Duplicate or unsafe object key "${key}"`);
          }
          seenKeys.add(key);
          take(':');
          obj[key] = parseJsonValue(depth + 1);
          if (tokens[cursor] !== ',') break;
          cursor += 1;
        }
      }
      take('}');
      return obj;
    }
    throw new SurfaceDslError('unsupported', 'References and nested calls are not permitted inside literal props');
  }

  function parseTopArg(allowRefArray: boolean): DslArgValue {
    const next = tokens[cursor];
    if (next === undefined) {
      throw new SurfaceDslError('syntax', 'Missing argument in Surface DSL call');
    }
    if (allowRefArray && next === '[') {
      cursor += 1;
      const refs: DslRefToken[] = [];
      if (tokens[cursor] !== ']') {
        for (;;) {
          const refToken = tokens[cursor++];
          if (!refToken || !DSL_IDENTIFIER_RE.test(refToken) || DSL_FORBIDDEN_KEYS.has(refToken) || refToken === 'root') {
            throw new SurfaceDslError('syntax', 'Root Surface source and widget lists must contain valid statement identifiers');
          }
          if (tokens[cursor] === '(') {
            throw new SurfaceDslError('unsupported', 'Inline nested component calls are forbidden; declare each node on its own line');
          }
          refs.push({ kind: 'ref', name: refToken });
          if (refs.length > SURFACE_DSL_LIMITS.maxRootReferences) {
            throw new SurfaceDslError('limit', 'Too many references in Surface root declaration');
          }
          if (tokens[cursor] !== ',') break;
          cursor += 1;
        }
      }
      take(']');
      return refs;
    }
    if (DSL_IDENTIFIER_RE.test(next) && !/^(?:true|false|null)$/u.test(next)) {
      if (tokens[cursor + 1] === '(') {
        throw new SurfaceDslError('unsupported', 'Nested component calls are forbidden in Surface DSL');
      }
      throw new SurfaceDslError('unsupported', 'Bare identifier references are allowed only inside root Surface source/widget arrays');
    }
    return parseJsonValue(1);
  }

  const name = tokens[cursor++];
  if (!name || !DSL_IDENTIFIER_RE.test(name) || DSL_FORBIDDEN_KEYS.has(name) || name.length > SURFACE_LIMITS.maxIdLength) {
    throw new SurfaceDslError('syntax', 'Invalid Surface DSL statement identifier');
  }
  take('=');
  const callName = tokens[cursor++];
  if (!callName || !allowedCalls.has(callName)) {
    throw new SurfaceDslError('unsupported', `Unregistered Surface DSL component call "${callName ?? ''}"`);
  }
  const isRootCall = callName === 'Surface' || callName === 'CannotFulfill';
  if ((name === 'root') !== isRootCall) {
    throw new SurfaceDslError('unsupported', 'Only "root" may call Surface or CannotFulfill');
  }
  take('(');
  const args: DslArgValue[] = [];
  if (tokens[cursor] !== ')') {
    let argIndex = 0;
    for (;;) {
      const allowRefArray = callName === 'Surface' && (argIndex === 2 || argIndex === 3);
      args.push(parseTopArg(allowRefArray));
      argIndex += 1;
      if (tokens[cursor] !== ',') break;
      cursor += 1;
    }
  }
  take(')');
  if (cursor !== tokens.length) {
    throw new SurfaceDslError('syntax', 'Unexpected trailing tokens after Surface DSL declaration');
  }

  return { name, callName, args };
}
