<script lang="ts">
  import { setContext, untrack, type Snippet } from 'svelte';
  import { useOptionalFormValuesContext } from './form-values-context.js';
  import {
    provideProFormContext,
    useOptionalProFormContext,
    type ProFormContextValue,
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
    name?: string;
    value?: unknown;
    transform?: (value: unknown) => unknown;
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
    transform,
    onchange,
    class: className = '',
    children,
  }: Props = $props();

  const formContext = useOptionalFormValuesContext();
  const proFormCtx = useOptionalProFormContext();

  const effectiveDisabled = $derived(disabled ?? Boolean(proFormCtx?.disabled || proFormCtx?.readonly));
  const effectiveSize = $derived(
    size ?? (proFormCtx?.size === 'mini' || proFormCtx?.size === 'small' ? 'small' : proFormCtx?.size === 'large' ? 'large' : 'middle'),
  );

  const resolvedValue = $derived(
    value !== undefined
      ? value
      : name && proFormCtx
        ? proFormCtx.getValue(name)
        : name && formContext
          ? formContext.values[name]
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
    if (name && proFormCtx) proFormCtx.setValue(name, nextTuple);
    else if (name && formContext) formContext.setFieldValue?.(name, nextTuple);
    onchange?.(nextTuple);
  }

  const initialSetName = untrack(() => name);
  let nextTupleIndex = 0;
  setContext(Symbol.for('svadmin-pro-form-fieldset'), {
    allocateIndex: () => nextTupleIndex++,
    getTupleName: () => initialSetName,
  });

  if (proFormCtx || initialSetName) {
    const scopedCtx: ProFormContextValue = {
      get values() { return proFormCtx ? proFormCtx.values : {}; },
      get errors() { return proFormCtx ? proFormCtx.errors : {}; },
      get readonly() { return readonly ?? proFormCtx?.readonly ?? false; },
      get disabled() { return effectiveDisabled; },
      get size() { return proFormCtx?.size ?? 'default'; },
      get layout() { return proFormCtx?.layout ?? 'vertical'; },
      get grid() { return proFormCtx?.grid ?? false; },
      get colProps() { return proFormCtx?.colProps; },
      get submitting() { return proFormCtx?.submitting ?? false; },
      ...(proFormCtx?.validateTrigger !== undefined ? { get validateTrigger() { return proFormCtx.validateTrigger; } } : {}),
      get formRef() { return proFormCtx?.formRef; },
      getValue(childName) {
        if (/^(0|[1-9]\d*)$/.test(childName)) return getTupleArray()[Number(childName)];
        return proFormCtx ? proFormCtx.getValue(childName) : undefined;
      },
      setValue(childName, nextVal) {
        if (/^(0|[1-9]\d*)$/.test(childName)) {
          writeTupleSlot(Number(childName), nextVal);
          return;
        }
        proFormCtx?.setValue(childName, nextVal);
      },
      registerField(childName, getRules) {
        if (!proFormCtx) return () => {};
        const key = name && /^(0|[1-9]\d*)$/.test(childName) ? `${name}.${childName}` : childName;
        return proFormCtx.registerField(key, getRules);
      },
      registerTransform(childName, fn) {
        return proFormCtx?.registerTransform ? proFormCtx.registerTransform(childName, fn) : () => {};
      },
      registerConvertValue(childName, fn) {
        return proFormCtx?.registerConvertValue ? proFormCtx.registerConvertValue(childName, fn) : () => {};
      },
      notifyFieldBlur(childName) { proFormCtx?.notifyFieldBlur?.(childName); },
      validateField(childName) { return proFormCtx ? proFormCtx.validateField(childName) : Promise.resolve(true); },
      validateAll() { return proFormCtx ? proFormCtx.validateAll() : Promise.resolve(true); },
      reset() { proFormCtx?.reset(); },
      submit() { return proFormCtx ? proFormCtx.submit() : Promise.resolve(); },
    };
    provideProFormContext(scopedCtx);
  }

  $effect(() => {
    const targetName = untrack(() => name);
    const fn = transform;
    if (!targetName || !fn || !proFormCtx?.registerTransform) return;
    return proFormCtx.registerTransform(targetName, (val) => fn(val));
  });

  const gapClass = $derived(
    effectiveSize === 'small' ? 'gap-2' : effectiveSize === 'large' ? 'gap-5' : typeof effectiveSize === 'number' ? '' : 'gap-3',
  );
</script>

<fieldset
  disabled={effectiveDisabled}
  data-svadmin-component="ProFormFieldSet"
  data-fieldset-type={type}
  data-name={name}
  data-readonly={readonly ?? proFormCtx?.readonly ? 'true' : undefined}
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
