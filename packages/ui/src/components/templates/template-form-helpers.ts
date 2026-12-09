import type { Snippet } from 'svelte';
import type { FieldDefinition } from '@svadmin/core';
import { runFieldValidation, type FormRule } from '../form-context.svelte.js';
import type { DescriptionItem } from '../content/DescriptionList.svelte';
import type { ProDescriptionItem } from '../ProDescriptions.svelte';
import type { LightFilterItem } from '../light-filter-types.js';

export interface TemplateFieldInput extends FieldDefinition {
  rules?: readonly FormRule[];
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
}

export function validateTemplateFieldSync(
  fields: readonly TemplateFieldInput[],
  values: Record<string, unknown>,
  isZh: boolean,
  translate?: (key: string, params?: Record<string, string | number>) => string | undefined,
): { errors: Record<string, string>; hasAsyncValidators: boolean } {
  const nextErrors: Record<string, string> = {};
  let hasAsyncValidators = false;
  const tOr = (key: string, fallback: string): string => {
    const out = translate?.(key);
    return out && out !== key ? out : fallback;
  };
  for (const field of fields) {
    const rules: FormRule[] = [...(field.rules ?? [])];
    if (rules.some((r) => Boolean(r.validator))) hasAsyncValidators = true;
    const val = values[field.key];
    const empty = val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0)
      || (typeof val === 'string' && (field.type === 'text' || field.type === 'textarea' || field.type === 'email') && val.trim() === '');
    if (field.required && empty) {
      const reqRule = rules.find((r) => r.required);
      nextErrors[field.key] = reqRule?.message ?? (isZh ? `请填写${field.label}` : `${field.label} is required`);
      continue;
    }
    if (empty) continue;
    for (const rule of rules) {
      if (rule.type === 'email' && (typeof val !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val))) {
        nextErrors[field.key] = rule.message ?? tOr('validation.invalidEmail', 'Invalid email format');
        break;
      }
      if (rule.min !== undefined && Number(val) < rule.min) {
        nextErrors[field.key] = rule.message ?? `Minimum value is ${rule.min}`;
        break;
      }
      if (rule.max !== undefined && Number(val) > rule.max) {
        nextErrors[field.key] = rule.message ?? `Maximum value is ${rule.max}`;
        break;
      }
      if (rule.minLength !== undefined && String(val).length < rule.minLength) {
        nextErrors[field.key] = rule.message ?? `Minimum length is ${rule.minLength}`;
        break;
      }
      if (rule.maxLength !== undefined && String(val).length > rule.maxLength) {
        nextErrors[field.key] = rule.message ?? `Maximum length is ${rule.maxLength}`;
        break;
      }
      if (rule.pattern && !rule.pattern.test(String(val))) {
        nextErrors[field.key] = rule.message ?? tOr('validation.invalidFormat', 'Invalid format');
        break;
      }
    }
    if (!nextErrors[field.key]) {
      if (field.type === 'email' && (typeof val !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val))) {
        nextErrors[field.key] = tOr('validation.invalidEmail', 'Invalid email format');
      } else if (field.min !== undefined && Number(val) < field.min) {
        nextErrors[field.key] = `Minimum value is ${field.min}`;
      } else if (field.max !== undefined && Number(val) > field.max) {
        nextErrors[field.key] = `Maximum value is ${field.max}`;
      } else if (field.pattern && !field.pattern.test(String(val))) {
        nextErrors[field.key] = tOr('validation.invalidFormat', 'Invalid format');
      }
    }
  }
  return { errors: nextErrors, hasAsyncValidators };
}

export async function validateTemplateFieldList(
  fields: readonly TemplateFieldInput[],
  values: Record<string, unknown>,
  isZh: boolean,
  translate?: (key: string, params?: Record<string, string | number>) => string | undefined,
): Promise<Record<string, string>> {
  const nextErrors: Record<string, string> = {};
  for (const field of fields) {
    const rules: FormRule[] = [...(field.rules ?? [])];
    if (field.required && !rules.some((r) => r.required)) {
      rules.unshift({
        required: true,
        whitespace: field.type === 'text' || field.type === 'textarea' || field.type === 'email',
        message: isZh ? `请填写${field.label}` : `${field.label} is required`,
      });
    }
    if (field.type === 'email' && !rules.some((r) => r.type === 'email')) {
      rules.push({ type: 'email' });
    }
    if (field.min !== undefined && !rules.some((r) => r.min !== undefined)) {
      rules.push({ min: field.min });
    }
    if (field.max !== undefined && !rules.some((r) => r.max !== undefined)) {
      rules.push({ max: field.max });
    }
    if (field.minLength !== undefined && !rules.some((r) => r.minLength !== undefined)) {
      rules.push({ minLength: field.minLength });
    }
    if (field.maxLength !== undefined && !rules.some((r) => r.maxLength !== undefined)) {
      rules.push({ maxLength: field.maxLength });
    }
    if (field.pattern && !rules.some((r) => r.pattern !== undefined)) {
      rules.push({ pattern: field.pattern });
    }
    const err = await runFieldValidation(values[field.key], values, rules, Boolean(field.required), field.label, translate);
    if (err) nextErrors[field.key] = err;
  }
  return nextErrors;
}

export function toProDescriptionItems(
  items: readonly (DescriptionItem & { key?: string | undefined; tooltip?: string | undefined; copyable?: boolean | undefined; editable?: boolean | undefined })[],
): ProDescriptionItem[] {
  return items.map((item, idx) => {
    const isSnippet = typeof item.value === 'function';
    const base: ProDescriptionItem = {
      key: item.key ?? `desc-${idx}-${item.label}`,
      label: item.label,
      ...(item.span !== undefined ? { span: item.span } : {}),
      ...(item.tooltip !== undefined ? { tooltip: item.tooltip } : {}),
      ...(item.copyable !== undefined ? { copyable: item.copyable } : {}),
      ...(item.editable !== undefined ? { editable: item.editable } : {}),
    };
    if (isSnippet) {
      base.render = item.value as Snippet<[{ value: unknown; item: ProDescriptionItem; record: Record<string, unknown> }]>;
    } else if (item.href) {
      base.value = item.value;
      base.renderText = (v) => String(v ?? '—');
    } else {
      base.value = item.value;
    }
    return base;
  });
}

export function filterStaticSearchRows(
  rows: readonly Record<string, unknown>[],
  filterItems: readonly LightFilterItem[] | undefined,
  filterValues: Record<string, unknown>,
): Record<string, unknown>[] {
  if (!filterItems || filterItems.length === 0) return [...rows];
  const activeEntries = Object.entries(filterValues).filter(
    ([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0),
  );
  if (activeEntries.length === 0) return [...rows];
  return rows.filter((row) =>
    activeEntries.every(([key, target]) => {
      const cell = row[key];
      if (typeof target === 'string') {
        const item = filterItems.find((i) => i.key === key);
        if (!item?.type || item.type === 'select' || item.type === 'date') {
          return String(cell ?? '') === target;
        }
        return String(cell ?? '').toLowerCase().includes(target.toLowerCase());
      }
      if (typeof target === 'boolean' || typeof target === 'number') {
        return cell === target || String(cell ?? '') === String(target);
      }
      if (Array.isArray(target)) {
        return target.some((entry) => String(cell ?? '') === String(entry));
      }
      if (typeof target === 'object' && target !== null) {
        const dr = target as { start?: string | null; end?: string | null };
        if (!dr.start && !dr.end) return true;
        const valStr = String(cell ?? '');
        if (dr.start && valStr < dr.start) return false;
        if (dr.end && valStr > dr.end) return false;
        return true;
      }
      return true;
    }),
  );
}
