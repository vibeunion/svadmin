<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
    type ProFormValueHook,
  } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    rules?: readonly FormRule[] | undefined;
    required?: boolean | undefined;
    tooltip?: string | undefined;
    extra?: string | Snippet | undefined;
    help?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    colSize?: number | undefined;
    layout?: 'vertical' | 'horizontal' | 'inline' | undefined;
    labelWidth?: number | string | undefined;
    labelAlign?: 'left' | 'right' | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    value?: unknown;
    onchange?: ((value: unknown) => void) | undefined;
    class?: string | undefined;
    children?: Snippet<[{
      value: unknown;
      setValue: (next: unknown) => void;
      error: string | undefined;
      disabled: boolean;
      readonly: boolean;
      controlId: string;
      invalid: boolean;
      fieldProps?: Record<string, unknown>;
    }]> | undefined;
  }

  let {
    name,
    label,
    rules,
    required,
    tooltip,
    extra,
    help,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    colSize,
    layout,
    labelWidth,
    labelAlign,
    labelCol,
    wrapperCol,
    convertValue,
    transform,
    addonBefore,
    addonAfter,
    formItemProps,
    fieldProps,
    value = $bindable<unknown>(undefined),
    onchange,
    class: className = '',
    children: slotChildren,
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const currentValue = $derived(activeName && ctx ? readProFormValue(ctx, activeName) : value);

  function setValue(next: unknown): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {rules}
  {required}
  {tooltip}
  {extra}
  {help}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  {colSize}
  {layout}
  {labelWidth}
  {labelAlign}
  {labelCol}
  {wrapperCol}
  {convertValue}
  {transform}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  value={currentValue}
  class={className}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid, error, fieldProps: fp })}
    {@render slotChildren?.({
      value: currentValue,
      setValue,
      error,
      disabled: fieldDisabled,
      readonly: fieldReadonly,
      controlId,
      invalid,
      fieldProps: fp,
    })}
  {/snippet}
</ProFormFieldShell>
