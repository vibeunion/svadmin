import { snapshotPlainData, type JsonValue } from './plain-data';

export type AuditIdentifier = string | number;
export type AuditPlainRecord = Record<string, unknown>;

export interface AuditErrorPayload {
  message: string;
  code?: string;
}

export interface AuditEntry {
  id?: AuditIdentifier;
  timestamp: string;
  action: string;
  mutationId?: string;
  resource?: string;
  recordId?: AuditIdentifier;
  userId?: string;
  details?: AuditPlainRecord;
  data?: AuditPlainRecord;
  previousData?: AuditPlainRecord;
  meta?: AuditPlainRecord;
  outcome?: 'success' | 'failure';
  tenantId?: AuditIdentifier;
  requestId?: string;
  traceId?: string;
  ipAddress?: string;
  userAgent?: string;
  error?: AuditErrorPayload;
}

export type AuditDraft = Omit<AuditEntry, 'id' | 'timestamp'>;
export type AuditCreateParams = Omit<AuditEntry, 'id'>;

export interface AuditQueryParams {
  resource?: string;
  action?: string;
  meta?: AuditPlainRecord;
  author?: AuditPlainRecord;
}

const messages = {
  INVALID_AUDIT_INPUT: 'Invalid audit input.',
  INVALID_AUDIT_RESPONSE: 'Invalid audit response.',
  AUDIT_HANDLER_FAILED: 'Audit handler write could not be confirmed.',
  AUDIT_PROVIDER_FAILED: 'Audit provider request failed.',
  AUDIT_PROVIDER_REQUIRED: 'Strict audit logging requires an AuditLogProvider.',
} as const;

export class AuditError extends Error {
  constructor(readonly code: keyof typeof messages, readonly writeMayHaveSucceeded = false) {
    super(messages[code]);
    this.name = 'AuditError';
  }
}

function isPlainRecord(value: unknown): value is Record<string, JsonValue> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 1;
}

function isSafeIdentifier(value: unknown): value is AuditIdentifier {
  if (isNonEmptyText(value)) return true;
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= Number.MIN_SAFE_INTEGER &&
    value <= Number.MAX_SAFE_INTEGER
  );
}

function isErrorPayload(value: unknown): value is AuditErrorPayload {
  if (!isPlainRecord(value)) return false;
  for (const key of Object.keys(value)) {
    if (key !== 'message' && key !== 'code') return false;
  }
  if (typeof value['message'] !== 'string') return false;
  if (Object.hasOwn(value, 'code') && !isNonEmptyText(value['code'])) return false;
  return true;
}

const ENTRY_FIELD_VALIDATORS: Readonly<Record<string, (v: unknown) => boolean>> = {
  id: isSafeIdentifier,
  timestamp: isNonEmptyText,
  action: isNonEmptyText,
  mutationId: isNonEmptyText,
  resource: isNonEmptyText,
  recordId: isSafeIdentifier,
  userId: isNonEmptyText,
  details: isPlainRecord,
  data: isPlainRecord,
  previousData: isPlainRecord,
  meta: isPlainRecord,
  outcome: (v) => v === 'success' || v === 'failure',
  tenantId: isSafeIdentifier,
  requestId: isNonEmptyText,
  traceId: isNonEmptyText,
  ipAddress: isNonEmptyText,
  userAgent: isNonEmptyText,
  error: isErrorPayload,
};

const QUERY_FIELD_VALIDATORS: Readonly<Record<string, (v: unknown) => boolean>> = {
  resource: isNonEmptyText,
  action: isNonEmptyText,
  meta: isPlainRecord,
  author: isPlainRecord,
};

function checkEntryShape<T extends AuditDraft>(
  candidate: JsonValue,
  options: { readonly allowId: boolean; readonly requireTimestamp: boolean },
): candidate is JsonValue & T {
  if (!isPlainRecord(candidate)) return false;
  if (!isNonEmptyText(candidate['action'])) return false;
  if (options.requireTimestamp) {
    if (!isNonEmptyText(candidate['timestamp'])) return false;
  } else if (Object.hasOwn(candidate, 'timestamp')) {
    return false;
  }
  if (!options.allowId && Object.hasOwn(candidate, 'id')) {
    return false;
  }
  for (const [key, val] of Object.entries(candidate)) {
    const validator = Object.hasOwn(ENTRY_FIELD_VALIDATORS, key) ? ENTRY_FIELD_VALIDATORS[key] : undefined;
    if (!validator || !validator(val)) return false;
  }
  return true;
}

function checkQueryShape(candidate: JsonValue): candidate is JsonValue & AuditQueryParams {
  if (!isPlainRecord(candidate)) return false;
  for (const [key, val] of Object.entries(candidate)) {
    const validator = Object.hasOwn(QUERY_FIELD_VALIDATORS, key) ? QUERY_FIELD_VALIDATORS[key] : undefined;
    if (!validator || !validator(val)) return false;
  }
  return true;
}

function snapshotAndCheck<T>(
  value: unknown,
  predicate: (candidate: JsonValue) => candidate is JsonValue & T,
  phase: 'input' | 'response',
  write = false,
): T {
  try {
    const candidate = snapshotPlainData(value);
    if (predicate(candidate)) return candidate;
  } catch {
    // Never retain the submitted record or a reflection exception.
  }
  throw new AuditError(phase === 'input' ? 'INVALID_AUDIT_INPUT' : 'INVALID_AUDIT_RESPONSE', write);
}

/** Audit timestamps are UTC ISO strings, with seconds or exactly three fractional digits. */
function validateTimestamp(value: string, phase: 'input' | 'response', write: boolean): void {
  const date = new Date(value);
  if (Number.isFinite(date.getTime())) {
    const iso = date.toISOString();
    if (iso === value || (iso.endsWith('.000Z') && iso.replace('.000Z', 'Z') === value)) return;
  }
  throw new AuditError(phase === 'input' ? 'INVALID_AUDIT_INPUT' : 'INVALID_AUDIT_RESPONSE', write);
}

/** Recursive structural equality over validated plain JSON values (replacing heavy TypeBox Value.Equal). */
export function equalPlainAuditValues(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') {
    return false;
  }
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
    for (let i = 0; i < left.length; i += 1) {
      if (!equalPlainAuditValues(left[i], right[i])) return false;
    }
    return true;
  }
  if (!isPlainRecord(left) || !isPlainRecord(right)) return false;
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) return false;
  for (const key of leftKeys) {
    if (!Object.hasOwn(right, key)) return false;
    if (!equalPlainAuditValues(left[key], right[key])) return false;
  }
  return true;
}

export function decodeAuditEntry(value: unknown, phase: 'input' | 'response' = 'input', write = false): AuditEntry {
  const entry = snapshotAndCheck<AuditEntry>(
    value,
    (c): c is JsonValue & AuditEntry => checkEntryShape<AuditEntry>(c, { allowId: true, requireTimestamp: true }),
    phase,
    write,
  );
  validateTimestamp(entry.timestamp, phase, write);
  return entry;
}

export function createAuditEntry(value: unknown): AuditEntry {
  const draft = snapshotAndCheck<AuditDraft>(
    value,
    (c): c is JsonValue & AuditDraft => checkEntryShape<AuditDraft>(c, { allowId: false, requireTimestamp: false }),
    'input',
  );
  return { ...draft, timestamp: new Date().toISOString() };
}

export function decodeAuditCreate(value: unknown): AuditCreateParams {
  const entry = snapshotAndCheck<AuditCreateParams>(
    value,
    (c): c is JsonValue & AuditCreateParams => checkEntryShape<AuditCreateParams>(c, { allowId: false, requireTimestamp: true }),
    'input',
  );
  validateTimestamp(entry.timestamp, 'input', false);
  return entry;
}

export function decodeAuditQuery(value: unknown): AuditQueryParams {
  return snapshotAndCheck<AuditQueryParams>(value, checkQueryShape, 'input');
}

export function decodeAuditEntries(value: unknown): AuditEntry[] {
  const entries = snapshotAndCheck<AuditEntry[]>(
    value,
    (c): c is JsonValue & AuditEntry[] =>
      Array.isArray(c) && c.every((item) => checkEntryShape<AuditEntry>(item, { allowId: true, requireTimestamp: true })),
    'response',
  );
  for (const entry of entries) validateTimestamp(entry.timestamp, 'response', false);
  return entries;
}
