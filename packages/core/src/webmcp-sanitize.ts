import type { ResourceDefinition } from './types';
import type { WebMcpInputSchema, WebMcpToolAnnotations } from './webmcp';

export const SENSITIVE_FIELD_KEY =
  /(?:password|passwd|secret|token|api[_-]?key|credential|private[_-]?key|authorization)/i;
export const DANGEROUS_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Validates that an origin string is a canonical potentially-trustworthy Web origin
 * (HTTPS or localhost/loopback HTTP), rejecting wildcards (`*`), paths, credentials,
 * and insecure HTTP hosts per W3C WebMCP specification.
 */
export function isPotentiallyTrustworthyOrigin(candidate: string): boolean {
  if (!candidate || candidate === '*' || candidate !== candidate.trim()) return false;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return false;
  }
  if (parsed.origin !== candidate) return false;
  if (parsed.protocol === 'https:') return true;
  if (
    parsed.protocol === 'http:' &&
    (parsed.hostname === 'localhost' ||
      parsed.hostname.endsWith('.localhost') ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '[::1]')
  ) {
    return true;
  }
  return false;
}

export function createSecurityError(message: string): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException(message, 'SecurityError');
  }
  const err = new Error(message);
  err.name = 'SecurityError';
  return err;
}

export function createAbortError(signal: AbortSignal): unknown {
  if (signal.reason !== undefined) return signal.reason;
  if (typeof DOMException !== 'undefined') {
    return new DOMException('The tool execution was aborted.', 'AbortError');
  }
  const err = new Error('The tool execution was aborted.');
  err.name = 'AbortError';
  return err;
}

export function assertTrustworthyOrigins(
  origins: readonly string[] | undefined,
  fieldName: string,
): string[] {
  if (!origins) return [];
  const normalized: string[] = [];
  for (const raw of origins) {
    if (!isPotentiallyTrustworthyOrigin(raw)) {
      throw createSecurityError(
        `Invalid or untrustworthy origin '${String(raw)}' in ${fieldName}. WebMCP requires canonical HTTPS or localhost origins.`,
      );
    }
    if (!normalized.includes(raw)) normalized.push(raw);
  }
  return normalized;
}

export function normalizeWebMcpAnnotations(
  raw?: Partial<WebMcpToolAnnotations>,
): WebMcpToolAnnotations {
  const readOnlyHint = raw?.readOnlyHint === true;
  const destructiveHint = raw?.destructiveHint === true;
  const consequential =
    raw?.consequentialHint ?? raw?.requiresConfirmation ?? (destructiveHint ? true : false);
  const requiresConfirmation = Boolean(
    raw?.requiresConfirmation ?? raw?.consequentialHint ?? destructiveHint,
  );
  return {
    readOnlyHint,
    consequentialHint: Boolean(consequential || requiresConfirmation),
    untrustedContentHint: raw?.untrustedContentHint === true,
    debugging: raw?.debugging === true,
    destructiveHint,
    idempotentHint: raw?.idempotentHint ?? readOnlyHint,
    requiresConfirmation,
    ...(raw?.permission !== undefined ? { permission: raw.permission } : {}),
  };
}

export function deepCloneInputSchema(schema: WebMcpInputSchema): WebMcpInputSchema {
  return JSON.parse(JSON.stringify(schema)) as WebMcpInputSchema;
}

export function parseAndValidateExecuteInput(
  rawInput: Record<string, unknown> | string | undefined,
): Record<string, unknown> {
  if (rawInput === undefined) return {};
  let candidate: unknown = rawInput;
  if (typeof rawInput === 'string') {
    try {
      candidate = JSON.parse(rawInput);
    } catch {
      throw new TypeError('Failed to parse input JSON string in executeTool().');
    }
  }
  if (candidate === null || typeof candidate !== 'object' || Array.isArray(candidate)) {
    throw new TypeError('executeTool() inputObject must be a non-null JSON-serializable plain object.');
  }
  let serialized: string;
  try {
    serialized = JSON.stringify(candidate);
  } catch {
    throw new TypeError(
      'executeTool() inputObject must be JSON-serializable without circular references or BigInt.',
    );
  }
  const roundTripped = JSON.parse(serialized) as Record<string, unknown>;
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(roundTripped)) {
    if (DANGEROUS_OBJECT_KEYS.has(k)) continue;
    clean[k] = v;
  }
  return clean;
}

export interface SafeRecordProjectionOptions {
  readonly resource?: Pick<ResourceDefinition, 'fields' | 'primaryKey'>;
  readonly allowedFields?: readonly string[];
  readonly maxStringLength?: number;
}

function sanitizeProjectedValue(value: unknown, maxStringLength: number, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value.length > maxStringLength ? `${value.slice(0, maxStringLength)}…` : value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (value instanceof Date) return value.toISOString();
  if (depth >= 2) return '[truncated]';
  if (Array.isArray(value)) {
    return value
      .slice(0, 25)
      .map((entry) => sanitizeProjectedValue(entry, maxStringLength, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (DANGEROUS_OBJECT_KEYS.has(k) || SENSITIVE_FIELD_KEY.test(k)) continue;
      out[k] = sanitizeProjectedValue(v, maxStringLength, depth + 1);
    }
    return out;
  }
  return String(value);
}

/**
 * Projects a record through a strict field whitelist and sensitive-key redaction
 * before returning data to in-page or external AI agents (prompt-injection defense).
 */
export function projectSafeAgentRecord(
  record: Readonly<Record<string, unknown>>,
  options: SafeRecordProjectionOptions = {},
): Record<string, unknown> {
  const maxLen = options.maxStringLength ?? 512;
  const pk = options.resource?.primaryKey ?? 'id';
  const whitelist = options.allowedFields
    ? new Set<string>([pk, ...options.allowedFields])
    : options.resource
      ? new Set<string>([
          pk,
          ...options.resource.fields
            .filter((field) => field.type !== 'password')
            .map((field) => field.key),
        ])
      : null;

  const projected: Record<string, unknown> = {};
  for (const [key, rawValue] of Object.entries(record)) {
    if (DANGEROUS_OBJECT_KEYS.has(key)) continue;
    if (SENSITIVE_FIELD_KEY.test(key)) continue;
    if (whitelist !== null && !whitelist.has(key)) continue;
    projected[key] = sanitizeProjectedValue(rawValue, maxLen);
  }
  return projected;
}
