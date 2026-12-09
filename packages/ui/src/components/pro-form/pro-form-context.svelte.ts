import { getContext, hasContext, setContext } from 'svelte';
import type { Snippet } from 'svelte';
import type { FormRule } from '../form-context.svelte.js';
import type { ProFormColProps } from '../auto-form-pro-utils.js';

export type ProFormFieldWidth = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number | string;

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
  getFieldValue: (name: string) => unknown;
  getFieldsValue: () => Record<string, unknown>;
  setFieldValue: (name: string, value: unknown) => void;
  setFieldsValue: (values: Record<string, unknown>) => void;
  resetFields: (names?: string[]) => void;
  validateFields: (names?: string[]) => Promise<Record<string, unknown>>;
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
  readonly errors: Record<string, string | undefined>;
  readonly readonly: boolean;
  readonly disabled: boolean;
  readonly size?: 'mini' | 'small' | 'default' | 'large';
  readonly layout: 'vertical' | 'horizontal' | 'inline';
  readonly grid: boolean;
  readonly colProps: ProFormColProps | undefined;
  readonly submitting: boolean;
  readonly validateTrigger?: 'change' | 'blur' | 'submit' | ReadonlyArray<'change' | 'blur' | 'submit'>;
  readonly formRef?: ProFormInstance | undefined;
  getValue: (name: string) => unknown;
  setValue: (name: string, next: unknown) => void;
  registerField: (name: string, getRules: () => readonly FormRule[]) => () => void;
  registerTransform?: (name: string, fn: ProFormValueHook) => () => void;
  registerConvertValue?: (name: string, fn: ProFormValueHook) => () => void;
  notifyFieldBlur?: (name: string) => void;
  validateField: (name: string) => Promise<boolean>;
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

export function useOptionalProFormContext(): ProFormContextValue | undefined {
  try {
    return hasContext(PRO_FORM_CTX_KEY) ? getContext<ProFormContextValue>(PRO_FORM_CTX_KEY) : undefined;
  } catch {
    return undefined;
  }
}

export async function runFieldValidationRules(
  name: string,
  value: unknown,
  rules: readonly FormRule[],
  values: Record<string, unknown>,
  requiredMessage = `${name} is required`,
): Promise<string | undefined> {
  for (const rule of rules) {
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
      const msg = await rule.validator(value, values);
      if (typeof msg === 'string' && msg) return msg;
    }
  }
  return undefined;
}
