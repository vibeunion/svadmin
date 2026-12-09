import { getContext, setContext } from 'svelte';

export interface FormRule {
  required?: boolean | undefined;
  message?: string | undefined;
  min?: number | undefined;
  max?: number | undefined;
  minLength?: number | undefined;
  maxLength?: number | undefined;
  pattern?: RegExp | undefined;
  type?: 'string' | 'number' | 'email' | 'url' | 'array' | 'boolean' | undefined;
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
  setError: (error: string | undefined) => void;
  setValidating?: (validating: boolean) => void;
  getInitialValue: () => unknown;
  getLabel?: () => string | undefined;
}

export interface FormValidateResult {
  valid: boolean;
  values: Record<string, unknown>;
  errors: Record<string, string>;
}

export interface FormHostBinding {
  getFieldsValue: () => Record<string, unknown>;
  getFieldValue: (name: FormNamePath) => unknown;
  setFieldValue: (name: FormNamePath, value: unknown) => void;
  setFieldsValue: (values: Record<string, unknown>) => void;
  resetFields: (names?: FormNamePath[]) => void;
  validate: () => Promise<FormValidateResult>;
  validateFields: (names?: FormNamePath[]) => Promise<FormValidateResult>;
  clearValidate: (names?: FormNamePath[]) => void;
  scrollToField: (name: FormNamePath, options?: ScrollIntoViewOptions) => void;
}

export interface FormInstance extends FormHostBinding {
  _bindFormHost: (host: FormHostBinding | null) => void;
}

/** 创建命令式 Declarative Form 控制器（`useForm()`）。 */
export function createFormController(initialValues: Record<string, unknown> = {}): FormInstance {
  let host: FormHostBinding | null = null;
  let draftValues: Record<string, unknown> = { ...initialValues };

  return {
    _bindFormHost(nextHost: FormHostBinding | null) {
      host = nextHost;
      if (host && Object.keys(draftValues).length > 0) {
        host.setFieldsValue(draftValues);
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
    async validate() {
      if (host) return host.validate();
      return { valid: true, values: { ...draftValues }, errors: {} };
    },
    async validateFields(names?: FormNamePath[]) {
      if (host) return host.validateFields(names);
      return { valid: true, values: { ...draftValues }, errors: {} };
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

export async function runFieldValidation(
  value: unknown,
  model: Record<string, unknown>,
  rules: readonly FormRule[],
  requiredFlag: boolean,
  labelText?: string,
  translate?: (key: string, params?: Record<string, string | number>) => string | undefined,
): Promise<string | undefined> {
  const effectiveRules: FormRule[] = requiredFlag && !rules.some((r) => r.required)
    ? [{ required: true }, ...rules]
    : [...rules];

  const tOr = (key: string, fallback: string, params?: Record<string, string | number>): string => {
    const out = translate?.(key, params);
    return out && out !== key ? out : fallback;
  };

  for (const rule of effectiveRules) {
    const empty = value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
    if (rule.required && empty) {
      return rule.message ?? tOr('validation.required', `${labelText || 'Field'} is required`);
    }
    if (empty) continue;

    if (rule.type === 'email' && (typeof value !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
      return rule.message ?? tOr('validation.invalidEmail', 'Invalid email format');
    }
    if (rule.type === 'url' && (typeof value !== 'string' || !/^https?:\/\/\S+/.test(value))) {
      return rule.message ?? tOr('validation.invalidUrl', 'Invalid URL format');
    }
    if (rule.type === 'number' && (typeof value !== 'number' || Number.isNaN(value))) {
      return rule.message ?? tOr('validation.invalidNumber', 'Expected a valid number');
    }
    if (rule.minLength !== undefined && String(value).length < rule.minLength) {
      return rule.message ?? tOr('validation.minLength', `Minimum length is ${rule.minLength}`, { min: rule.minLength });
    }
    if (rule.maxLength !== undefined && String(value).length > rule.maxLength) {
      return rule.message ?? tOr('validation.maxLength', `Maximum length is ${rule.maxLength}`, { max: rule.maxLength });
    }
    if (rule.min !== undefined && Number(value) < rule.min) {
      return rule.message ?? tOr('form.minValue', `Minimum value is ${rule.min}`, { min: rule.min });
    }
    if (rule.max !== undefined && Number(value) > rule.max) {
      return rule.message ?? tOr('form.maxValue', `Maximum value is ${rule.max}`, { max: rule.max });
    }
    if (rule.pattern && !rule.pattern.test(String(value))) {
      return rule.message ?? tOr('validation.invalidFormat', 'Invalid format');
    }
    if (rule.validator) {
      const outcome = await rule.validator(value, model);
      if (typeof outcome === 'string' && outcome.trim()) return outcome;
      if (outcome === false) return rule.message ?? tOr('form.validationFailed', 'Validation failed');
    }
  }
  return undefined;
}
