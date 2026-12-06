import { getContext, hasContext, setContext } from 'svelte';

export interface FormValuesContext {
  readonly values: Record<string, unknown>;
  setFieldValue?: ((key: string, value: unknown) => void) | undefined;
}

const FORM_VALUES_CONTEXT_KEY = Symbol('svadmin-form-values-context');

export function provideFormValuesContext(accessor: FormValuesContext): void {
  setContext(FORM_VALUES_CONTEXT_KEY, accessor);
}

export function useOptionalFormValuesContext(): FormValuesContext | undefined {
  return hasContext(FORM_VALUES_CONTEXT_KEY)
    ? getContext<FormValuesContext>(FORM_VALUES_CONTEXT_KEY)
    : undefined;
}
