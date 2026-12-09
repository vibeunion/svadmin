import type { FieldDefinition } from '@svadmin/core';
import {
  getProFormPathValue,
  hasProFormPathValue,
  setProFormPathValue,
  type ProFormFieldName,
  type ProFormValueHook,
  type RegisteredStepFormEntry,
} from './pro-form-context.svelte.js';

export function getDefaultForStepFieldType(field: FieldDefinition): unknown {
  switch (field.type) {
    case 'text':
    case 'textarea':
    case 'richtext':
    case 'image':
      return '';
    case 'number':
      return 0;
    case 'boolean':
      return false;
    case 'tags':
    case 'images':
    case 'multiselect':
      return [];
    case 'select':
      return field.options?.[0]?.value ?? '';
    case 'json':
      return {};
    default:
      return '';
  }
}

const FOCUSABLE_FIELD_SELECTOR = [
  'input:not([type="hidden"])',
  'textarea',
  'select',
  'button',
  '[tabindex]',
].join(', ');

function insideDisabledFieldset(candidate: HTMLElement): boolean {
  for (let parent = candidate.parentElement; parent; parent = parent.parentElement) {
    if (!(parent instanceof HTMLFieldSetElement) || !parent.disabled) continue;
    const legend = Array.from(parent.children).find((child) => child instanceof HTMLLegendElement);
    if (!legend?.contains(candidate)) return true;
  }
  return false;
}

export function focusFirstActionableControlInField(field: HTMLElement): boolean {
  for (const candidate of field.querySelectorAll<HTMLElement>(FOCUSABLE_FIELD_SELECTOR)) {
    if (candidate.matches(':disabled, [disabled], input[type="hidden"]')) continue;
    if (candidate.closest('[hidden], [inert], [aria-disabled="true"]')) continue;
    if (insideDisabledFieldset(candidate)) continue;
    candidate.focus();
    if (document.activeElement === candidate) return true;
  }
  return false;
}

export function applyStepsConvertValues(
  raw: Record<string, unknown>,
  registry: ReadonlyMap<string, { path: ProFormFieldName; fn: ProFormValueHook }>,
  convertedKeys: Set<string>,
): Record<string, unknown> {
  let next = { ...raw };
  for (const [key, entry] of registry.entries()) {
    if (hasProFormPathValue(next, entry.path)) {
      const cur = getProFormPathValue(next, entry.path);
      const converted = entry.fn(cur, next);
      next = Array.isArray(entry.path) && entry.path.length > 1
        ? setProFormPathValue(next, entry.path, converted)
        : { ...next, [key]: converted };
      convertedKeys.add(key);
    }
  }
  return next;
}

export function findFirstErrorStepIndex(
  registeredSteps: readonly RegisteredStepFormEntry[],
  errors: Record<string, string | undefined>,
): number {
  for (let idx = 0; idx < registeredSteps.length; idx += 1) {
    const entry = registeredSteps[idx];
    const keys = entry?.getFieldKeys?.() ?? [];
    if (keys.some((key) => Boolean(errors[key]))) {
      return idx;
    }
  }
  return -1;
}

export function createStepsProFormInstance(opts: {
  getValues: () => Record<string, unknown>;
  setFieldValue: (n: ProFormFieldName, v: unknown) => void;
  reset: () => void;
  validateField: (n: ProFormFieldName) => Promise<boolean>;
  validateAll: () => Promise<boolean>;
  submit: () => Promise<void>;
  getRulesEntries: () => Iterable<{ path: ProFormFieldName }>;
  getErrors: () => Record<string, string | undefined>;
  normalizeName: (n: ProFormFieldName) => string | undefined;
  getPathValue: (root: Record<string, unknown>, n: ProFormFieldName) => unknown;
}) {
  return {
    getFieldValue: (n: ProFormFieldName) => opts.getPathValue(opts.getValues(), n),
    getFieldsValue: () => ({ ...opts.getValues() }),
    setFieldValue: opts.setFieldValue,
    setFieldsValue: (patch: Record<string, unknown>) => {
      for (const [k, v] of Object.entries(patch)) opts.setFieldValue(k, v);
    },
    resetFields: () => opts.reset(),
    validateFields: async (names?: ProFormFieldName[]) => {
      const targets: ProFormFieldName[] = names && names.length > 0
        ? names
        : Array.from(opts.getRulesEntries()).map((e) => e.path);
      const errorFields: Array<{ name: string; errors: string[] }> = [];
      for (const n of targets) {
        const k = opts.normalizeName(n) ?? '';
        const ok = await opts.validateField(n);
        const msg = opts.getErrors()[k];
        if (!ok && msg) errorFields.push({ name: k, errors: [msg] });
      }
      if (errorFields.length > 0) throw { values: { ...opts.getValues() }, errorFields };
      return { ...opts.getValues() };
    },
    validateAll: opts.validateAll,
    submit: opts.submit,
    reset: opts.reset,
  };
}
