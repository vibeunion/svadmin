<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import PercentInput from '../PercentInput.svelte';
  import type { NumericInputLocale } from '../numeric-format.js';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  export interface ProFormPercentProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: string | undefined;
    value?: number | null | undefined;
    locale?: NumericInputLocale | undefined;
    scale?: '100' | '1' | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    precision?: number | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?: ((value: number | null) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    placeholder,
    value = $bindable<number | null | undefined>(null),
    locale,
    scale = '100',
    min,
    max,
    step,
    precision,
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    labelCol,
    wrapperCol,
    addonBefore,
    addonAfter,
    formItemProps,
    fieldProps,
    onchange,
  }: ProFormPercentProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentValue = $derived<number | null>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      if (raw === null || raw === undefined || raw === '') return null;
      const num = typeof raw === 'number' ? raw : Number(raw);
      return Number.isFinite(num) ? num : null;
    })(),
  );

  function updateValue(next: number | null): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  {rules}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  {labelCol}
  {wrapperCol}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  value={currentValue}
>
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <PercentInput
      id={controlId}
      name={htmlName}
      {placeholder}
      {locale}
      {scale}
      {min}
      {max}
      {step}
      {precision}
      disabled={fieldDisabled}
      {required}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
