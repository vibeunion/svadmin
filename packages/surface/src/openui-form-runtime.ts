/**
 * Scoped Generative Form Runtime, Dynamic Conditional Validation (`visibleWhen` / `requiredWhen`),
 * Strict Decimal Guard, `DateRange` & Base64-Free `SurfaceFileHandle`, and 350ms/1000ms Anti-Replay
 * (`@svadmin/surface/openui` — Horizon-9 `h9-3`).
 */

import type { JsonObject, JsonPrimitive, JsonValue } from './types.js';

export type SurfaceFormConditionOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'notIn' | 'truthy' | 'falsy';

export interface SurfaceFormFieldCondition {
  readonly field: string;
  readonly operator: SurfaceFormConditionOperator;
  readonly value?: JsonPrimitive | readonly JsonPrimitive[];
}

export interface SurfaceFileHandle {
  readonly [key: string]: JsonPrimitive;
  readonly __surfaceFileHandle: true;
  readonly handleId: string;
  readonly name: string;
  readonly size: number;
  readonly mimeType: string;
  readonly lastModified: number;
}

export interface RuntimeSurfaceFormFieldSpec {
  readonly name: string;
  readonly label: string;
  readonly kind:
    | 'text'
    | 'number'
    | 'boolean'
    | 'select'
    | 'textarea'
    | 'date'
    | 'date-range'
    | 'file'
    | 'segmented'
    | 'slider';
  readonly required?: boolean;
  readonly requiredWhen?: SurfaceFormFieldCondition;
  readonly visibleWhen?: SurfaceFormFieldCondition;
  readonly email?: boolean;
  readonly url?: boolean;
  readonly numeric?: boolean;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly min?: number;
  readonly max?: number;
  readonly minField?: string;
  readonly maxField?: string;
  readonly pattern?: string;
  readonly accept?: string;
  readonly maxSizeBytes?: number;
  readonly stepIndex?: number;
  readonly startParam?: string;
  readonly endParam?: string;
}

const STRICT_DECIMAL_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/iu;
const GROUPED_THOUSANDS_DECIMAL_RE = /^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/u;
const FORBIDDEN_BASE64_DATA_URI_RE = /^\s*data:[^,]{0,128};base64,/iu;

/**
 * Strictly parses decimal or scientific numeric input while rejecting hexadecimal (`"0x40"`),
 * binary (`"0b10"`), octal (`"0o77"`), `"Infinity"`, `"NaN"`, and malformed comma grouping (`"2,50"`).
 */
export function parseStrictSurfaceDecimal(raw: unknown): { readonly ok: true; readonly value: number } | { readonly ok: false } {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? { ok: true, value: raw } : { ok: false };
  }
  if (typeof raw !== 'string') return { ok: false };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false };
  const normalized = GROUPED_THOUSANDS_DECIMAL_RE.test(trimmed) ? trimmed.replace(/,/gu, '') : trimmed;
  if (!STRICT_DECIMAL_RE.test(normalized)) {
    return { ok: false };
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? { ok: true, value: num } : { ok: false };
}

/**
 *Evaluates a declarative field condition (`visibleWhen` or `requiredWhen`) against
 * current form draft values (with fallback to external Surface `$param` values).
 */
export function evaluateSurfaceFormFieldCondition(
  condition: SurfaceFormFieldCondition | undefined,
  draft: Readonly<Record<string, JsonValue>>,
  externalParams?: Readonly<Record<string, JsonPrimitive>>,
): boolean {
  if (!condition) return true;
  const refKey = condition.field.replace(/^\$/u, '');
  const actual = Object.hasOwn(draft, refKey)
    ? draft[refKey]
    : externalParams && Object.hasOwn(externalParams, refKey)
      ? externalParams[refKey]
      : undefined;

  switch (condition.operator) {
    case 'truthy':
      return actual !== null && actual !== undefined && actual !== false && actual !== 0 && actual !== '';
    case 'falsy':
      return actual === null || actual === undefined || actual === false || actual === 0 || actual === '';
    case 'eq':
      return actual === condition.value;
    case 'neq':
      return actual !== condition.value;
    case 'gt':
      return typeof actual === 'number' && typeof condition.value === 'number' && actual > condition.value;
    case 'gte':
      return typeof actual === 'number' && typeof condition.value === 'number' && actual >= condition.value;
    case 'lt':
      return typeof actual === 'number' && typeof condition.value === 'number' && actual < condition.value;
    case 'lte':
      return typeof actual === 'number' && typeof condition.value === 'number' && actual <= condition.value;
    case 'in':
      return Array.isArray(condition.value) && (condition.value as readonly unknown[]).includes(actual);
    case 'notIn':
      return !Array.isArray(condition.value) || !(condition.value as readonly unknown[]).includes(actual);
    default:
      return true;
  }
}

export function isSurfaceFormFieldVisible(
  field: RuntimeSurfaceFormFieldSpec,
  draft: Readonly<Record<string, JsonValue>>,
  externalParams?: Readonly<Record<string, JsonPrimitive>>,
  activeWizardStep?: number,
): boolean {
  if (activeWizardStep !== undefined && field.stepIndex !== undefined && field.stepIndex !== activeWizardStep) {
    return false;
  }
  return evaluateSurfaceFormFieldCondition(field.visibleWhen, draft, externalParams);
}

/**
 * Creates a sanitized, Base64-free `SurfaceFileHandle` from a browser `File` or metadata descriptor.
 * Never embeds binary bytes or `data:...;base64` payloads into reactive Surface state or LLM messages.
 */
export function createSafeSurfaceFileHandle(
  file: { readonly name: string; readonly size: number; readonly type?: string; readonly lastModified?: number },
  handleId?: string,
): SurfaceFileHandle {
  const safeName = Array.from(file.name, (ch) => (ch.charCodeAt(0) < 32 || ch === '/' || ch === '\\' ? '_' : ch)).join('').slice(0, 180) || 'attachment';
  const generatedId =
    handleId?.trim() ||
    `file_${safeName.replace(/[^A-Za-z0-9._-]/gu, '_')}_${Math.max(0, Math.trunc(file.size))}`;
  return Object.freeze({
    __surfaceFileHandle: true as const,
    handleId: generatedId,
    name: safeName,
    size: Math.max(0, Math.trunc(file.size)),
    mimeType: (file.type?.trim() || 'application/octet-stream').slice(0, 120),
    lastModified: typeof file.lastModified === 'number' && Number.isFinite(file.lastModified) ? Math.trunc(file.lastModified) : 0,
  });
}

export function isSurfaceFileHandle(candidate: unknown): candidate is SurfaceFileHandle {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return false;
  const rec = candidate as Record<string, unknown>;
  return (
    rec['__surfaceFileHandle'] === true &&
    typeof rec['handleId'] === 'string' &&
    typeof rec['name'] === 'string' &&
    typeof rec['size'] === 'number'
  );
}

function compileSafeFieldRegex(pattern: string): RegExp | null {
  if (!pattern || pattern.length > 256) return null;
  const slashMatch = /^\/(.+)\/([gimsuy]*)$/u.exec(pattern);
  try {
    if (slashMatch?.[1]) {
      const safeFlags = (slashMatch[2] ?? '').replace(/[^ims]/gu, '');
      return new RegExp(slashMatch[1], safeFlags);
    }
    return new RegExp(pattern, 'u');
  } catch {
    return null;
  }
}

export interface ScopedSurfaceFormValidationResult {
  readonly ok: boolean;
  /** Keyed strictly by `${widgetId}::${field.name}` so duplicate labels never collide across or within forms. */
  readonly scopedErrors: Readonly<Record<string, string>>;
  /** Keyed by `field.name` for local field display inside the owning widget. */
  readonly fieldErrors: Readonly<Record<string, string>>;
  /** Scoped payload containing ONLY visible declared fields of `widgetId` (zero cross-form state leakage). */
  readonly scopedPayload: JsonObject;
}

/**
 * Validates and shapes a strictly form-scoped payload for `widgetId`.
 * Hidden fields (`visibleWhen === false`) are automatically skipped during blocking validation
 * and omitted from `scopedPayload`, while unrelated page/form keys in `candidateState` are stripped.
 */
export function validateAndShapeScopedSurfaceForm(options: {
  readonly widgetId: string;
  readonly fields: readonly RuntimeSurfaceFormFieldSpec[];
  readonly candidateState: Readonly<Record<string, JsonValue>>;
  readonly externalParams?: Readonly<Record<string, JsonPrimitive>>;
  readonly activeWizardStep?: number;
}): ScopedSurfaceFormValidationResult {
  const scopedErrors: Record<string, string> = {};
  const fieldErrors: Record<string, string> = {};
  const scopedPayload: Record<string, JsonValue> = {};

  const recordError = (fieldName: string, message: string): void => {
    scopedErrors[`${options.widgetId}::${fieldName}`] = message;
    fieldErrors[fieldName] = message;
  };

  for (const field of options.fields) {
    // Hidden branch fields (ignoring wizard step pagination during final submit when activeWizardStep is omitted)
    const visibleInDataFlow = evaluateSurfaceFormFieldCondition(
      field.visibleWhen,
      options.candidateState,
      options.externalParams,
    );
    if (!visibleInDataFlow) {
      continue;
    }
    if (
      options.activeWizardStep !== undefined &&
      field.stepIndex !== undefined &&
      field.stepIndex !== options.activeWizardStep
    ) {
      continue;
    }

    const rawVal = Object.hasOwn(options.candidateState, field.name)
      ? options.candidateState[field.name]
      : null;

    // Guard against raw Base64 data URIs injected into any form field
    if (typeof rawVal === 'string' && FORBIDDEN_BASE64_DATA_URI_RE.test(rawVal)) {
      recordError(field.name, 'Raw Base64 payloads are not permitted; bind a file handle instead');
      continue;
    }

    const isConditionallyRequired =
      Boolean(field.required) ||
      (field.requiredWhen !== undefined &&
        evaluateSurfaceFormFieldCondition(field.requiredWhen, options.candidateState, options.externalParams));

    if (field.kind === 'date-range') {
      const tuple = Array.isArray(rawVal) ? rawVal : [];
      const start = typeof tuple[0] === 'string' ? tuple[0].trim() : '';
      const end = typeof tuple[1] === 'string' ? tuple[1].trim() : '';
      if (isConditionallyRequired && (!start || !end)) {
        recordError(field.name, 'Start and end dates are required');
        continue;
      }
      if (start && end && start > end) {
        recordError(field.name, 'End date must not precede start date');
        continue;
      }
      scopedPayload[field.name] = start || end ? [start, end] : null;
      if (field.startParam) scopedPayload[field.startParam.replace(/^\$/u, '')] = start || null;
      if (field.endParam) scopedPayload[field.endParam.replace(/^\$/u, '')] = end || null;
      continue;
    }

    if (field.kind === 'file') {
      if (rawVal === null || rawVal === undefined || rawVal === '') {
        if (isConditionallyRequired) {
          recordError(field.name, 'Required');
        } else {
          scopedPayload[field.name] = null;
        }
        continue;
      }
      if (!isSurfaceFileHandle(rawVal)) {
        recordError(field.name, 'Invalid file attachment handle');
        continue;
      }
      if (field.maxSizeBytes !== undefined && rawVal.size > field.maxSizeBytes) {
        recordError(field.name, `Max size ${field.maxSizeBytes} bytes`);
        continue;
      }
      if (field.accept) {
        const allowedTokens = field.accept
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean);
        const lowerName = rawVal.name.toLowerCase();
        const lowerMime = rawVal.mimeType.toLowerCase();
        const matchesAccept =
          allowedTokens.length === 0 ||
          allowedTokens.some((tok) => {
            if (tok.startsWith('.')) return lowerName.endsWith(tok);
            if (tok.endsWith('/*')) return lowerMime.startsWith(tok.slice(0, -1));
            return lowerMime === tok;
          });
        if (!matchesAccept) {
          recordError(field.name, `Accepted formats: ${field.accept}`);
          continue;
        }
      }
      scopedPayload[field.name] = {
        handleId: rawVal.handleId,
        name: rawVal.name,
        size: rawVal.size,
        mimeType: rawVal.mimeType,
        lastModified: rawVal.lastModified,
      };
      continue;
    }

    const isBlankString = typeof rawVal === 'string' && rawVal.trim().length === 0;
    const isEmpty = rawVal === null || rawVal === undefined || isBlankString;

    if (isConditionallyRequired && isEmpty) {
      recordError(field.name, 'Required');
      continue;
    }

    if ((field.kind === 'number' || field.kind === 'slider') && !isEmpty) {
      const parsedNum = parseStrictSurfaceDecimal(rawVal);
      if (!parsedNum.ok) {
        recordError(field.name, 'Invalid decimal number');
        continue;
      }
      const numVal = parsedNum.value;
      if (field.min !== undefined && numVal < field.min) {
        recordError(field.name, `Min ${field.min}`);
        continue;
      }
      if (field.max !== undefined && numVal > field.max) {
        recordError(field.name, `Max ${field.max}`);
        continue;
      }
      if (field.minField) {
        const peerRaw = options.candidateState[field.minField.replace(/^\$/u, '')];
        const peerParsed = parseStrictSurfaceDecimal(peerRaw);
        if (peerParsed.ok && numVal < peerParsed.value) {
          recordError(field.name, `Must be >= ${field.minField}`);
          continue;
        }
      }
      if (field.maxField) {
        const peerRaw = options.candidateState[field.maxField.replace(/^\$/u, '')];
        const peerParsed = parseStrictSurfaceDecimal(peerRaw);
        if (peerParsed.ok && numVal > peerParsed.value) {
          recordError(field.name, `Must be <= ${field.maxField}`);
          continue;
        }
      }
      scopedPayload[field.name] = numVal;
      continue;
    }

    if (typeof rawVal === 'string' && !isEmpty) {
      if (field.minField) {
        const peerVal = options.candidateState[field.minField.replace(/^\$/u, '')];
        if (typeof peerVal === 'string' && peerVal.trim() && rawVal < peerVal) {
          recordError(field.name, `Must not precede ${field.minField}`);
          continue;
        }
      }
      if (field.maxField) {
        const peerVal = options.candidateState[field.maxField.replace(/^\$/u, '')];
        if (typeof peerVal === 'string' && peerVal.trim() && rawVal > peerVal) {
          recordError(field.name, `Must not exceed ${field.maxField}`);
          continue;
        }
      }
      const extraRuleError = validateOpenUIFieldRules(rawVal, {
        ...(field.email ? { email: true } : {}),
        ...(field.url ? { url: true } : {}),
        ...(field.numeric ? { numeric: true } : {}),
        ...(field.minLength !== undefined ? { minLength: field.minLength } : {}),
        ...(field.maxLength !== undefined ? { maxLength: field.maxLength } : {}),
        ...(field.pattern ? { pattern: field.pattern } : {}),
      }, field.label).error;
      if (extraRuleError) {
        recordError(field.name, extraRuleError);
        continue;
      }
    } else if (!isEmpty && field.numeric) {
      const numericRuleError = validateOpenUIFieldRules(rawVal, { numeric: true }, field.label).error;
      if (numericRuleError) {
        recordError(field.name, numericRuleError);
        continue;
      }
    }

    scopedPayload[field.name] = (rawVal ?? null) as JsonValue;
  }

  return {
    ok: Object.keys(fieldErrors).length === 0,
    scopedErrors,
    fieldErrors,
    scopedPayload: scopedPayload as JsonObject,
  };
}

export interface OpenUIFieldValidationRules {
  readonly required?: boolean;
  readonly email?: boolean;
  readonly url?: boolean;
  readonly numeric?: boolean;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly min?: number;
  readonly max?: number;
  readonly pattern?: string;
}

export interface OpenUIFieldRuleValidationResult {
  readonly ok: boolean;
  readonly valid: boolean;
  readonly errors: readonly string[];
  readonly messages: readonly string[];
  readonly error?: string;
  readonly message?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u;
const RULE_KEYS: ReadonlySet<string> = new Set([
  'required', 'email', 'url', 'numeric', 'minLength', 'maxLength', 'min', 'max', 'pattern',
]);

interface OpenUIFormFieldLike {
  readonly name?: string;
  readonly label?: string;
  readonly kind?: string;
  readonly required?: boolean;
  readonly email?: boolean;
  readonly url?: boolean;
  readonly numeric?: boolean;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly min?: number;
  readonly max?: number;
  readonly pattern?: string;
  readonly rules?: OpenUIFieldValidationRules;
  readonly validation?: OpenUIFieldValidationRules;
  readonly constraints?: OpenUIFieldValidationRules;
  readonly [key: string]: unknown;
}

function looksLikeRules(value: unknown): value is OpenUIFieldValidationRules {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const rec = value as Record<string, unknown>;
  return Object.keys(rec).some((key) => RULE_KEYS.has(key));
}

function extractRulesObject(candidate: unknown): OpenUIFieldValidationRules {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return {};
  const rec = candidate as Record<string, unknown>;
  const nested =
    (rec['rules'] && typeof rec['rules'] === 'object' ? rec['rules'] : undefined) ??
    (rec['validation'] && typeof rec['validation'] === 'object' ? rec['validation'] : undefined) ??
    (rec['constraints'] && typeof rec['constraints'] === 'object' ? rec['constraints'] : undefined);
  const source: Record<string, unknown> = { ...rec, ...(nested && typeof nested === 'object' ? nested as Record<string, unknown> : {}) };
  const out: Record<string, unknown> = {};
  for (const key of RULE_KEYS) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out as OpenUIFieldValidationRules;
}

/**
 * Validates a single value against the 9 official OpenUI 1.0 declarative form rules:
 * `required`, `email`, `url`, `numeric`, `minLength`, `maxLength`, `min`, `max`, `pattern`.
 */
export function validateOpenUIFieldRules(
  valueOrRules: unknown,
  rulesOrValue: unknown,
  _fieldLabel?: string,
): OpenUIFieldRuleValidationResult {
  let value: unknown = valueOrRules;
  let rules: OpenUIFieldValidationRules;
  if (looksLikeRules(valueOrRules) && !looksLikeRules(rulesOrValue)) {
    rules = extractRulesObject(valueOrRules);
    value = rulesOrValue;
  } else if (
    valueOrRules && typeof valueOrRules === 'object' && !Array.isArray(valueOrRules) &&
    ('rules' in (valueOrRules as Record<string, unknown>) || 'validation' in (valueOrRules as Record<string, unknown>) || 'name' in (valueOrRules as Record<string, unknown>)) &&
    !looksLikeRules(rulesOrValue)
  ) {
    const field = valueOrRules as OpenUIFormFieldLike;
    rules = extractRulesObject(field);
    value = rulesOrValue;
  } else {
    rules = extractRulesObject(rulesOrValue);
  }
  const errors: string[] = [];
  const isBlank = value === null || value === undefined || (typeof value === 'string' && value.trim().length === 0);
  if (rules.required && isBlank) {
    errors.push('Required');
    return { ok: false, valid: false, errors, messages: errors, error: 'Required', message: 'Required' };
  }
  if (isBlank) {
    return { ok: true, valid: true, errors, messages: errors };
  }
  const strVal = typeof value === 'string' ? value : String(value);
  if (rules.email && !EMAIL_PATTERN.test(strVal.trim())) errors.push('Invalid email');
  if (rules.url) {
    try {
      const parsed = new URL(strVal.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') errors.push('Invalid URL');
    } catch {
      errors.push('Invalid URL');
    }
  }
  if (rules.numeric) {
    const parsed = parseStrictSurfaceDecimal(value);
    if (!parsed.ok) errors.push('Must be numeric');
  }
  if (rules.minLength !== undefined && strVal.length < rules.minLength) errors.push(`Min length ${rules.minLength}`);
  if (rules.maxLength !== undefined && strVal.length > rules.maxLength) errors.push(`Max length ${rules.maxLength}`);
  if (rules.min !== undefined || rules.max !== undefined) {
    const parsedNum = parseStrictSurfaceDecimal(value);
    if (!parsedNum.ok) {
      errors.push('Must be numeric');
    } else {
      if (rules.min !== undefined && parsedNum.value < rules.min) errors.push(`Min ${rules.min}`);
      if (rules.max !== undefined && parsedNum.value > rules.max) errors.push(`Max ${rules.max}`);
    }
  }
  if (rules.pattern) {
    const regex = compileSafeFieldRegex(rules.pattern);
    if (regex && !regex.test(strVal)) errors.push('Invalid format');
  }
  const ok = errors.length === 0;
  return {
    ok,
    valid: ok,
    errors,
    messages: errors,
    ...(ok ? {} : { error: errors[0], message: errors[0] }),
  };
}

export interface OpenUIFormValuesValidationResult {
  readonly ok: boolean;
  readonly valid: boolean;
  readonly errors: Readonly<Record<string, string>>;
  readonly fieldErrors: Readonly<Record<string, string>>;
  readonly messages: readonly string[];
  readonly values: Readonly<Record<string, JsonValue>>;
}

/**
 * Validates a whole form value bag against declarative field definitions, blocking invalid submit
 * with per-field error messages. Accepts both `(values, fields)` and `(fields, values)`.
 */
export function validateOpenUIFormValues(
  first: unknown,
  second?: unknown,
): OpenUIFormValuesValidationResult {
  const fields: readonly OpenUIFormFieldLike[] = Array.isArray(first)
    ? (first as OpenUIFormFieldLike[])
    : Array.isArray(second)
      ? (second as OpenUIFormFieldLike[])
      : Array.isArray((first as { fields?: unknown } | undefined)?.fields)
        ? ((first as { fields: OpenUIFormFieldLike[] }).fields)
        : [];
  const values: Record<string, JsonValue> = Array.isArray(first)
    ? ((second && typeof second === 'object' && !Array.isArray(second) ? second : {}) as Record<string, JsonValue>)
    : ((first && typeof first === 'object' && !Array.isArray(first) ? first : {}) as Record<string, JsonValue>);
  const errors: Record<string, string> = {};
  const messages: string[] = [];
  for (const field of fields) {
    if (!field || typeof field !== 'object' || typeof field.name !== 'string' || !field.name.trim()) continue;
    const name = field.name;
    const label = typeof field.label === 'string' && field.label.trim() ? field.label.trim() : name;
    const rulesBase = extractRulesObject(field);
    const inferred: OpenUIFieldValidationRules = {
      ...rulesBase,
      ...(field.kind === 'number' || field.kind === 'slider' ? { numeric: rulesBase.numeric ?? true } : {}),
      ...(field.kind === 'date-range' || field.kind === 'file' ? { required: rulesBase.required } : {}),
    };
    const rawVal = Object.hasOwn(values, name) ? values[name] : null;
    const result = validateOpenUIFieldRules(rawVal, inferred, label);
    if (!result.ok) {
      const msg = result.error ?? result.errors[0] ?? 'Invalid value';
      errors[name] = msg;
      messages.push(`${label}: ${msg}`);
    }
  }
  const ok = Object.keys(errors).length === 0;
  return { ok, valid: ok, errors, fieldErrors: errors, messages, values };
}

export interface FormSubmitReplayGuardOptions {
  readonly rapidClickWindowMs?: number;
  readonly duplicatePayloadWindowMs?: number;
  readonly now?: () => number;
}

export interface FormSubmitReplayGuard {
  /**
   * Checks whether a submit action is permitted right now, recording the timestamp
   * and canonical payload signature if accepted. Stepper-only (`kind === 'step'`) transitions
   * always pass immediately without tripping submit cooldowns.
   */
  tryAcquire(payload: JsonObject, kind?: 'submit' | 'step'): {
    readonly allowed: boolean;
    readonly reason?: 'rapid_click_throttled' | 'duplicate_payload_throttled';
  };
  reset(): void;
}

export function createFormSubmitReplayGuard(
  options: FormSubmitReplayGuardOptions = {},
): FormSubmitReplayGuard {
  const rapidWindow = options.rapidClickWindowMs ?? 350;
  const duplicateWindow = options.duplicatePayloadWindowMs ?? 1000;
  const nowFn = options.now ?? (() => Date.now());
  let lastSubmitAt = -Infinity;
  let lastSignature = '';

  return {
    tryAcquire(payload: JsonObject, kind: 'submit' | 'step' = 'submit') {
      if (kind === 'step') {
        return { allowed: true };
      }
      const ts = nowFn();
      if (ts - lastSubmitAt < rapidWindow) {
        return { allowed: false, reason: 'rapid_click_throttled' };
      }
      const sortedKeys = Object.keys(payload).sort();
      const signature = JSON.stringify(
        Object.fromEntries(sortedKeys.map((k) => [k, payload[k]])),
      );
      if (signature === lastSignature && ts - lastSubmitAt < duplicateWindow) {
        return { allowed: false, reason: 'duplicate_payload_throttled' };
      }
      lastSubmitAt = ts;
      lastSignature = signature;
      return { allowed: true };
    },
    reset(): void {
      lastSubmitAt = -Infinity;
      lastSignature = '';
    },
  };
}
