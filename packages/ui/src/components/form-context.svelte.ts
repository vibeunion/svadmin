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

export interface FormColSpec {
  span?: number | undefined;
  offset?: number | undefined;
}

export interface RegisteredFormField {
  name: string;
  getRules: () => FormRule[];
  getRequired: () => boolean;
  setError: (error: string | undefined) => void;
  getInitialValue: () => unknown;
}

export interface DeclarativeFormContextValue {
  layout: () => FormLayout;
  labelCol: () => FormColSpec | undefined;
  wrapperCol: () => FormColSpec | undefined;
  labelAlign: () => 'left' | 'right';
  requiredSymbol: () => FormRequiredSymbol;
  size: () => 'mini' | 'small' | 'default' | 'large';
  disabled: () => boolean;
  getModel: () => Record<string, unknown>;
  getRules: (field: string) => FormRule[];
  getError: (field: string) => string | undefined;
  setFieldValue: (field: string, value: unknown) => void;
  registerField: (entry: RegisteredFormField) => () => void;
  validateField: (field: string) => Promise<string | undefined>;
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
): Promise<string | undefined> {
  const effectiveRules: FormRule[] = requiredFlag && !rules.some((r) => r.required)
    ? [{ required: true }, ...rules]
    : [...rules];

  for (const rule of effectiveRules) {
    const empty = value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
    if (rule.required && empty) {
      return rule.message ?? `${labelText || 'Field'} is required`;
    }
    if (empty) continue;

    if (rule.type === 'email' && (typeof value !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
      return rule.message ?? 'Invalid email format';
    }
    if (rule.type === 'url' && (typeof value !== 'string' || !/^https?:\/\/\S+/.test(value))) {
      return rule.message ?? 'Invalid URL format';
    }
    if (rule.type === 'number' && (typeof value !== 'number' || Number.isNaN(value))) {
      return rule.message ?? 'Expected a valid number';
    }
    if (rule.minLength !== undefined && String(value).length < rule.minLength) {
      return rule.message ?? `Minimum length is ${rule.minLength}`;
    }
    if (rule.maxLength !== undefined && String(value).length > rule.maxLength) {
      return rule.message ?? `Maximum length is ${rule.maxLength}`;
    }
    if (rule.min !== undefined && Number(value) < rule.min) {
      return rule.message ?? `Minimum value is ${rule.min}`;
    }
    if (rule.max !== undefined && Number(value) > rule.max) {
      return rule.message ?? `Maximum value is ${rule.max}`;
    }
    if (rule.pattern && !rule.pattern.test(String(value))) {
      return rule.message ?? 'Invalid format';
    }
    if (rule.validator) {
      const outcome = await rule.validator(value, model);
      if (typeof outcome === 'string' && outcome.trim()) return outcome;
      if (outcome === false) return rule.message ?? 'Validation failed';
    }
  }
  return undefined;
}
