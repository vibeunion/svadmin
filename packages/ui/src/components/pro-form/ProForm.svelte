<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte';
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
  import {
    focusFirstActionableControl,
    formLayoutStyle,
    scrollFieldIntoView,
  } from '../auto-form-values.js';
  import { cn } from '../../utils.js';
  import {
    applyProFormTransforms,
    deserializeProFormUrlValue,
    getProFormPathValue,
    hasProFormPathValue,
    normalizeProFormFieldName,
    provideProFormContext,
    runFieldValidationRules,
    setProFormPathValue,
    type ProFormFieldName,
    type ProFormFinishFailedInfo,
    type ProFormInstance,
    type ProFormSubmitterConfig,
    type ProFormValueHook,
  } from './pro-form-context.svelte.js';

  export interface ProFormProps {
    initialValues?: Record<string, unknown> | undefined;
    values?: Record<string, unknown> | undefined;
    request?: ((params?: Record<string, unknown>) => Promise<Record<string, unknown>>) | undefined;
    params?: Record<string, unknown> | undefined;
    onRequestError?: ((error: unknown) => void) | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    layout?: 'vertical' | 'horizontal' | 'inline' | undefined;
    labelWidth?: number | string | undefined;
    labelAlign?: 'left' | 'right' | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    grid?: boolean | undefined;
    rowProps?: ProFormRowProps | undefined;
    colProps?: ProFormColProps | undefined;
    omitNil?: boolean | undefined;
    syncToUrl?: boolean | undefined;
    syncToUrlAsImportant?: boolean | undefined;
    syncToInitialValues?: boolean | undefined;
    validateTrigger?: 'change' | 'blur' | 'submit' | ReadonlyArray<'change' | 'blur' | 'submit'> | undefined;
    scrollToFirstError?:
      | boolean
      | {
          behavior?: 'auto' | 'instant' | 'smooth';
          block?: 'start' | 'center' | 'end' | 'nearest';
          inline?: 'start' | 'center' | 'end' | 'nearest';
        }
      | undefined;
    autoFocusFirstInput?: boolean | undefined;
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
    params,
    onRequestError,
    readonly = false,
    disabled = false,
    size = 'default',
    layout = 'vertical',
    labelWidth,
    labelAlign = 'left',
    labelCol,
    wrapperCol,
    grid = false,
    rowProps,
    colProps,
    omitNil = true,
    syncToUrl = false,
    syncToUrlAsImportant = false,
    syncToInitialValues = false,
    validateTrigger = ['change', 'blur', 'submit'],
    scrollToFirstError = true,
    autoFocusFirstInput = false,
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

  function readUrlOverrides(template: Record<string, unknown>): Record<string, unknown> {
    if ((!syncToUrl && !syncToUrlAsImportant) || typeof window === 'undefined' || !window.location.search) return {};
    const out: Record<string, unknown> = {};
    const sp = new URLSearchParams(window.location.search);
    sp.forEach((raw, key) => {
      out[key] = deserializeProFormUrlValue(raw, getProFormPathValue(template, key));
    });
    return out;
  }

  let internalValues = $state<Record<string, unknown>>({});
  let seedDone = false;
  $effect.pre(() => {
    if (!seedDone) {
      seedDone = true;
      const base = { ...initialValues, ...values };
      const urlPatch = readUrlOverrides(base);
      const merged = syncToUrlAsImportant
        ? { ...base, ...urlPatch }
        : { ...urlPatch, ...initialValues, ...values, ...urlPatch };
      internalValues = merged;
      values = merged;
    }
  });

  let errors = $state<Record<string, string | undefined>>({});
  let submitting = $state(false);
  let requestLoading = $state(false);
  let formElement = $state<HTMLFormElement | undefined>(undefined);
  let autoFocusedOnce = false;
  const rulesRegistry = new Map<string, { path: ProFormFieldName; getRules: () => readonly FormRule[] }>();
  const transformRegistry = new Map<string, { path: ProFormFieldName; fn: ProFormValueHook }>();
  const convertValueRegistry = new Map<string, { path: ProFormFieldName; fn: ProFormValueHook }>();
  const convertedKeys = new Set<string>();
  const urlSyncedKeys = new Set<string>();

  function applyRegisteredConvertValues(raw: Record<string, unknown>): Record<string, unknown> {
    let next = { ...raw };
    for (const [key, entry] of convertValueRegistry.entries()) {
      if (hasProFormPathValue(next, entry.path)) {
        const cur = getProFormPathValue(next, entry.path);
        const converted = entry.fn(cur, next);
        next = setProFormPathValue(next, entry.path, converted);
        convertedKeys.add(key);
      }
    }
    return next;
  }

  function applyRegisteredTransforms(raw: Record<string, unknown>): Record<string, unknown> {
    return applyProFormTransforms(raw, transformRegistry);
  }

  const triggerList = $derived(Array.isArray(validateTrigger) ? validateTrigger : [validateTrigger]);
  let lastInitialSignature = untrack(() => JSON.stringify(initialValues));
  $effect(() => {
    if (!syncToInitialValues) return;
    const sig = JSON.stringify(initialValues);
    if (sig === lastInitialSignature) return;
    lastInitialSignature = sig;
    convertedKeys.clear();
    const base = syncToUrlAsImportant ? { ...initialValues, ...readUrlOverrides(initialValues) } : { ...initialValues };
    const next = applyRegisteredConvertValues(base);
    internalValues = next;
    values = next;
  });

  const paramsSig = $derived(params ? JSON.stringify(params) : '');
  $effect(() => {
    void paramsSig;
    const loader = request;
    if (!loader) return;
    let cancelled = false;
    requestLoading = true;
    void loader(params)
      .then((res) => {
        if (!cancelled && res && typeof res === 'object') {
          convertedKeys.clear();
          const merged = { ...internalValues, ...res };
          const withUrl = syncToUrlAsImportant ? { ...merged, ...readUrlOverrides(merged) } : merged;
          const next = applyRegisteredConvertValues(withUrl);
          internalValues = next;
          values = next;
        }
      })
      .catch((err) => {
        if (!cancelled) onRequestError?.(err);
      })
      .finally(() => {
        if (!cancelled) requestLoading = false;
      });
    return () => { cancelled = true; };
  });

  function setValue(name: ProFormFieldName, next: unknown): void {
    const fieldKey = normalizeProFormFieldName(name) ?? '';
    if (!fieldKey) return;
    const updated = setProFormPathValue(internalValues, name, next);
    internalValues = updated;
    values = updated;
    if (triggerList.includes('change')) {
      void validateField(name);
    } else if (errors[fieldKey]) {
      const { [fieldKey]: _drop, ...rest } = errors;
      errors = rest;
    }
    onValuesChange?.({ [fieldKey]: next }, updated);
    if ((syncToUrl || syncToUrlAsImportant) && typeof window !== 'undefined' && typeof window.history?.replaceState === 'function') {
      urlSyncedKeys.add(fieldKey);
      const url = new URL(window.location.href);
      if (next === undefined || next === null || next === '') url.searchParams.delete(fieldKey);
      else url.searchParams.set(fieldKey, typeof next === 'object' ? JSON.stringify(next) : String(next));
      window.history.replaceState(null, '', url.toString());
    }
  }

  async function validateField(name: ProFormFieldName): Promise<boolean> {
    const fieldKey = normalizeProFormFieldName(name) ?? '';
    const entry = rulesRegistry.get(fieldKey);
    if (!entry) return true;
    const val = getProFormPathValue(internalValues, entry.path);
    const msg = await runFieldValidationRules(fieldKey, val, entry.getRules(), internalValues);
    if (msg) {
      errors = { ...errors, [fieldKey]: msg };
      return false;
    }
    if (errors[fieldKey]) {
      const { [fieldKey]: _drop, ...rest } = errors;
      errors = rest;
    }
    return true;
  }

  async function validateAll(): Promise<boolean> {
    const nextErrors: Record<string, string | undefined> = {};
    let valid = true;
    for (const [key, entry] of rulesRegistry.entries()) {
      const val = getProFormPathValue(internalValues, entry.path);
      const msg = await runFieldValidationRules(key, val, entry.getRules(), internalValues);
      if (msg) {
        nextErrors[key] = msg;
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
    if ((syncToUrl || syncToUrlAsImportant) && typeof window !== 'undefined' && typeof window.history?.replaceState === 'function') {
      const url = new URL(window.location.href);
      for (const k of urlSyncedKeys) url.searchParams.delete(k);
      for (const k of Object.keys(initialValues)) url.searchParams.delete(k);
      for (const k of rulesRegistry.keys()) url.searchParams.delete(k);
      window.history.replaceState(null, '', url.toString());
    }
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
      if (scrollToFirstError && formElement) {
        await tick();
        const firstErr = formElement.querySelector<HTMLElement>('[aria-invalid="true"], [data-pro-form-error]');
        const target = firstErr?.closest<HTMLElement>('[data-svadmin-pro-field]') ?? firstErr;
        if (target) {
          if (typeof scrollToFirstError === 'object' && typeof target.scrollIntoView === 'function') {
            target.scrollIntoView(scrollToFirstError);
          } else {
            scrollFieldIntoView(target);
          }
          focusFirstActionableControl(target);
        }
      }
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

  function setFieldValueImperative(name: ProFormFieldName, next: unknown): void {
    const fieldKey = normalizeProFormFieldName(name) ?? '';
    if (!fieldKey) return;
    let resolvedNext = next;
    const directEntry = convertValueRegistry.get(fieldKey);
    if (directEntry) {
      resolvedNext = directEntry.fn(resolvedNext, internalValues);
      convertedKeys.add(fieldKey);
    }
    setValue(name, resolvedNext);
    if (resolvedNext !== null && typeof resolvedNext === 'object' && !Array.isArray(resolvedNext)) {
      const prefix = `${fieldKey}.`;
      let updated = internalValues;
      let changed = false;
      for (const [key, entry] of convertValueRegistry.entries()) {
        if (!key.startsWith(prefix) || !hasProFormPathValue(updated, entry.path)) continue;
        const cur = getProFormPathValue(updated, entry.path);
        const converted = entry.fn(cur, updated);
        if (converted !== cur) {
          updated = setProFormPathValue(updated, entry.path, converted);
          changed = true;
        }
        convertedKeys.add(key);
      }
      if (changed) {
        internalValues = updated;
        values = updated;
      }
    }
  }

  const formInstance: ProFormInstance = {
    getFieldValue: (name) => getProFormPathValue(internalValues, name),
    getFieldsValue: () => ({ ...internalValues }),
    setFieldValue: setFieldValueImperative,
    setFieldsValue: (patch) => {
      for (const [k, v] of Object.entries(patch)) setFieldValueImperative(k, v);
    },
    resetFields: (names) => {
      if (!names || names.length === 0) {
        reset();
        return;
      }
      let next = { ...internalValues };
      const nextErr = { ...errors };
      for (const n of names) {
        const key = normalizeProFormFieldName(n) ?? '';
        if (hasProFormPathValue(initialValues, n)) {
          const entry = convertValueRegistry.get(key);
          const initVal = getProFormPathValue(initialValues, n);
          next = setProFormPathValue(next, n, entry ? entry.fn(initVal, next) : initVal);
        } else if (!Array.isArray(n)) {
          Reflect.deleteProperty(next, key);
        }
        Reflect.deleteProperty(nextErr, key);
      }
      internalValues = next;
      values = next;
      errors = nextErr;
    },
    validateFields: async (names) => {
      const targets: ProFormFieldName[] = names && names.length > 0 ? names : Array.from(rulesRegistry.values()).map((e) => e.path);
      const errorFields: Array<{ name: string; errors: string[] }> = [];
      for (const n of targets) {
        const key = normalizeProFormFieldName(n) ?? '';
        const ok = await validateField(n);
        const msg = errors[key];
        if (!ok && msg) errorFields.push({ name: key, errors: [msg] });
      }
      if (errorFields.length > 0) {
        const failInfo: ProFormFinishFailedInfo = { values: { ...internalValues }, errorFields };
        throw failInfo;
      }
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

  $effect(() => {
    if (!autoFocusFirstInput || autoFocusedOnce || !formElement || readonly || disabled) return;
    autoFocusedOnce = true;
    queueMicrotask(() => {
      if (formElement) focusFirstActionableControl(formElement);
    });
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
    get labelWidth() { return labelWidth; },
    get labelAlign() { return labelAlign; },
    get labelCol() { return labelCol; },
    get wrapperCol() { return wrapperCol; },
    get grid() { return grid; },
    get colProps() { return colProps; },
    get submitting() { return submitting; },
    get validateTrigger() { return validateTrigger; },
    get scrollToFirstError() { return scrollToFirstError; },
    get autoFocusFirstInput() { return autoFocusFirstInput; },
    get formRef() { return formInstance; },
    getValue(name) { return getProFormPathValue(internalValues, name); },
    setValue,
    getPathValue(name) { return getProFormPathValue(internalValues, name); },
    setPathValue: setValue,
    registerField(name, getRules) {
      const key = normalizeProFormFieldName(name) ?? '';
      if (!key) return () => {};
      rulesRegistry.set(key, { path: name, getRules });
      return () => rulesRegistry.delete(key);
    },
    registerTransform(name, fn) {
      const key = normalizeProFormFieldName(name) ?? '';
      if (!key) return () => {};
      transformRegistry.set(key, { path: name, fn });
      return () => transformRegistry.delete(key);
    },
    registerConvertValue(name, fn) {
      const key = normalizeProFormFieldName(name) ?? '';
      if (!key) return () => {};
      convertValueRegistry.set(key, { path: name, fn });
      untrack(() => {
        if (!convertedKeys.has(key) && hasProFormPathValue(internalValues, name)) {
          convertedKeys.add(key);
          const cur = getProFormPathValue(internalValues, name);
          const converted = fn(cur, internalValues);
          if (converted !== cur) {
            internalValues = setProFormPathValue(internalValues, name, converted);
            values = internalValues;
          }
        }
      });
      return () => {
        convertValueRegistry.delete(key);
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
  bind:this={formElement}
  data-svadmin-component="ProForm"
  data-layout={layout}
  data-label-align={labelAlign}
  data-grid={grid ? 'true' : undefined}
  style={formLayoutStyle(labelWidth, labelCol?.span)}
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
