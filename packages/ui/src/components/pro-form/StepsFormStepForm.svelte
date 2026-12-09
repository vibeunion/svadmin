<script lang="ts">
  import { getContext, hasContext, untrack, type Snippet } from 'svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import { gridRowStyle, type ProFormColProps, type ProFormRowProps } from '../auto-form-pro-utils.js';
  import { cn } from '../../utils.js';
  import {
    isProFormThenable,
    normalizeProFormFieldName,
    provideProFormContext,
    STEPS_FORM_CTX_KEY,
    useOptionalProFormContext,
    type ProFormFieldName,
    type StepsFormRegistryContext,
    type StepsFormStepProps,
  } from './pro-form-context.svelte.js';

  interface Props {
    name?: string | undefined;
    title: string;
    description?: string | undefined;
    stepProps?: StepsFormStepProps | undefined;
    initialValues?: Record<string, unknown> | undefined;
    onFinish?:
      | ((values: Record<string, unknown>) => boolean | undefined | Promise<boolean | undefined>)
      | ((values: Record<string, unknown>) => void)
      | ((values: Record<string, unknown>) => Promise<void>)
      | undefined;
    layout?: 'vertical' | 'horizontal' | 'inline' | undefined;
    grid?: boolean | undefined;
    rowProps?: ProFormRowProps | undefined;
    colProps?: ProFormColProps | undefined;
    destroyInactiveStep?: boolean | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  }

  let {
    name,
    title,
    description,
    stepProps,
    initialValues,
    onFinish,
    layout,
    grid,
    rowProps,
    colProps,
    destroyInactiveStep,
    class: className = '',
    children,
  }: Props = $props();

  const uid = $props.id();
  const stepId = untrack(() => name ?? `step-${uid}`);
  const stepsCtx = hasContext(STEPS_FORM_CTX_KEY)
    ? getContext<StepsFormRegistryContext>(STEPS_FORM_CTX_KEY)
    : undefined;
  const parentProCtx = stepsCtx?.proFormCtx ?? useOptionalProFormContext();

  const stepFieldRules = new Map<string, { path: ProFormFieldName; getRules: () => readonly FormRule[] }>();

  function validateStep(): boolean | Promise<boolean> {
    if (!parentProCtx) return true;
    const entries = Array.from(stepFieldRules.values());
    const validateOne = parentProCtx.validateFieldSync ?? ((p: ProFormFieldName) => parentProCtx.validateField(p));
    let allValid = true;
    for (let i = 0; i < entries.length; i += 1) {
      const entry = entries[i];
      if (!entry) continue;
      const res = validateOne(entry.path);
      if (isProFormThenable<boolean>(res)) {
        return (async () => {
          if (!(await res)) allValid = false;
          for (let j = i + 1; j < entries.length; j += 1) {
            const nextEntry = entries[j];
            if (nextEntry && !(await validateOne(nextEntry.path))) allValid = false;
          }
          return allValid;
        })();
      }
      if (!res) allValid = false;
    }
    return allValid;
  }

  $effect(() => {
    if (!stepsCtx) return;
    return stepsCtx.registerStep({
      id: stepId,
      ...(name !== undefined ? { name } : {}),
      title,
      ...(description !== undefined ? { description } : {}),
      ...(stepProps !== undefined ? { stepProps } : {}),
      ...(onFinish !== undefined ? { onFinish } : {}),
      validateStep,
      getFieldKeys: () => Array.from(stepFieldRules.keys()),
    });
  });

  let seeded = false;
  $effect.pre(() => {
    if (!seeded && initialValues && parentProCtx) {
      seeded = true;
      for (const [k, v] of Object.entries(initialValues)) {
        if (parentProCtx.getValue(k) === undefined) {
          parentProCtx.setValue(k, v);
        }
      }
    }
  });

  if (parentProCtx) {
    provideProFormContext({
      get values() { return parentProCtx.values; },
      get errors() { return parentProCtx.errors; },
      get readonly() { return parentProCtx.readonly; },
      get disabled() { return parentProCtx.disabled; },
      get size() { return parentProCtx.size ?? 'default'; },
      get layout() { return layout ?? parentProCtx.layout; },
      get labelWidth() { return parentProCtx.labelWidth; },
      get labelAlign() { return parentProCtx.labelAlign; },
      get labelCol() { return parentProCtx.labelCol; },
      get wrapperCol() { return parentProCtx.wrapperCol; },
      get grid() { return grid ?? parentProCtx.grid; },
      get colProps() { return colProps ?? parentProCtx.colProps; },
      get submitting() { return parentProCtx.submitting; },
      get validateTrigger() { return parentProCtx.validateTrigger ?? (['change', 'blur', 'submit'] as const); },
      get scrollToFirstError() { return parentProCtx.scrollToFirstError; },
      get autoFocusFirstInput() { return parentProCtx.autoFocusFirstInput; },
      get formRef() { return parentProCtx.formRef; },
      getValue: (n) => parentProCtx.getValue(n),
      setValue: (n, v) => parentProCtx.setValue(n, v),
      getPathValue: (n) => parentProCtx.getPathValue ? parentProCtx.getPathValue(n) : parentProCtx.getValue(String(n)),
      setPathValue: (n, v) => {
        if (parentProCtx.setPathValue) parentProCtx.setPathValue(n, v);
        else parentProCtx.setValue(String(n), v);
      },
      registerField: (fieldName, getRules) => {
        const key = normalizeProFormFieldName(fieldName) ?? '';
        if (key) stepFieldRules.set(key, { path: fieldName, getRules });
        const unreg = parentProCtx.registerField(fieldName, getRules);
        return () => {
          if (key) stepFieldRules.delete(key);
          unreg();
        };
      },
      registerTransform: (n, fn) => parentProCtx.registerTransform ? parentProCtx.registerTransform(n, fn) : () => {},
      registerConvertValue: (n, fn) => parentProCtx.registerConvertValue ? parentProCtx.registerConvertValue(n, fn) : () => {},
      notifyFieldBlur: (n) => parentProCtx.notifyFieldBlur?.(n),
      validateField: (n) => parentProCtx.validateField(n),
      validateFieldSync: parentProCtx.validateFieldSync
        ? (n) => parentProCtx.validateFieldSync?.(n) ?? parentProCtx.validateField(n)
        : undefined,
      validateAll: () => parentProCtx.validateAll(),
      reset: () => parentProCtx.reset(),
      submit: () => parentProCtx.submit(),
    });
  }

  const isActive = $derived(stepsCtx ? stepsCtx.isStepActive(stepId) : true);
  const effectiveGrid = $derived(grid ?? parentProCtx?.grid ?? false);
  const effectiveDestroy = $derived(destroyInactiveStep ?? stepsCtx?.destroyInactiveStep ?? false);
</script>

{#if !effectiveDestroy || isActive}
  <div
    hidden={!isActive}
    aria-hidden={!isActive ? 'true' : undefined}
    data-svadmin-component="StepsFormStepForm"
    data-step-id={stepId}
    data-step-name={name ?? title}
    class={cn(effectiveGrid ? 'grid grid-cols-24 gap-4' : 'space-y-4', !isActive && 'hidden', className)}
    style={effectiveGrid ? gridRowStyle(rowProps) : undefined}
  >
    {@render children?.()}
  </div>
{/if}
