/**
 * Scoped Generative Form Runtime, Dynamic Conditional Validation (`visibleWhen` / `requiredWhen`),
 * Strict Decimal Guard, `DateRange` & Base64-Free `SurfaceFileHandle`, and 350ms/1000ms Anti-Replay
 * (`@svadmin/surface/openui` — Horizon-9 `h9-3`).
 */

import type { JsonObject, JsonPrimitive, JsonValue } from './types.js';
import {
  extractOpenUIFieldRules,
  validateOpenUIFieldRules,
  type OpenUICustomRule,
  type OpenUIFieldValidationRules,
  type OpenUIFormRule,
} from './openui-form-rules.js';

export {
  extractOpenUIFieldRules,
  validateOpenUIFieldRules,
  validateOpenUIFormValues,
  type OpenUICustomRule,
  type OpenUICustomRuleDescriptor,
  type OpenUICustomRuleFn,
  type OpenUIFieldRuleValidationResult,
  type OpenUIFieldValidationRules,
  type OpenUIFormRule,
  type OpenUIFormValuesValidationResult,
} from './openui-form-rules.js';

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
  readonly rules?: readonly OpenUIFormRule[] | OpenUIFieldValidationRules;
  readonly custom?: OpenUICustomRule;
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
      const numericFieldRules = extractOpenUIFieldRules(field);
      if (numericFieldRules.custom !== undefined || numericFieldRules.pattern !== undefined) {
        const numericRuleError = validateOpenUIFieldRules(
          numVal,
          {
            ...(numericFieldRules.custom !== undefined ? { custom: numericFieldRules.custom } : {}),
            ...(numericFieldRules.pattern !== undefined ? { pattern: numericFieldRules.pattern } : {}),
          },
          field.label,
        ).error;
        if (numericRuleError) {
          recordError(field.name, numericRuleError);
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
      const fieldRules = extractOpenUIFieldRules(field);
      const extraRuleError = validateOpenUIFieldRules(rawVal, fieldRules, field.label).error;
      if (extraRuleError) {
        recordError(field.name, extraRuleError);
        continue;
      }
    } else if (!isEmpty) {
      const fieldRules = extractOpenUIFieldRules(field);
      const extraRuleError = validateOpenUIFieldRules(rawVal, fieldRules, field.label).error;
      if (extraRuleError) {
        recordError(field.name, extraRuleError);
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
