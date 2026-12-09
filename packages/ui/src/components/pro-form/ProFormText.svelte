<script lang="ts">
  import { untrack } from 'svelte';
  import { Input } from '../ui/input/index.js';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { allocateFieldSetSlotName, normalizeProFormFieldName, readProFormValue, writeProFormValue, useOptionalProFormContext, type ProFormFieldName, type ProFormFieldWidth, type ProFormValueHook } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    ariaLabel?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: string | undefined;
    value?: string | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    colSize?: number | undefined;
    allowClear?: boolean | undefined;
    maxLength?: number | undefined;
    showWordLimit?: boolean | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    onchange?: ((value: string) => void) | undefined;
  }

  let {
    name,
    label,
    ariaLabel,
    tooltip,
    placeholder = '',
    value = $bindable(''),
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    colSize,
    allowClear = false,
    maxLength,
    showWordLimit = false,
    convertValue,
    transform,
    onchange,
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentValue = $derived(String((activeName && ctx ? readProFormValue(ctx, activeName) : value) ?? ''));

  function updateValue(next: string): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell name={activeName} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} {colSize} {convertValue} {transform} value={currentValue}>
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <Input
      id={controlId}
      name={htmlName}
      value={currentValue}
      {placeholder}
      aria-label={ariaLabel}
      disabled={fieldDisabled}
      {allowClear}
      {maxLength}
      {showWordLimit}
      aria-invalid={invalid ? 'true' : undefined}
      oninput={(e) => updateValue((e.currentTarget as HTMLInputElement).value)}
      onclear={() => updateValue('')}
    />
  {/snippet}
</ProFormFieldShell>
