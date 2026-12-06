<script lang="ts">
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';
  import { provideFormValuesContext } from './form-values-context.js';
  import {
    provideDeclarativeFormContext,
    runFieldValidation,
    type FormColSpec,
    type FormLayout,
    type FormRequiredSymbol,
    type FormRule,
    type RegisteredFormField,
  } from './form-context.svelte.js';
  import { cn } from '../utils.js';

  interface Props {
    model?: Record<string, unknown>;
    initialValues?: Record<string, unknown>;
    rules?: Record<string, FormRule[]>;
    layout?: FormLayout;
    labelCol?: FormColSpec;
    wrapperCol?: FormColSpec;
    labelAlign?: 'left' | 'right';
    requiredSymbol?: FormRequiredSymbol;
    requiredMark?: FormRequiredSymbol;
    size?: 'mini' | 'small' | 'default' | 'large';
    disabled?: boolean;
    autoLabelWidth?: boolean;
    class?: string;
    children?: Snippet;
    onsubmit?: (values: Record<string, unknown>) => void | Promise<void>;
    onFinish?: (values: Record<string, unknown>) => void | Promise<void>;
    onsubmitFailed?: (errors: Record<string, string>) => void;
    onFinishFailed?: (errors: Record<string, string>) => void;
  }

  let {
    model = $bindable<Record<string, unknown>>({}),
    initialValues,
    rules = {},
    layout = 'horizontal',
    labelCol,
    wrapperCol,
    labelAlign = 'left',
    requiredSymbol,
    requiredMark,
    size = 'default',
    disabled = false,
    autoLabelWidth = false,
    class: className = '',
    children,
    onsubmit,
    onFinish,
    onsubmitFailed,
    onFinishFailed,
  }: Props = $props();

  let snapshotInitial = untrack(() => ({ ...(initialValues ?? {}), ...model }));
  $effect.pre(() => {
    if (initialValues) {
      for (const [key, val] of Object.entries(initialValues)) {
        if (model[key] === undefined) model[key] = val;
      }
    }
  });

  let errors = $state<Record<string, string>>({});
  const fieldRegistry = new Map<string, RegisteredFormField>();

  const resolvedRequiredSymbol = $derived<FormRequiredSymbol>(requiredSymbol ?? requiredMark ?? true);

  function setFieldValue(name: string, nextValue: unknown): void {
    model = { ...model, [name]: nextValue };
  }

  function getRules(name: string): FormRule[] {
    const formLevel = rules[name] ?? [];
    const fieldLevel = fieldRegistry.get(name)?.getRules() ?? [];
    return [...formLevel, ...fieldLevel];
  }

  export async function validateField(name: string): Promise<string | undefined> {
    const entry = fieldRegistry.get(name);
    const fieldRules = getRules(name);
    const reqFlag = entry?.getRequired() ?? false;
    const message = await runFieldValidation(model[name], model, fieldRules, reqFlag, name);
    if (message) {
      errors = { ...errors, [name]: message };
      entry?.setError(message);
    } else if (name in errors) {
      const nextErrors = { ...errors };
      Reflect.deleteProperty(nextErrors, name);
      errors = nextErrors;
      entry?.setError(undefined);
    } else {
      entry?.setError(undefined);
    }
    return message;
  }

  export async function validateFields(names?: string[]): Promise<{ valid: boolean; values: Record<string, unknown>; errors: Record<string, string> }> {
    const targets = names && names.length > 0
      ? names
      : Array.from(new Set([...Object.keys(rules), ...fieldRegistry.keys()]));
    const collectedErrors: Record<string, string> = {};
    for (const fieldName of targets) {
      const err = await validateField(fieldName);
      if (err) collectedErrors[fieldName] = err;
    }
    return {
      valid: Object.keys(collectedErrors).length === 0,
      values: { ...model },
      errors: collectedErrors,
    };
  }

  export async function validate(): Promise<{ valid: boolean; values: Record<string, unknown>; errors: Record<string, string> }> {
    return validateFields();
  }

  export function clearValidate(names?: string[]): void {
    if (!names || names.length === 0) {
      errors = {};
      for (const entry of fieldRegistry.values()) entry.setError(undefined);
      return;
    }
    const next = { ...errors };
    for (const name of names) {
      Reflect.deleteProperty(next, name);
      fieldRegistry.get(name)?.setError(undefined);
    }
    errors = next;
  }

  export function resetFields(names?: string[]): void {
    const targets = names && names.length > 0 ? names : Object.keys({ ...snapshotInitial, ...model });
    const nextModel = { ...model };
    for (const name of targets) {
      const entry = fieldRegistry.get(name);
      const fallback = snapshotInitial[name] ?? entry?.getInitialValue();
      if (fallback === undefined) Reflect.deleteProperty(nextModel, name);
      else nextModel[name] = fallback;
    }
    model = nextModel;
    clearValidate(names);
  }

  provideFormValuesContext({
    get values() {
      return model;
    },
    setFieldValue,
  });

  provideDeclarativeFormContext({
    layout: () => layout,
    labelCol: () => labelCol,
    wrapperCol: () => wrapperCol,
    labelAlign: () => labelAlign,
    requiredSymbol: () => resolvedRequiredSymbol,
    size: () => size,
    disabled: () => disabled,
    getModel: () => model,
    getRules,
    getError: (name) => errors[name],
    setFieldValue,
    registerField: (entry) => {
      fieldRegistry.set(entry.name, entry);
      if (!(entry.name in snapshotInitial) && model[entry.name] !== undefined) {
        snapshotInitial = { ...snapshotInitial, [entry.name]: model[entry.name] };
      }
      return () => {
        if (fieldRegistry.get(entry.name) === entry) {
          fieldRegistry.delete(entry.name);
        }
      };
    },
    validateField,
  });

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const res = await validate();
    if (!res.valid) {
      onsubmitFailed?.(res.errors);
      onFinishFailed?.(res.errors);
      return;
    }
    await onsubmit?.(res.values);
    await onFinish?.(res.values);
  }
</script>

<form
  data-svadmin-component="Form"
  data-layout={layout}
  data-size={size}
  data-auto-label-width={autoLabelWidth ? 'true' : undefined}
  class={cn(
    'svadmin-declarative-form w-full',
    layout === 'inline' ? 'flex flex-wrap items-start gap-x-4 gap-y-3' : 'space-y-4',
    className,
  )}
  onsubmit={handleSubmit}
  novalidate
>
  {@render children?.()}
</form>
