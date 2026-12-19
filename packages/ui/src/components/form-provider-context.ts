import { getContext, setContext } from 'svelte';
import type { FormHostBinding } from './form-context.svelte.js';

export interface FormChangeInfo {
  readonly changedValues: Record<string, unknown>;
  readonly values: Record<string, unknown>;
  readonly forms: Readonly<Record<string, FormHostBinding>>;
}

export interface FormFinishInfo {
  readonly values: Record<string, unknown>;
  readonly forms: Readonly<Record<string, FormHostBinding>>;
}

export interface FormProviderContextValue {
  registerForm: (name: string, instance: FormHostBinding) => () => void;
  notifyFormChange: (
    name: string,
    changedValues: Record<string, unknown>,
    values: Record<string, unknown>,
  ) => void;
  notifyFormFinish: (name: string, values: Record<string, unknown>) => void | Promise<void>;
}

const FORM_PROVIDER_CTX = Symbol('svadmin-form-provider');

export function provideFormProviderContext(ctx: FormProviderContextValue): void {
  setContext(FORM_PROVIDER_CTX, ctx);
}

export function useOptionalFormProviderContext(): FormProviderContextValue | undefined {
  return getContext<FormProviderContextValue | undefined>(FORM_PROVIDER_CTX);
}
