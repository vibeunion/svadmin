import { getContext, hasContext, setContext } from 'svelte';
import type { Snippet } from 'svelte';
import type { FormRule } from '../form-context.svelte.js';
import type { ProFormColProps } from '../auto-form-pro-utils.js';
import { isPlainTransformRecord } from '../auto-form-values.js';

export type ProFormFieldWidth = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number | string;
export type ProFormFieldName = string | readonly (string | number)[];

export function normalizeProFormFieldName(name: ProFormFieldName | undefined): string | undefined {
  if (name === undefined) return undefined;
  return Array.isArray(name) ? name.map(String).join('.') : String(name);
}

export function proFormPathSegments(name: ProFormFieldName): string[] {
  return Array.isArray(name) ? name.map(String) : String(name).split('.');
}

function isRecordContainer(val: unknown): val is Record<string, unknown> {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

export function getProFormPathValue(root: Record<string, unknown>, name: ProFormFieldName): unknown {
  if (!Array.isArray(name)) {
    const key = String(name);
    if (Object.prototype.hasOwnProperty.call(root, key)) return root[key];
    if (!key.includes('.')) return undefined;
  }
  const segs = proFormPathSegments(name);
  let cur: unknown = root;
  for (const seg of segs) {
    if (Array.isArray(cur) && /^(0|[1-9]\d*)$/.test(seg)) {
      cur = cur[Number(seg)];
    } else if (isRecordContainer(cur) && Object.prototype.hasOwnProperty.call(cur, seg)) {
      cur = cur[seg];
    } else {
      return undefined;
    }
  }
  return cur;
}

export function hasProFormPathValue(root: Record<string, unknown>, name: ProFormFieldName): boolean {
  if (!Array.isArray(name)) {
    const key = String(name);
    if (Object.prototype.hasOwnProperty.call(root, key)) return true;
    if (!key.includes('.')) return false;
  }
  const segs = proFormPathSegments(name);
  let cur: unknown = root;
  for (const seg of segs) {
    if (Array.isArray(cur) && /^(0|[1-9]\d*)$/.test(seg)) {
      const idx = Number(seg);
      if (idx >= cur.length) return false;
      cur = cur[idx];
    } else if (isRecordContainer(cur) && Object.prototype.hasOwnProperty.call(cur, seg)) {
      cur = cur[seg];
    } else {
      return false;
    }
  }
  return true;
}

export function setProFormPathValue(
  root: Record<string, unknown>,
  name: ProFormFieldName,
  nextVal: unknown,
): Record<string, unknown> {
  const isExplicitArray = Array.isArray(name);
  if (!isExplicitArray) {
    const key = String(name);
    if (!key.includes('.') || Object.prototype.hasOwnProperty.call(root, key)) {
      return { ...root, [key]: nextVal };
    }
    const firstSeg = key.split('.')[0] ?? '';
    if (!isRecordContainer(root[firstSeg]) && !Array.isArray(root[firstSeg])) {
      return { ...root, [key]: nextVal };
    }
  }
  const segs = proFormPathSegments(name);
  if (segs.length === 0) return root;
  const setRec = (node: unknown, idx: number): unknown => {
    const seg = segs[idx] ?? '';
    if (idx === segs.length - 1) {
      if (Array.isArray(node) && /^(0|[1-9]\d*)$/.test(seg)) {
        const copy = [...node];
        copy[Number(seg)] = nextVal;
        return copy;
      }
      return { ...(isRecordContainer(node) ? node : {}), [seg]: nextVal };
    }
    const nextSeg = segs[idx + 1] ?? '';
    const childBase = Array.isArray(node) && /^(0|[1-9]\d*)$/.test(seg)
      ? node[Number(seg)]
      : isRecordContainer(node)
        ? node[seg]
        : undefined;
    const defaultChild = /^(0|[1-9]\d*)$/.test(nextSeg) ? [] : {};
    const updatedChild = setRec(childBase ?? defaultChild, idx + 1);
    if (Array.isArray(node) && /^(0|[1-9]\d*)$/.test(seg)) {
      const copy = [...node];
      copy[Number(seg)] = updatedChild;
      return copy;
    }
    return { ...(isRecordContainer(node) ? node : {}), [seg]: updatedChild };
  };
  return setRec(root, 0) as Record<string, unknown>;
}

export function deleteProFormPathValue(
  root: Record<string, unknown>,
  name: ProFormFieldName,
): Record<string, unknown> {
  if (!Array.isArray(name)) {
    const key = String(name);
    if (!key.includes('.') || Object.prototype.hasOwnProperty.call(root, key)) {
      const next = { ...root };
      Reflect.deleteProperty(next, key);
      return next;
    }
  }
  const segs = proFormPathSegments(name);
  if (segs.length === 0) return root;
  const delRec = (node: unknown, idx: number): unknown => {
    const seg = segs[idx] ?? '';
    if (Array.isArray(node) && /^(0|[1-9]\d*)$/.test(seg)) {
      const arrIdx = Number(seg);
      if (arrIdx >= node.length || idx === segs.length - 1) return node;
      const copy = [...node];
      copy[arrIdx] = delRec(copy[arrIdx], idx + 1);
      return copy;
    }
    if (!isRecordContainer(node)) return node;
    if (idx === segs.length - 1) {
      const copy = { ...node };
      Reflect.deleteProperty(copy, seg);
      return copy;
    }
    if (!Object.prototype.hasOwnProperty.call(node, seg)) return node;
    return { ...node, [seg]: delRec(node[seg], idx + 1) };
  };
  return delRec(root, 0) as Record<string, unknown>;
}

export function applyProFormTransforms(
  raw: Record<string, unknown>,
  registry: ReadonlyMap<string, { path: ProFormFieldName; fn: ProFormValueHook }>,
): Record<string, unknown> {
  let next = { ...raw };
  for (const [key, entry] of registry.entries()) {
    if (!hasProFormPathValue(next, entry.path)) continue;
    const val = getProFormPathValue(next, entry.path);
    const transformed = entry.fn(val, next);
    const segs = proFormPathSegments(entry.path);
    const isNested = segs.length > 1 && (Array.isArray(entry.path) || !Object.prototype.hasOwnProperty.call(next, String(entry.path)));
    if (isPlainTransformRecord(transformed)) {
      next = deleteProFormPathValue(next, entry.path);
      if (isNested) {
        const parentPath = segs.slice(0, -1);
        const parentNode = getProFormPathValue(next, parentPath);
        if (isRecordContainer(parentNode) || parentNode === undefined) {
          next = setProFormPathValue(next, parentPath, {
            ...(isRecordContainer(parentNode) ? parentNode : {}),
            ...transformed,
          });
        } else {
          next = { ...next, ...transformed };
        }
      } else {
        next = { ...next, ...transformed };
      }
    } else if (isNested) {
      next = setProFormPathValue(next, entry.path, transformed);
    } else {
      next[key] = transformed;
    }
  }
  return next;
}

export function formatDateRangePart(
  raw: string | null | undefined,
  dataFormat?: string | ((value: string | null) => string) | undefined,
): string | null {
  if (raw === undefined || raw === null || raw === '') return null;
  if (typeof dataFormat === 'function') return dataFormat(raw);
  if (!dataFormat) return raw;
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!match) return raw;
  const [, yyyy = '', mm = '', dd = '', hh = '00', min = '00', ss = '00'] = match;
  return dataFormat
    .replaceAll('YYYY', yyyy)
    .replaceAll('MM', mm)
    .replaceAll('DD', dd)
    .replaceAll('HH', hh)
    .replaceAll('mm', min)
    .replaceAll('ss', ss);
}

export function toDateRangeInputObject(raw: unknown): { start: string | null; end: string | null } {
  if (Array.isArray(raw)) {
    const start = raw[0] === undefined || raw[0] === null ? null : String(raw[0]);
    const end = raw[1] === undefined || raw[1] === null ? null : String(raw[1]);
    return { start, end };
  }
  if (raw && typeof raw === 'object') {
    const rec = raw as { start?: unknown; end?: unknown };
    return {
      start: rec.start === undefined || rec.start === null ? null : String(rec.start),
      end: rec.end === undefined || rec.end === null ? null : String(rec.end),
    };
  }
  return { start: null, end: null };
}

export function buildDateRangeTransformHook(opts: {
  dataFormat?: string | ((value: string | null) => string) | undefined;
  valueFormat?: 'object' | 'tuple' | undefined;
  transformKeys?: readonly [string, string] | undefined;
  transform?: ProFormValueHook | undefined;
}): ProFormValueHook | undefined {
  const { dataFormat, valueFormat, transformKeys, transform } = opts;
  if (!transform && !dataFormat && !transformKeys && valueFormat !== 'tuple') {
    return undefined;
  }
  return (val, allValues) => {
    const obj = toDateRangeInputObject(val);
    const start = formatDateRangePart(obj.start, dataFormat);
    const end = formatDateRangePart(obj.end, dataFormat);
    if (transformKeys) {
      const split: Record<string, unknown> = {
        [transformKeys[0]]: start,
        [transformKeys[1]]: end,
      };
      return transform ? transform(split, allValues) : split;
    }
    if (valueFormat === 'tuple' || (valueFormat === undefined && Array.isArray(val))) {
      const tuple: [string | null, string | null] = [start, end];
      return transform ? transform(tuple, allValues) : tuple;
    }
    const nextObj = { start, end };
    return transform ? transform(nextObj, allValues) : nextObj;
  };
}

export function deserializeProFormUrlValue(raw: string, templateValue?: unknown): unknown {
  if (typeof templateValue === 'boolean') {
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return raw;
  }
  if (typeof templateValue === 'number') {
    if (raw.trim() !== '') {
      const num = Number(raw);
      if (Number.isFinite(num)) return num;
    }
    return raw;
  }
  if (Array.isArray(templateValue)) {
    if (raw.startsWith('[')) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch { /* fallback */ }
    }
    return raw === '' ? [] : raw.split(',');
  }
  if (typeof templateValue === 'string') return raw;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  if ((raw.startsWith('[') && raw.endsWith(']')) || (raw.startsWith('{') && raw.endsWith('}'))) {
    try { return JSON.parse(raw); } catch { /* literal string */ }
  }
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(raw)) {
    const num = Number(raw);
    if (Number.isFinite(num)) return num;
  }
  return raw;
}

export const PRO_FORM_FIELDSET_CTX_KEY = Symbol.for('svadmin-pro-form-fieldset');

export function allocateFieldSetSlotName(name: ProFormFieldName | undefined): ProFormFieldName | undefined {
  if (name !== undefined) return name;
  try {
    if (hasContext(PRO_FORM_FIELDSET_CTX_KEY)) {
      const fsCtx = getContext<{ allocateIndex: () => number }>(PRO_FORM_FIELDSET_CTX_KEY);
      return String(fsCtx.allocateIndex());
    }
  } catch {
    // outside component init
  }
  return undefined;
}

export type ProFormSubmitterRender = Snippet<
  [{ submit: () => void; reset: () => void; submitting: boolean; values: Record<string, unknown> }]
>;

export interface ProFormSubmitterConfig {
  searchConfig?: {
    submitText?: string | undefined;
    resetText?: string | undefined;
  } | undefined;
  resetButtonProps?: {
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
  } | undefined;
  submitButtonProps?: {
    disabled?: boolean | undefined;
    loading?: boolean | undefined;
  } | undefined;
  render?: ProFormSubmitterRender | undefined;
}

export interface ProFormInstance {
  getFieldValue: (name: ProFormFieldName) => unknown;
  getFieldsValue: () => Record<string, unknown>;
  setFieldValue: (name: ProFormFieldName, value: unknown) => void;
  setFieldsValue: (values: Record<string, unknown>) => void;
  resetFields: (names?: ProFormFieldName[]) => void;
  validateFields: (names?: ProFormFieldName[]) => Promise<Record<string, unknown>>;
  validateAll: () => Promise<boolean>;
  submit: () => Promise<void>;
  reset: () => void;
}

export interface ProFormFinishFailedInfo {
  values: Record<string, unknown>;
  errorFields: Array<{ name: string; errors: string[] }>;
}

export type ProFormValueHook = (value: unknown, values: Record<string, unknown>) => unknown;

export interface ProFormContextValue {
  readonly values: Record<string, unknown>;
  readonly rootValues?: Record<string, unknown> | undefined;
  readonly errors: Record<string, string | undefined>;
  readonly readonly: boolean;
  readonly disabled: boolean;
  readonly size?: 'mini' | 'small' | 'default' | 'large';
  readonly layout: 'vertical' | 'horizontal' | 'inline';
  readonly labelWidth?: number | string | undefined;
  readonly labelAlign?: 'left' | 'right' | undefined;
  readonly labelCol?: ProFormColProps | undefined;
  readonly wrapperCol?: ProFormColProps | undefined;
  readonly grid: boolean;
  readonly colProps: ProFormColProps | undefined;
  readonly submitting: boolean;
  readonly validateTrigger?: 'change' | 'blur' | 'submit' | ReadonlyArray<'change' | 'blur' | 'submit'> | undefined;
  readonly scrollToFirstError?: boolean | ScrollIntoViewOptions | undefined;
  readonly autoFocusFirstInput?: boolean | undefined;
  readonly formRef?: ProFormInstance | undefined;
  getValue: (name: string) => unknown;
  setValue: (name: string, next: unknown) => void;
  getPathValue?: ((name: ProFormFieldName) => unknown) | undefined;
  setPathValue?: ((name: ProFormFieldName, next: unknown) => void) | undefined;
  registerField: (name: ProFormFieldName, getRules: () => readonly FormRule[]) => () => void;
  registerTransform?: (name: ProFormFieldName, fn: ProFormValueHook) => () => void;
  registerConvertValue?: (name: ProFormFieldName, fn: ProFormValueHook) => () => void;
  notifyFieldBlur?: (name: ProFormFieldName) => void;
  validateField: (name: ProFormFieldName) => Promise<boolean>;
  validateFieldSync?: ((name: ProFormFieldName) => boolean | Promise<boolean>) | undefined;
  validateAll: () => Promise<boolean>;
  reset: () => void;
  submit: () => Promise<void>;
}

const PRO_FORM_CTX_KEY = Symbol('svadmin-pro-form-context');

const PRO_FORM_WIDTH_MAP: Readonly<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', string>> = {
  xs: '104px',
  sm: '216px',
  md: '328px',
  lg: '440px',
  xl: '552px',
};

export function resolveProFormWidthStyle(width: ProFormFieldWidth | undefined): string | undefined {
  if (width === undefined) return undefined;
  if (typeof width === 'number') return `width: ${width}px; max-width: 100%;`;
  if (width in PRO_FORM_WIDTH_MAP) {
    return `width: ${PRO_FORM_WIDTH_MAP[width as keyof typeof PRO_FORM_WIDTH_MAP]}; max-width: 100%;`;
  }
  return `width: ${width}; max-width: 100%;`;
}

export function provideProFormContext(ctx: ProFormContextValue): ProFormContextValue {
  setContext(PRO_FORM_CTX_KEY, ctx);
  return ctx;
}

export function readProFormValue(ctx: ProFormContextValue, name: ProFormFieldName): unknown {
  return ctx.getPathValue ? ctx.getPathValue(name) : ctx.getValue(normalizeProFormFieldName(name) ?? '');
}

export function writeProFormValue(ctx: ProFormContextValue, name: ProFormFieldName, next: unknown): void {
  if (ctx.setPathValue) {
    ctx.setPathValue(name, next);
    return;
  }
  ctx.setValue(normalizeProFormFieldName(name) ?? '', next);
}

export function useOptionalProFormContext(): ProFormContextValue | undefined {
  try {
    return hasContext(PRO_FORM_CTX_KEY) ? getContext<ProFormContextValue>(PRO_FORM_CTX_KEY) : undefined;
  } catch {
    return undefined;
  }
}

export interface StepsFormStepsProps {
  direction?: 'horizontal' | 'vertical' | undefined;
  size?: 'default' | 'small' | undefined;
  type?: 'default' | 'navigation' | 'inline' | undefined;
  progressDot?: boolean | undefined;
  showProgress?: boolean | undefined;
  class?: string | undefined;
  style?: string | undefined;
}

export interface StepsFormStepProps {
  disabled?: boolean | undefined;
  subTitle?: string | undefined;
  description?: string | undefined;
  class?: string | undefined;
}

export interface RegisteredStepFormEntry {
  id: string;
  name?: string | undefined;
  title: string;
  description?: string | undefined;
  stepProps?: StepsFormStepProps | undefined;
  onFinish?:
    | ((values: Record<string, unknown>) => boolean | undefined | Promise<boolean | undefined>)
    | ((values: Record<string, unknown>) => void)
    | ((values: Record<string, unknown>) => Promise<void>)
    | undefined;
  validateStep: () => boolean | Promise<boolean>;
  getFieldKeys?: (() => readonly string[]) | undefined;
}

export interface StepsFormRegistryContext {
  registerStep: (entry: RegisteredStepFormEntry) => () => void;
  isStepActive: (id: string) => boolean;
  readonly destroyInactiveStep?: boolean | undefined;
  readonly proFormCtx: ProFormContextValue;
}

export const STEPS_FORM_CTX_KEY = Symbol.for('svadmin-steps-form-ctx');

export function isProFormThenable<T = unknown>(value: unknown): value is PromiseLike<T> {
  return (typeof value === 'object' || typeof value === 'function')
    && value !== null
    && typeof (value as { then?: unknown }).then === 'function';
}

export function runFieldValidationRulesSyncOrAsync(
  name: string,
  value: unknown,
  rules: readonly FormRule[],
  values: Record<string, unknown>,
  requiredMessage = `${name} is required`,
): string | undefined | Promise<string | undefined> {
  for (let i = 0; i < rules.length; i += 1) {
    const rule = rules[i];
    if (!rule) continue;
    if (rule.required) {
      const empty =
        value === undefined
        || value === null
        || value === ''
        || (Array.isArray(value) && value.length === 0);
      if (empty) return rule.message ?? requiredMessage;
    }
    if (rule.min !== undefined && typeof value === 'string' && value.length < rule.min) {
      return rule.message ?? `Minimum length is ${rule.min}`;
    }
    if (rule.max !== undefined && typeof value === 'string' && value.length > rule.max) {
      return rule.message ?? `Maximum length is ${rule.max}`;
    }
    if (rule.pattern && typeof value === 'string' && value && !rule.pattern.test(value)) {
      return rule.message ?? 'Invalid format';
    }
    if (rule.validator) {
      const res = rule.validator(value, values);
      if (isProFormThenable<string | undefined>(res)) {
        return (async () => {
          const msg = await res;
          if (typeof msg === 'string' && msg) return msg;
          return runFieldValidationRulesSyncOrAsync(name, value, rules.slice(i + 1), values, requiredMessage);
        })();
      }
      if (typeof res === 'string' && res) return res;
    }
  }
  return undefined;
}

export async function runFieldValidationRules(
  name: string,
  value: unknown,
  rules: readonly FormRule[],
  values: Record<string, unknown>,
  requiredMessage = `${name} is required`,
): Promise<string | undefined> {
  return runFieldValidationRulesSyncOrAsync(name, value, rules, values, requiredMessage);
}
