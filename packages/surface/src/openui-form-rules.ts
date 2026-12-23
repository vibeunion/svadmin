/**
 * OpenUI 1.0 Declarative Form Rule Engine (`required`, `email`, `url`, `min`, `max`,
 * `minLength`, `maxLength`, `pattern`, `custom`) supporting both flat rule objects and
 * `rules: readonly OpenUIFormRule[]` arrays.
 */

import type { JsonValue } from './types.js';

export type OpenUICustomRuleFn = (
  value: unknown,
  fieldLabel?: string,
) => boolean | string | null | undefined;

export interface OpenUICustomRuleDescriptor {
  readonly validate?: OpenUICustomRuleFn;
  readonly predicate?: OpenUICustomRuleFn;
  readonly pattern?: string;
  readonly message?: string;
}

export type OpenUICustomRule =
  | string
  | OpenUICustomRuleFn
  | OpenUICustomRuleDescriptor;

export interface OpenUIFormRule {
  readonly type?: string;
  readonly rule?: string;
  readonly name?: string;
  readonly key?: string;
  readonly value?: unknown;
  readonly required?: boolean;
  readonly email?: boolean;
  readonly url?: boolean;
  readonly numeric?: boolean;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly min?: number;
  readonly max?: number;
  readonly pattern?: string;
  readonly custom?: OpenUICustomRule;
  readonly validate?: OpenUICustomRuleFn;
  readonly predicate?: OpenUICustomRuleFn;
  readonly message?: string;
  readonly [key: string]: unknown;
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
  readonly custom?: OpenUICustomRule;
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
  'required', 'email', 'url', 'numeric', 'minLength', 'maxLength', 'min', 'max', 'pattern', 'custom',
]);
const BOOLEAN_RULE_KEYS: ReadonlySet<string> = new Set(['required', 'email', 'url', 'numeric']);
const NAMED_RULE_KEYS: ReadonlySet<string> = new Set([
  'required', 'email', 'url', 'numeric', 'minLength', 'maxLength', 'min', 'max', 'pattern', 'custom',
]);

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

function normalizeCustomRule(raw: unknown, message?: unknown): OpenUICustomRule | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === 'string' || typeof raw === 'function') {
    if (typeof raw === 'function' && typeof message === 'string' && message.trim()) {
      return { validate: raw as OpenUICustomRuleFn, message: message.trim() };
    }
    return raw as OpenUICustomRule;
  }
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as Record<string, unknown>;
    const validate =
      typeof rec['validate'] === 'function'
        ? (rec['validate'] as OpenUICustomRuleFn)
        : typeof rec['predicate'] === 'function'
          ? (rec['predicate'] as OpenUICustomRuleFn)
          : undefined;
    const pattern = typeof rec['pattern'] === 'string' ? rec['pattern'] : undefined;
    const msg = typeof rec['message'] === 'string' ? rec['message'] : typeof message === 'string' ? message : undefined;
    return {
      ...(validate ? { validate } : {}),
      ...(pattern ? { pattern } : {}),
      ...(msg ? { message: msg } : {}),
    };
  }
  return undefined;
}

function applyRuleArrayEntry(out: Record<string, unknown>, entry: unknown): void {
  if (typeof entry === 'string') {
    if (NAMED_RULE_KEYS.has(entry)) {
      if (entry === 'custom') out['custom'] = entry;
      else out[entry] = true;
    }
    return;
  }
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return;
  const rec = entry as Record<string, unknown>;
  const kindRaw = rec['type'] ?? rec['rule'] ?? rec['name'] ?? rec['key'];
  const kind = typeof kindRaw === 'string' ? kindRaw : '';
  const message = rec['message'];
  if (kind && NAMED_RULE_KEYS.has(kind)) {
    if (kind === 'custom') {
      const custom = normalizeCustomRule(
        rec['validate'] ?? rec['predicate'] ?? rec['custom'] ?? rec['fn'],
        message,
      );
      if (custom !== undefined) out['custom'] = custom;
      return;
    }
    if (BOOLEAN_RULE_KEYS.has(kind)) {
      out[kind] = rec['value'] === undefined ? true : Boolean(rec['value']);
      return;
    }
    const val =
      kind === 'minLength' || kind === 'maxLength' || kind === 'min' || kind === 'max'
        ? rec['value'] ?? rec[kind]
        : rec['value'] ?? rec['pattern'];
    if (typeof val === 'number' || typeof val === 'string') out[kind] = val;
    return;
  }
  for (const key of RULE_KEYS) {
    if (key === 'custom') {
      const custom = normalizeCustomRule(
        rec['custom'] ?? rec['validate'] ?? rec['predicate'],
        message,
      );
      if (custom !== undefined) out['custom'] = custom;
    } else if (rec[key] !== undefined) {
      out[key] = rec[key];
    }
  }
}

/**
 * Extracts normalized validation rules from a field definition, a flat rules bag,
 * or an array of `OpenUIFormRule` descriptors (also honoring nested `validation`/`constraints`).
 */
export function extractOpenUIFieldRules(candidate: unknown): OpenUIFieldValidationRules {
  if (!candidate || typeof candidate !== 'object') return {};
  const out: Record<string, unknown> = {};
  if (Array.isArray(candidate)) {
    for (const entry of candidate) applyRuleArrayEntry(out, entry);
    return out as OpenUIFieldValidationRules;
  }
  const rec = candidate as Record<string, unknown>;
  for (const key of RULE_KEYS) {
    if (key === 'custom') {
      const custom = normalizeCustomRule(rec['custom'], rec['customMessage']);
      if (custom !== undefined) out['custom'] = custom;
    } else if (rec[key] !== undefined) {
      out[key] = rec[key];
    }
  }
  const nestedCandidates = [rec['rules'], rec['validation'], rec['constraints']];
  for (const nested of nestedCandidates) {
    if (Array.isArray(nested)) {
      for (const entry of nested) applyRuleArrayEntry(out, entry);
    } else if (nested && typeof nested === 'object') {
      const inner = extractOpenUIFieldRules(nested);
      Object.assign(out, inner);
    }
  }
  return out as OpenUIFieldValidationRules;
}

function runCustomRule(
  rule: OpenUICustomRule,
  value: unknown,
  fieldLabel?: string,
): string | null {
  if (typeof rule === 'string') {
    const regex = compileSafeFieldRegex(rule);
    if (regex && !regex.test(String(value))) return 'Invalid format';
    return null;
  }
  if (typeof rule === 'function') {
    try {
      const outcome = rule(value, fieldLabel);
      if (outcome === false) return 'Invalid value';
      if (typeof outcome === 'string' && outcome.trim()) return outcome;
      return null;
    } catch {
      return 'Invalid value';
    }
  }
  if (rule && typeof rule === 'object') {
    if (rule.pattern) {
      const regex = compileSafeFieldRegex(rule.pattern);
      if (regex && !regex.test(String(value))) return rule.message ?? 'Invalid format';
    }
    if (rule.validate) {
      try {
        const outcome = rule.validate(value, fieldLabel);
        if (outcome === false) return rule.message ?? 'Invalid value';
        if (typeof outcome === 'string' && outcome.trim()) return outcome;
        return null;
      } catch {
        return rule.message ?? 'Invalid value';
      }
    }
  }
  return null;
}

/**
 * Validates a single value against the official OpenUI 1.0 declarative form rules.
 */
export function validateOpenUIFieldRules(
  valueOrRules: unknown,
  rulesOrValue: unknown,
  fieldLabel?: string,
): OpenUIFieldRuleValidationResult {
  const firstExtracted = extractOpenUIFieldRules(valueOrRules);
  const secondExtracted = extractOpenUIFieldRules(rulesOrValue);
  const looksLikeRuleBag = (candidate: unknown): boolean => {
    if (Array.isArray(candidate)) return candidate.length > 0;
    if (!candidate || typeof candidate !== 'object') return false;
    const rec = candidate as Record<string, unknown>;
    if ('rules' in rec || 'validation' in rec || 'constraints' in rec) return true;
    return [...RULE_KEYS].some((key) => rec[key] !== undefined);
  };
  const looksLikeFieldDef = (candidate: unknown): boolean => {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return false;
    const rec = candidate as Record<string, unknown>;
    return 'name' in rec || 'kind' in rec || 'label' in rec;
  };
  const firstIsFieldDef = looksLikeFieldDef(valueOrRules) && !looksLikeRuleBag(rulesOrValue);
  const firstIsBag = looksLikeRuleBag(valueOrRules);
  const secondIsBag = looksLikeRuleBag(rulesOrValue);
  let value: unknown;
  let rules: OpenUIFieldValidationRules;
  if (firstIsFieldDef) {
    rules = firstExtracted;
    value = rulesOrValue;
  } else if (firstIsBag && !secondIsBag) {
    rules = firstExtracted;
    value = rulesOrValue;
  } else if (!firstIsBag && secondIsBag) {
    rules = secondExtracted;
    value = valueOrRules;
  } else if (firstIsBag) {
    rules = firstExtracted;
    value = rulesOrValue;
  } else {
    rules = secondExtracted;
    value = valueOrRules;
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
    const trimmed = strVal.trim();
    const strictDecimal = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/iu.test(trimmed);
    if (!strictDecimal || !Number.isFinite(Number(trimmed))) errors.push('Must be numeric');
  }
  if (rules.minLength !== undefined && strVal.length < rules.minLength) errors.push(`Min length ${rules.minLength}`);
  if (rules.maxLength !== undefined && strVal.length > rules.maxLength) errors.push(`Max length ${rules.maxLength}`);
  if (rules.min !== undefined || rules.max !== undefined) {
    const num = typeof value === 'number' ? value : Number(strVal.trim());
    if (!Number.isFinite(num) || (typeof value === 'string' && !/^[+-]?\d+(?:\.\d+)?$/u.test(value.trim()))) {
      errors.push('Must be numeric');
    } else {
      if (rules.min !== undefined && num < rules.min) errors.push(`Min ${rules.min}`);
      if (rules.max !== undefined && num > rules.max) errors.push(`Max ${rules.max}`);
    }
  }
  if (rules.pattern) {
    const regex = compileSafeFieldRegex(rules.pattern);
    if (regex && !regex.test(strVal)) errors.push('Invalid format');
  }
  if (rules.custom !== undefined) {
    const customError = runCustomRule(rules.custom, value, fieldLabel);
    if (customError) errors.push(customError);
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

interface OpenUIFormFieldLike {
  readonly name?: string;
  readonly label?: string;
  readonly kind?: string;
  readonly required?: boolean;
  readonly rules?: readonly OpenUIFormRule[] | OpenUIFieldValidationRules;
  readonly [key: string]: unknown;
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
    const rulesBase = extractOpenUIFieldRules(field);
    const inferred: OpenUIFieldValidationRules = {
      ...rulesBase,
      ...(field.kind === 'number' || field.kind === 'slider' ? { numeric: rulesBase.numeric ?? true } : {}),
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
