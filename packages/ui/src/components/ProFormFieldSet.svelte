<script lang="ts">
  import { setContext, untrack, type Snippet } from 'svelte';
  import { useOptionalFormValuesContext } from './form-values-context.js';
  import type { ProFormColProps } from './auto-form-pro-utils.js';
  import {
    getProFormPathValue,
    normalizeProFormFieldName,
    PRO_FORM_FIELDSET_CTX_KEY,
    proFormPathSegments,
    provideProFormContext,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormContextValue,
    type ProFormFieldName,
  } from './pro-form/pro-form-context.svelte.js';
  import { cn } from '../utils.js';

  interface Props {
    label?: string;
    type?: 'group' | 'space';
    direction?: 'horizontal' | 'vertical';
    size?: number | 'small' | 'middle' | 'large';
    disabled?: boolean;
    readonly?: boolean;
    wrap?: boolean;
    name?: ProFormFieldName;
    value?: unknown;
    labelWidth?: number | string | undefined;
    labelAlign?: 'left' | 'right' | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    convertValue?: ((value: unknown, values?: Record<string, unknown>) => unknown) | undefined;
    transform?: ((value: unknown, values?: Record<string, unknown>) => unknown) | undefined;
    onchange?: (value: unknown) => void;
    class?: string;
    children?: Snippet<[unknown]>;
  }

  let {
    label,
    type = 'space',
    direction = 'horizontal',
    size,
    disabled,
    readonly,
    wrap = true,
    name,
    value = $bindable(),
    labelWidth: labelWidthProp,
    labelAlign: labelAlignProp,
    labelCol: labelColProp,
    wrapperCol: wrapperColProp,
    convertValue,
    transform,
    onchange,
    class: className = '',
    children,
  }: Props = $props();

  const formContext = useOptionalFormValuesContext();
  const proFormCtx = useOptionalProFormContext();

  const resolvedPrefix = $derived(normalizeProFormFieldName(name));
  const effectiveDisabled = $derived(disabled ?? Boolean(proFormCtx?.disabled || proFormCtx?.readonly));
  const effectiveSize = $derived(
    size ?? (proFormCtx?.size === 'mini' || proFormCtx?.size === 'small' ? 'small' : proFormCtx?.size === 'large' ? 'large' : 'middle'),
  );

  const resolvedValue = $derived(
    value !== undefined
      ? value
      : name !== undefined && proFormCtx
        ? readProFormValue(proFormCtx, name)
        : name !== undefined && formContext
          ? getProFormPathValue(formContext.values, name)
          : undefined,
  );

  function getTupleArray(): unknown[] {
    const raw = resolvedValue;
    return Array.isArray(raw) ? [...raw] : [];
  }

  function writeTupleSlot(idx: number, nextVal: unknown): void {
    const nextTuple = getTupleArray();
    nextTuple[idx] = nextVal;
    value = nextTuple;
    if (name !== undefined && proFormCtx) writeProFormValue(proFormCtx, name, nextTuple);
    else if (resolvedPrefix && formContext) formContext.setFieldValue?.(resolvedPrefix, nextTuple);
    onchange?.(nextTuple);
  }

  function resolveScopedChildName(childName: ProFormFieldName): ProFormFieldName {
    const childKey = normalizeProFormFieldName(childName) ?? '';
    if (name !== undefined && /^(0|[1-9]\d*)$/.test(childKey)) {
      return [...proFormPathSegments(name), childKey];
    }
    return childName;
  }

  const initialSetName = untrack(() => resolvedPrefix);
  let nextTupleIndex = 0;
  setContext(PRO_FORM_FIELDSET_CTX_KEY, {
    allocateIndex: () => nextTupleIndex++,
    getTupleName: () => initialSetName,
  });

  if (proFormCtx || initialSetName) {
    const scopedCtx: ProFormContextValue = {
      get values() { return proFormCtx ? proFormCtx.values : {}; },
      get errors() {
        if (!proFormCtx) return {};
        if (!resolvedPrefix) return proFormCtx.errors;
        const prefix = `${resolvedPrefix}.`;
        const mapped: Record<string, string | undefined> = { ...proFormCtx.errors };
        for (const [k, msg] of Object.entries(proFormCtx.errors)) {
          if (k.startsWith(prefix)) mapped[k.slice(prefix.length)] = msg;
        }
        return mapped;
      },
      get readonly() { return readonly ?? proFormCtx?.readonly ?? false; },
      get disabled() { return effectiveDisabled; },
      get size() { return proFormCtx?.size ?? 'default'; },
      get layout() { return proFormCtx?.layout ?? 'vertical'; },
      get labelWidth() { return labelWidthProp ?? proFormCtx?.labelWidth; },
      get labelAlign() { return labelAlignProp ?? proFormCtx?.labelAlign; },
      get labelCol() { return labelColProp ?? proFormCtx?.labelCol; },
      get wrapperCol() { return wrapperColProp ?? proFormCtx?.wrapperCol; },
      get grid() { return proFormCtx?.grid ?? false; },
      get colProps() { return proFormCtx?.colProps; },
      get submitting() { return proFormCtx?.submitting ?? false; },
      ...(proFormCtx?.validateTrigger !== undefined ? { get validateTrigger() { return proFormCtx.validateTrigger; } } : {}),
      get scrollToFirstError() { return proFormCtx?.scrollToFirstError; },
      get autoFocusFirstInput() { return proFormCtx?.autoFocusFirstInput; },
      get formRef() { return proFormCtx?.formRef; },
      getValue(childName) {
        const key = normalizeProFormFieldName(childName) ?? '';
        if (/^(0|[1-9]\d*)$/.test(key)) return getTupleArray()[Number(key)];
        return proFormCtx ? readProFormValue(proFormCtx, childName) : undefined;
      },
      setValue(childName, nextVal) {
        const key = normalizeProFormFieldName(childName) ?? '';
        if (/^(0|[1-9]\d*)$/.test(key)) {
          writeTupleSlot(Number(key), nextVal);
          return;
        }
        if (proFormCtx) writeProFormValue(proFormCtx, childName, nextVal);
      },
      getPathValue(childName) {
        const key = normalizeProFormFieldName(childName) ?? '';
        if (/^(0|[1-9]\d*)$/.test(key)) return getTupleArray()[Number(key)];
        return proFormCtx ? readProFormValue(proFormCtx, childName) : undefined;
      },
      setPathValue(childName, nextVal) {
        const key = normalizeProFormFieldName(childName) ?? '';
        if (/^(0|[1-9]\d*)$/.test(key)) {
          writeTupleSlot(Number(key), nextVal);
          return;
        }
        if (proFormCtx) writeProFormValue(proFormCtx, childName, nextVal);
      },
      registerField(childName, getRules) {
        if (!proFormCtx) return () => {};
        return proFormCtx.registerField(resolveScopedChildName(childName), getRules);
      },
      registerTransform(childName, fn) {
        if (!proFormCtx?.registerTransform) return () => {};
        return proFormCtx.registerTransform(resolveScopedChildName(childName), fn);
      },
      registerConvertValue(childName, fn) {
        if (!proFormCtx?.registerConvertValue) return () => {};
        return proFormCtx.registerConvertValue(resolveScopedChildName(childName), fn);
      },
      notifyFieldBlur(childName) {
        proFormCtx?.notifyFieldBlur?.(resolveScopedChildName(childName));
      },
      validateField(childName) {
        if (!proFormCtx) return Promise.resolve(true);
        return proFormCtx.validateField(resolveScopedChildName(childName));
      },
      validateAll() { return proFormCtx ? proFormCtx.validateAll() : Promise.resolve(true); },
      reset() { proFormCtx?.reset(); },
      submit() { return proFormCtx ? proFormCtx.submit() : Promise.resolve(); },
    };
    provideProFormContext(scopedCtx);
  }

  $effect(() => {
    const targetName = untrack(() => name);
    const fn = convertValue;
    if (targetName === undefined || !fn || !proFormCtx?.registerConvertValue) return;
    return proFormCtx.registerConvertValue(targetName, (val, vals) => fn(val, vals));
  });

  $effect(() => {
    const targetName = untrack(() => name);
    const fn = transform;
    if (targetName === undefined || !fn || !proFormCtx?.registerTransform) return;
    return proFormCtx.registerTransform(targetName, (val, vals) => fn(val, vals));
  });

  const gapClass = $derived(
    effectiveSize === 'small' ? 'gap-2' : effectiveSize === 'large' ? 'gap-5' : typeof effectiveSize === 'number' ? '' : 'gap-3',
  );
</script>

<fieldset
  disabled={effectiveDisabled}
  data-svadmin-component="ProFormFieldSet"
  data-fieldset-type={type}
  data-name={resolvedPrefix}
  data-readonly={readonly ?? proFormCtx?.readonly ? 'true' : undefined}
  data-has-convert-value={convertValue ? 'true' : undefined}
  data-has-transform={transform ? 'true' : undefined}
  class={cn(
    'min-w-0 border-0 p-0 m-0',
    type === 'group' && 'rounded-md border border-border/70 p-4',
    className,
  )}
>
  {#if label}
    <legend class="mb-2 text-xs font-semibold text-foreground px-1">{label}</legend>
  {/if}
  <div
    class={cn(
      'flex',
      direction === 'vertical' ? 'flex-col' : 'flex-row items-start',
      wrap && 'flex-wrap',
      gapClass,
    )}
    style={typeof effectiveSize === 'number' ? `gap:${effectiveSize}px;` : undefined}
  >
    {#if children}
      {@render children(resolvedValue)}
    {/if}
  </div>
</fieldset>
