import { getContext, setContext, untrack } from 'svelte';
import { compareDecimalStrings, isValidDecimalString } from '../decimal-precision.js';
import type { FormValidateFieldsOptions } from '../form-validation-ergonomics.js';
import { useOptionalFormValuesContext, type FormValuesContext } from './form-values-context.js';
export interface FormRule {
  required?: boolean | undefined;
  whitespace?: boolean | undefined;
  enum?: readonly unknown[] | undefined;
  len?: number | undefined;
  warningOnly?: boolean | undefined;
  message?: string | undefined;
  min?: number | undefined;
  max?: number | undefined;
  /** Arbitrary-precision decimal lower bound (avoids IEEE-754 float truncation in `stringMode`). */
  minDecimal?: string | undefined;
  /** Arbitrary-precision decimal upper bound (avoids IEEE-754 float truncation in `stringMode`). */
  maxDecimal?: string | undefined;
  /** When true with `type: 'number'`, accepts exact decimal strings without coercing via `Number(...)`. */
  stringMode?: boolean | undefined;
  minLength?: number | undefined;
  maxLength?: number | undefined;
  pattern?: RegExp | undefined;
  type?: 'string' | 'number' | 'decimal' | 'email' | 'url' | 'array' | 'boolean' | undefined;
  validator?: (
    | ((value: unknown, model: Record<string, unknown>) => string | boolean | undefined)
    | ((value: unknown, model: Record<string, unknown>) => Promise<string | boolean | undefined>)
    | ((value: unknown, model: Record<string, unknown>) => void)
    | ((value: unknown, model: Record<string, unknown>) => Promise<void>)
  ) | undefined;
}

export type FormLayout = 'horizontal' | 'vertical' | 'inline';
export type FormRequiredSymbol = boolean | { position?: 'start' | 'end' };
export type FormValidateTrigger = 'change' | 'blur' | 'submit';
export type FormNamePath = string | number | readonly (string | number)[];

export function parseNamePath(path: FormNamePath): (string | number)[] {
  if (Array.isArray(path)) {
    return path.filter((seg): seg is string | number => seg !== '' && seg !== undefined && seg !== null);
  }
  if (typeof path === 'number') return [path];
  const raw = String(path).trim();
  if (!raw) return [];
  const segments: (string | number)[] = [];
  const tokenRegex = /[^.[\]]+|\[(\d+|"[^"]*"|'[^']*')\]/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(raw)) !== null) {
    let token = match[1] ?? match[0];
    if ((token.startsWith('"') && token.endsWith('"')) || (token.startsWith("'") && token.endsWith("'"))) {
      token = token.slice(1, -1);
    }
    if (/^\d+$/.test(token)) segments.push(Number(token));
    else if (token) segments.push(token);
  }
  return segments;
}

export function namePathToKey(path: FormNamePath): string {
  if (typeof path === 'string' && !path.includes('[')) return path;
  if (typeof path === 'number') return String(path);
  return parseNamePath(path).join('.');
}

export function getByNamePath(obj: Record<string, unknown> | undefined | null, path: FormNamePath): unknown {
  if (!obj) return undefined;
  if (typeof path === 'string' && path in obj) return obj[path];
  const segments = parseNamePath(path);
  if (segments.length === 0) return undefined;
  let cursor: unknown = obj;
  for (const seg of segments) {
    if (cursor === null || cursor === undefined || typeof cursor !== 'object') return undefined;
    cursor = (cursor as Record<string | number, unknown>)[seg];
  }
  return cursor;
}

function setAtSegments(container: unknown, segments: (string | number)[], idx: number, value: unknown): unknown {
  const seg = segments[idx];
  if (seg === undefined) return value;
  const isArrTarget = typeof seg === 'number';
  const base: Record<string | number, unknown> = Array.isArray(container)
    ? ([...container] as unknown as Record<string | number, unknown>)
    : (container && typeof container === 'object' ? { ...(container as Record<string | number, unknown>) } : (isArrTarget ? ([] as unknown as Record<string | number, unknown>) : {}));
  if (idx === segments.length - 1) {
    base[seg] = value;
  } else {
    base[seg] = setAtSegments(base[seg], segments, idx + 1, value);
  }
  return base;
}

export function setByNamePath(obj: Record<string, unknown>, path: FormNamePath, value: unknown): Record<string, unknown> {
  if (typeof path === 'string' && !/[.[\]]/.test(path)) {
    return { ...obj, [path]: value };
  }
  const segments = parseNamePath(path);
  if (segments.length === 0) return { ...obj };
  return setAtSegments(obj, segments, 0, value) as Record<string, unknown>;
}

export function deleteByNamePath(obj: Record<string, unknown>, path: FormNamePath): Record<string, unknown> {
  if (typeof path === 'string' && path in obj) {
    const next = { ...obj };
    Reflect.deleteProperty(next, path);
    return next;
  }
  const segments = parseNamePath(path);
  if (segments.length === 0) return { ...obj };
  if (segments.length === 1) {
    const firstSeg = segments[0];
    const next = { ...obj };
    if (firstSeg !== undefined) {
      Reflect.deleteProperty(next, firstSeg);
    }
    return next;
  }
  const cloneAt = (container: unknown, idx: number): unknown => {
    if (container === null || container === undefined || typeof container !== 'object') return container;
    const seg = segments[idx];
    if (seg === undefined) return container;
    if (Array.isArray(container)) {
      const nextArr = [...container];
      if (idx === segments.length - 1) {
        if (typeof seg === 'number') nextArr.splice(seg, 1);
      } else {
        nextArr[Number(seg)] = cloneAt(nextArr[Number(seg)], idx + 1);
      }
      return nextArr;
    }
    const nextObj = { ...(container as Record<string | number, unknown>) };
    if (idx === segments.length - 1) {
      Reflect.deleteProperty(nextObj, seg);
    } else if (seg in nextObj) {
      nextObj[seg] = cloneAt(nextObj[seg], idx + 1);
    }
    return nextObj;
  };
  return cloneAt(obj, 0) as Record<string, unknown>;
}

export interface FormColSpec {
  span?: number | undefined;
  offset?: number | undefined;
}

export interface RegisteredFormField {
  name: string;
  getRules: () => FormRule[];
  getRequired: () => boolean;
  getTriggers?: () => FormValidateTrigger[] | undefined;
  getValidateDebounce?: () => number | undefined;
  getValidateFirst?: () => boolean | 'parallel' | undefined;
  setError: (error: string | undefined) => void;
  setWarning?: (warning: string | undefined) => void;
  setValidating?: (validating: boolean) => void;
  getInitialValue: () => unknown;
  getLabel?: () => string | undefined;
}

export interface FormValidateResult {
  valid: boolean;
  values: Record<string, unknown>;
  errors: Record<string, string>;
  warnings?: Record<string, string>;
}

export interface FormHostBinding {
  getFieldsValue: () => Record<string, unknown>;
  getFieldValue: (name: FormNamePath) => unknown;
  setFieldValue: (name: FormNamePath, value: unknown) => void;
  setFieldsValue: (values: Record<string, unknown>) => void;
  resetFields: (names?: FormNamePath[]) => void;
  validate: (options?: FormValidateFieldsOptions) => Promise<FormValidateResult>;
  validateFields: (names?: FormNamePath[], options?: FormValidateFieldsOptions) => Promise<FormValidateResult>;
  clearValidate: (names?: FormNamePath[]) => void;
  scrollToField: (name: FormNamePath, options?: ScrollIntoViewOptions) => void;
}

export interface FormInstance extends FormHostBinding {
  _bindFormHost: (host: FormHostBinding | null) => void;
}

/** 创建命令式 Declarative Form 控制器（`useForm()`）。 */
export function createFormController(initialValues: Record<string, unknown> = {}): FormInstance {
  // host 只是命令桥接，不应成为 effect 依赖；草稿值保持响应式供 useWatch 使用。
  let host: FormHostBinding | null = null;
  let draftValues = $state<Record<string, unknown>>({ ...initialValues });
  return {
    _bindFormHost(nextHost: FormHostBinding | null) {
      host = nextHost;
      // 绑定 effect 不应因为草稿更新而重跑，否则会把整份草稿再次写回表单。
      const pending = untrack(() => draftValues);
      if (host && Object.keys(pending).length > 0) {
        host.setFieldsValue(pending);
      }
    },
    getFieldsValue() {
      return host ? host.getFieldsValue() : { ...draftValues };
    },
    getFieldValue(name: FormNamePath) {
      return host ? host.getFieldValue(name) : getByNamePath(draftValues, name);
    },
    setFieldValue(name: FormNamePath, value: unknown) {
      draftValues = setByNamePath(draftValues, name, value);
      host?.setFieldValue(name, value);
    },
    setFieldsValue(values: Record<string, unknown>) {
      draftValues = { ...draftValues, ...values };
      host?.setFieldsValue(values);
    },
    resetFields(names?: FormNamePath[]) {
      if (host) {
        host.resetFields(names);
        return;
      }
      if (!names || names.length === 0) {
        draftValues = { ...initialValues };
      } else {
        let next = { ...draftValues };
        for (const name of names) {
          const fallback = getByNamePath(initialValues, name);
          if (fallback !== undefined) next = setByNamePath(next, name, fallback);
          else next = deleteByNamePath(next, name);
        }
        draftValues = next;
      }
    },
    async validate(options?: FormValidateFieldsOptions) {
      if (host) return host.validate(options);
      return { valid: true, values: { ...draftValues }, errors: {}, warnings: {} };
    },
    async validateFields(names?: FormNamePath[], options?: FormValidateFieldsOptions) {
      if (host) return host.validateFields(names, options);
      return { valid: true, values: { ...draftValues }, errors: {}, warnings: {} };
    },
    clearValidate(names?: FormNamePath[]) {
      host?.clearValidate(names);
    },
    scrollToField(name: FormNamePath, options?: ScrollIntoViewOptions) {
      host?.scrollToField(name, options);
    },
  };
}

export const useForm = createFormController;

export interface FormWatchHandle<T = unknown> {
  readonly current: T;
}

/** Any form controller exposing `getFieldsValue` (works with both `useForm()` and `ProFormInstance`). */
export type WatchableFormController = {
  getFieldsValue: () => Record<string, unknown>;
  getFieldValue?: ((name: FormNamePath) => unknown) | undefined;
};

/**
 * Fine-grained reactive field watcher working across declarative `<Form>`,
 * `<ProForm>`, `<QueryFilter>`, `<ModalForm>`, `<DrawerForm>`, and `<AutoForm>`,
 * or outside any form by passing a `useForm()` / `ProFormInstance` controller.
 */
export function useWatch<T = unknown>(
  nameOrSelector: FormNamePath | ((values: Record<string, unknown>) => T),
  form?: WatchableFormController,
): FormWatchHandle<T> {
  let declarativeCtx: DeclarativeFormContextValue | undefined;
  let valuesCtx: FormValuesContext | undefined;
  if (!form) {
    try {
      declarativeCtx = useOptionalDeclarativeFormContext();
    } catch {
      declarativeCtx = undefined;
    }
    if (!declarativeCtx) {
      try {
        valuesCtx = useOptionalFormValuesContext();
      } catch {
        valuesCtx = undefined;
      }
    }
  }
  return {
    get current(): T {
      if (typeof nameOrSelector === 'function') {
        const values = form
          ? form.getFieldsValue()
          : declarativeCtx
            ? declarativeCtx.getModel()
            : (valuesCtx?.values ?? {});
        return nameOrSelector(values);
      }
      if (form) {
        return (form.getFieldValue
          ? form.getFieldValue(nameOrSelector)
          : getByNamePath(form.getFieldsValue(), nameOrSelector)) as T;
      }
      if (declarativeCtx) {
        return declarativeCtx.getFieldValue(nameOrSelector) as T;
      }
      return getByNamePath(valuesCtx?.values, nameOrSelector) as T;
    },
  };
}

export interface DeclarativeFormContextValue {
  layout: () => FormLayout;
  labelCol: () => FormColSpec | undefined;
  wrapperCol: () => FormColSpec | undefined;
  labelAlign: () => 'left' | 'right';
  requiredSymbol: () => FormRequiredSymbol;
  colon: () => boolean;
  feedback: () => boolean;
  validateTrigger: () => FormValidateTrigger[];
  size: () => 'mini' | 'small' | 'default' | 'large';
  disabled: () => boolean;
  getModel: () => Record<string, unknown>;
  getFieldValue: (field: FormNamePath) => unknown;
  getRules: (field: FormNamePath) => FormRule[];
  getError: (field: FormNamePath) => string | undefined;
  getWarning?: (field: FormNamePath) => string | undefined;
  isValidating: (field: FormNamePath) => boolean;
  setFieldValue: (field: FormNamePath, value: unknown) => void;
  registerField: (entry: RegisteredFormField) => () => void;
  validateField: (field: FormNamePath) => Promise<string | undefined>;
  notifyFieldChange: (field: FormNamePath) => void;
  notifyFieldBlur: (field: FormNamePath) => void;
  subscribeDependencies: (field: FormNamePath, deps: FormNamePath[], callback: () => void) => () => void;
}

const DECLARATIVE_FORM_CTX = Symbol('svadmin-declarative-form');

export function provideDeclarativeFormContext(ctx: DeclarativeFormContextValue): void {
  setContext(DECLARATIVE_FORM_CTX, ctx);
}

export function useOptionalDeclarativeFormContext(): DeclarativeFormContextValue | undefined {
  return getContext<DeclarativeFormContextValue | undefined>(DECLARATIVE_FORM_CTX);
}

export interface FieldValidationOutcome {
  error?: string | undefined;
  errors?: readonly string[] | undefined;
  warning?: string | undefined;
}

export async function runFieldValidationDetailed(
  value: unknown,
  model: Record<string, unknown>,
  rules: readonly FormRule[],
  requiredFlag: boolean,
  labelText?: string,
  translate?: (key: string, params?: Record<string, string | number>) => string | undefined,
  options?: { readonly validateFirst?: boolean | 'parallel' | undefined },
): Promise<FieldValidationOutcome> {
  const effectiveRules: FormRule[] = requiredFlag && !rules.some((r) => r.required)
    ? [{ required: true }, ...rules]
    : [...rules];

  const tOr = (key: string, fallback: string, params?: Record<string, string | number>): string => {
    const out = translate?.(key, params);
    return out && out !== key ? out : fallback;
  };

  const evaluateSingleRule = async (rule: FormRule): Promise<{ message: string; warningOnly: boolean } | undefined> => {
    const fail = (message: string) => ({ message, warningOnly: Boolean(rule.warningOnly) });
    const empty = value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
    if (rule.required && empty) {
      return fail(rule.message ?? tOr('validation.required', `${labelText || 'Field'} is required`));
    }
    if (rule.whitespace && typeof value === 'string' && value.trim().length === 0) {
      return fail(rule.message ?? tOr('validation.required', `${labelText || 'Field'} cannot be whitespace only`));
    }
    if (empty) return undefined;

    if (rule.type === 'string' && typeof value !== 'string') {
      return fail(rule.message ?? tOr('validation.invalidString', 'Expected a string'));
    }
    if (rule.type === 'array' && !Array.isArray(value)) {
      return fail(rule.message ?? tOr('validation.invalidArray', 'Expected an array'));
    }
    if (rule.type === 'boolean' && typeof value !== 'boolean') {
      return fail(rule.message ?? tOr('validation.invalidBoolean', 'Expected a boolean'));
    }
    if (rule.type === 'email' && (typeof value !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
      return fail(rule.message ?? tOr('validation.invalidEmail', 'Invalid email format'));
    }
    if (rule.type === 'url' && (typeof value !== 'string' || !/^https?:\/\/\S+/.test(value))) {
      return fail(rule.message ?? tOr('validation.invalidUrl', 'Invalid URL format'));
    }
    if (rule.type === 'decimal' && !isValidDecimalString(value)) {
      return fail(rule.message ?? tOr('validation.invalidNumber', 'Expected a valid decimal string'));
    }
    if (\n      rule.type === 'number' &&
      !(rule.stringMode && isValidDecimalString(value)) &&
      (typeof value !== 'number' || Number.isNaN(value))
    ) {
      return fail(rule.message ?? tOr('validation.invalidNumber', 'Expected a valid number'));
    }
    if (rule.enum && !rule.enum.includes(value)) {
      return fail(rule.message ?? tOr('validation.enum', 'Value must be one of the allowed options'));
    }
    if (rule.len !== undefined) {
      const lengthMatches = Array.isArray(value)
        ? value.length === rule.len
        : typeof value === 'number'
          ? value === rule.len
          : String(value).length === rule.len;
      if (!lengthMatches) {
        return fail(rule.message ?? tOr('validation.len', `Length must be ${rule.len}`, { len: rule.len }));
      }
    }
    if (rule.minLength !== undefined && String(value).length < rule.minLength) {
      return fail(rule.message ?? tOr('validation.minLength', `Minimum length is ${rule.minLength}`, { min: rule.minLength }));
    }
    if (rule.maxLength !== undefined && String(value).length > rule.maxLength) {
      return fail(rule.message ?? tOr('validation.maxLength', `Maximum length is ${rule.maxLength}`, { max: rule.maxLength }));
    }
    if (rule.minDecimal !== undefined && isValidDecimalString(String(value)) && compareDecimalStrings(String(value), rule.minDecimal) < 0) {
      return fail(rule.message ?? tOr('form.minValue', `Minimum value is ${rule.minDecimal}`, { min: rule.minDecimal }));
    }
    if (rule.maxDecimal !== undefined && isValidDecimalString(String(value)) && compareDecimalStrings(String(value), rule.maxDecimal) > 0) {
      return fail(rule.message ?? tOr('form.maxValue', `Maximum value is ${rule.maxDecimal}`, { max: rule.maxDecimal }));
    }
    if (rule.min !== undefined) {
      const tooSmall = isValidDecimalString(value) ? compareDecimalStrings(value, rule.min) < 0 : Number(value) < rule.min;
      if (tooSmall) return fail(rule.message ?? tOr('form.minValue', `Minimum value is ${rule.min}`, { min: rule.min }));
    }
    if (rule.max !== undefined) {
      const tooLarge = isValidDecimalString(value) ? compareDecimalStrings(value, rule.max) > 0 : Number(value) > rule.max;
      if (tooLarge) return fail(rule.message ?? tOr('form.maxValue', `Maximum value is ${rule.max}`, { max: rule.max }));
    }
    if (rule.pattern && !rule.pattern.test(String(value))) {
      return fail(rule.message ?? tOr('validation.invalidFormat', 'Invalid format'));
    }
    if (rule.validator) {
      try {
        const outcome = await rule.validator(value, model);
        if (typeof outcome === 'string' && outcome.trim()) return fail(outcome);
        if (outcome === false) return fail(rule.message ?? tOr('form.validationFailed', 'Validation failed'));
      } catch (err) {
        const msg = err instanceof Error ? err.message : (typeof err === 'string' ? err : String(err));
        return fail((msg && msg.trim()) ? msg : (rule.message ?? tOr('form.validationFailed', 'Validation failed')));
      }
    }
    return undefined;
  };

  const mode = options?.validateFirst ?? true;
  if (mode === 'parallel') {
    const verdicts = await Promise.all(effectiveRules.map((rule) => evaluateSingleRule(rule)));
    const collectedErrors: string[] = [];
    let firstWarning: string | undefined;
    for (const v of verdicts) {
      if (!v) continue;
      if (v.warningOnly) firstWarning ??= v.message;
      else collectedErrors.push(v.message);
    }
    return {
      ...(collectedErrors[0] !== undefined ? { error: collectedErrors[0], errors: collectedErrors } : {}),
      ...(firstWarning !== undefined ? { warning: firstWarning } : {}),
    };
  }

  const collectedErrors: string[] = [];
  let firstWarning: string | undefined;
  for (const rule of effectiveRules) {
    const verdict = await evaluateSingleRule(rule);
    if (!verdict) continue;
    if (verdict.warningOnly) {
      firstWarning ??= verdict.message;
      continue;
    }
    collectedErrors.push(verdict.message);
    if (mode !== false) {
      return {
        error: verdict.message,
        errors: collectedErrors,
        ...(firstWarning !== undefined ? { warning: firstWarning } : {}),
      };
    }
  }
  return {
    ...(collectedErrors[0] !== undefined ? { error: collectedErrors[0], errors: collectedErrors } : {}),
    ...(firstWarning !== undefined ? { warning: firstWarning } : {}),
  };
}

export async function runFieldValidation(
  value: unknown,
  model: Record<string, unknown>,
  rules: readonly FormRule[],
  requiredFlag: boolean,
  labelText?: string,
  translate?: (key: string, params?: Record<string, string | number>) => string | undefined,
): Promise<string | undefined> {
  const res = await runFieldValidationDetailed(value, model, rules, requiredFlag, labelText, translate);
  return res.error;
}
