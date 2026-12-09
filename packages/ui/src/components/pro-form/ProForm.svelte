<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Loader2 } from '@lucide/svelte';
  import { Button } from '../ui/button/index.js';
  import type { FormRule } from '../form-context.svelte.js';
  import { provideFormValuesContext } from '../form-values-context.js';
  import {
    gridRowStyle,
    omitNilValues,
    type ProFormColProps,
    type ProFormRowProps,
  } from '../auto-form-pro-utils.js';
  import { cn } from '../../utils.js';
  import {
    provideProFormContext,
    runFieldValidationRules,
    type ProFormFinishFailedInfo,
    type ProFormInstance,
    type ProFormSubmitterConfig,
    type ProFormValueHook,
  } from './pro-form-context.svelte.js';

  export interface ProFormProps {
    initialValues?: Record<string, unknown> | undefined;
    values?: Record<string, unknown> | undefined;
    request?: (() => Promise<Record<string, unknown>>) | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    layout?: 'vertical' | 'horizontal' | 'inline' | undefined;
    grid?: boolean | undefined;
    rowProps?: ProFormRowProps | undefined;
    colProps?: ProFormColProps | undefined;
    omitNil?: boolean | undefined;
    syncToUrl?: boolean | undefined;
    syncToInitialValues?: boolean | undefined;
    validateTrigger?: 'change' | 'blur' | 'submit' | ReadonlyArray<'change' | 'blur' | 'submit'> | undefined;
    submitter?: ProFormSubmitterConfig | false | undefined;
    formRef?: ((form: ProFormInstance) => void) | undefined;
    onFinish?:
      | ((values: Record<string, unknown>) => boolean | undefined | Promise<boolean | undefined>)
      | ((values: Record<string, unknown>) => void)
      | ((values: Record<string, unknown>) => Promise<void>)
      | undefined;
    onFinishFailed?: ((errorInfo: ProFormFinishFailedInfo) => void) | undefined;
    onsubmit?:
      | ((values: Record<string, unknown>) => boolean | undefined | Promise<boolean | undefined>)
      | ((values: Record<string, unknown>) => void)
      | ((values: Record<string, unknown>) => Promise<void>)
      | undefined;
    onValuesChange?: ((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void) | undefined;
    onReset?: (() => void) | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  }

  let {
    initialValues = {},
    values = $bindable<Record<string, unknown>>({}),
    request,
    readonly = false,
    disabled = false,
    size = 'default',
    layout = 'vertical',
    grid = false,
    rowProps,
    colProps,
    omitNil = true,
    syncToUrl = false,
    syncToInitialValues = false,
    validateTrigger = ['change', 'blur', 'submit'],
    submitter,
    formRef,
    onFinish,
    onFinishFailed,
    onsubmit,
    onValuesChange,
    onReset,
    class: className = '',
    children,
  }: ProFormProps = $props();

  const i18n = useTranslation();

  let internalValues = $state<Record<string, unknown>>({});
  let seedDone = false;
  $effect.pre(() => {
    if (!seedDone) {
      seedDone = true;
      const merged = { ...initialValues, ...values };
      if (syncToUrl && typeof window !== 'undefined' && window.location.search) {
        const sp = new URLSearchParams(window.location.search);
        sp.forEach((raw, key) => {
          merged[key] = raw;
        });
      }
      internalValues = merged;
      values = merged;
    }
  });

  let errors = $state<Record<string, string | undefined>>({});
  let submitting = $state(false);
  let requestLoading = $state(false);
  const rulesRegistry = new Map<string, () => readonly FormRule[]>();
  const transformRegistry = new Map<string, ProFormValueHook>();
  const convertValueRegistry = new Map<string, ProFormValueHook>();
  const convertedKeys = new Set<string>();

  function applyRegisteredConvertValues(raw: Record<string, unknown>): Record<string, unknown> {
    const next = { ...raw };
    for (const [name, fn] of convertValueRegistry.entries()) {
      if (Object.prototype.hasOwnProperty.call(next, name)) {
        next[name] = fn(next[name], next);
        convertedKeys.add(name);
      }
    }
    return next;
  }

  function applyRegisteredTransforms(raw: Record<string, unknown>): Record<string, unknown> {
    const next = { ...raw };
    for (const [name, fn] of transformRegistry.entries()) {
      if (Object.prototype.hasOwnProperty.call(next, name)) {
        next[name] = fn(next[name], next);
      }
    }
    return next;
  }

  const triggerList = $derived(Array.isArray(validateTrigger) ? validateTrigger : [validateTrigger]);
  let lastInitialSignature = untrack(() => JSON.stringify(initialValues));
  $effect(() => {
    if (!syncToInitialValues) return;
    const sig = JSON.stringify(initialValues);
    if (sig === lastInitialSignature) return;
    lastInitialSignature = sig;
    convertedKeys.clear();
    const next = applyRegisteredConvertValues({ ...initialValues });
    internalValues = next;
    values = next;
  });

  $effect(() => {
    const loader = request;
    if (!loader) return;
    let cancelled = false;
    requestLoading = true;
    void loader()
      .then((res) => {
        if (!cancelled && res && typeof res === 'object') {
          convertedKeys.clear();
          const next = applyRegisteredConvertValues({ ...internalValues, ...res });
          internalValues = next;
          values = next;
        }
      })
      .finally(() => {
        if (!cancelled) requestLoading = false;
      });
    return () => { cancelled = true; };
  });

  function setValue(name: string, next: unknown): void {
    const updated = { ...internalValues, [name]: next };
    internalValues = updated;
    values = updated;
    if (errors[name] || triggerList.includes('change')) {
      if (errors[name]) {
        const { [name]: _drop, ...rest } = errors;
        errors = rest;
      }
    }
    onValuesChange?.({ [name]: next }, updated);
    if (syncToUrl && typeof window !== 'undefined' && typeof window.history?.replaceState === 'function') {
      const url = new URL(window.location.href);
      if (next === undefined || next === null || next === '') url.searchParams.delete(name);
      else url.searchParams.set(name, typeof next === 'object' ? JSON.stringify(next) : String(next));
      window.history.replaceState(null, '', url.toString());
    }
  }

  async function validateField(name: string): Promise<boolean> {
    const getter = rulesRegistry.get(name);
    if (!getter) return true;
    const msg = await runFieldValidationRules(name, internalValues[name], getter(), internalValues);
    if (msg) {
      errors = { ...errors, [name]: msg };
      return false;
    }
    if (errors[name]) {
      const { [name]: _drop, ...rest } = errors;
      errors = rest;
    }
    return true;
  }

  async function validateAll(): Promise<boolean> {
    const nextErrors: Record<string, string | undefined> = {};
    let valid = true;
    for (const [name, getter] of rulesRegistry.entries()) {
      const msg = await runFieldValidationRules(name, internalValues[name], getter(), internalValues);
      if (msg) {
        nextErrors[name] = msg;
        valid = false;
      }
    }
    errors = nextErrors;
    return valid;
  }

  function reset(): void {
    convertedKeys.clear();
    const fresh = applyRegisteredConvertValues({ ...initialValues });
    internalValues = fresh;
    values = fresh;
    errors = {};
    onReset?.();
  }

  async function submit(): Promise<void> {
    if (submitting || disabled || readonly) return;
    const valid = await validateAll();
    if (!valid) {
      const errorFields = Object.entries(errors)
        .filter((entry): entry is [string, string] => Boolean(entry[1]))
        .map(([name, msg]) => ({ name, errors: [msg] }));
      onFinishFailed?.({ values: { ...internalValues }, errorFields });
      return;
    }
    submitting = true;
    try {
      const transformed = applyRegisteredTransforms(internalValues);
      const payload = omitNil ? omitNilValues(transformed) : transformed;
      await onFinish?.(payload);
      await onsubmit?.(payload);
    } finally {
      submitting = false;
    }
  }

  const formInstance: ProFormInstance = {
    getFieldValue: (name) => internalValues[name],
    getFieldsValue: () => ({ ...internalValues }),
    setFieldValue: setValue,
    setFieldsValue: (patch) => {
      for (const [k, v] of Object.entries(patch)) setValue(k, v);
    },
    resetFields: (names) => {
      if (!names || names.length === 0) {
        reset();
        return;
      }
      const next = { ...internalValues };
      const nextErr = { ...errors };
      for (const n of names) {
        if (n in initialValues) {
          const fn = convertValueRegistry.get(n);
          next[n] = fn ? fn(initialValues[n], next) : initialValues[n];
        } else {
          Reflect.deleteProperty(next, n);
        }
        Reflect.deleteProperty(nextErr, n);
      }
      internalValues = next;
      values = next;
      errors = nextErr;
    },
    validateFields: async (names) => {
      const targets = names && names.length > 0 ? names : Array.from(rulesRegistry.keys());
      for (const n of targets) await validateField(n);
      return { ...internalValues };
    },
    validateAll,
    submit,
    reset,
  };

  export function getFormRef(): ProFormInstance {
    return formInstance;
  }

  $effect(() => {
    formRef?.(formInstance);
  });

  provideFormValuesContext({
    get values() { return internalValues; },
    setFieldValue: setValue,
  });

  provideProFormContext({
    get values() { return internalValues; },
    get errors() { return errors; },
    get readonly() { return readonly; },
    get disabled() { return disabled; },
    get size() { return size; },
    get layout() { return layout; },
    get grid() { return grid; },
    get colProps() { return colProps; },
    get submitting() { return submitting; },
    get validateTrigger() { return validateTrigger; },
    get formRef() { return formInstance; },
    getValue(name) { return internalValues[name]; },
    setValue,
    registerField(name, getRules) {
      rulesRegistry.set(name, getRules);
      return () => rulesRegistry.delete(name);
    },
    registerTransform(name, fn) {
      transformRegistry.set(name, fn);
      return () => transformRegistry.delete(name);
    },
    registerConvertValue(name, fn) {
      convertValueRegistry.set(name, fn);
      untrack(() => {
        if (!convertedKeys.has(name) && Object.prototype.hasOwnProperty.call(internalValues, name)) {
          convertedKeys.add(name);
          const converted = fn(internalValues[name], internalValues);
          if (converted !== internalValues[name]) {
            internalValues = { ...internalValues, [name]: converted };
            values = internalValues;
          }
        }
      });
      return () => {
        convertValueRegistry.delete(name);
      };
    },
    notifyFieldBlur(name) {
      if (triggerList.includes('blur')) void validateField(name);
    },
    validateField,
    validateAll,
    reset,
    submit,
  });

  const submitLabel = $derived(
    (typeof submitter === 'object' ? submitter.searchConfig?.submitText : undefined) ?? i18n.t('common.submit'),
  );
  const resetLabel = $derived(
    (typeof submitter === 'object' ? submitter.searchConfig?.resetText : undefined) ?? i18n.t('common.reset'),
  );
</script>

<form
  data-svadmin-component="ProForm"
  data-layout={layout}
  data-grid={grid ? 'true' : undefined}
  aria-busy={requestLoading || submitting}
  class={cn('svadmin-pro-form space-y-4', className)}
  novalidate
  onsubmit={(e) => {
    e.preventDefault();
    void submit();
  }}
>
  <div
    class={cn(
      grid
        ? 'grid grid-cols-24 gap-4'
        : layout === 'inline'
          ? 'flex flex-wrap items-end gap-4'
          : 'space-y-4',
    )}
    style={grid ? gridRowStyle(rowProps) : undefined}
  >
    {@render children?.()}
  </div>

  {#if submitter !== false && !readonly}
    {#if typeof submitter === 'object' && submitter.render}
      {@render submitter.render({ submit: () => void submit(), reset, submitting, values: internalValues })}
    {:else}
      <div class="flex items-center gap-2 pt-2" data-pro-form-submitter>
        {#if !(typeof submitter === 'object' && submitter.resetButtonProps?.hidden)}
          <Button
            type="button"
            variant="outline"
            disabled={disabled || submitting || (typeof submitter === 'object' && submitter.resetButtonProps?.disabled)}
            onclick={reset}
          >
            {resetLabel}
          </Button>
        {/if}
        <Button
          type="submit"
          disabled={disabled || submitting || (typeof submitter === 'object' && submitter.submitButtonProps?.disabled)}
        >
          {#if submitting || (typeof submitter === 'object' && submitter.submitButtonProps?.loading)}
            <Loader2 class="size-3.5 animate-spin" aria-hidden="true" />
          {/if}
          {submitLabel}
        </Button>
      </div>
    {/if}
  {/if}
</form>
