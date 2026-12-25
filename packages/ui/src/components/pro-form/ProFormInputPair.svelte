<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import InputPair, { type InputPairSize, type InputPairValue } from '../InputPair.svelte';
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
  } from './pro-form-context.svelte.js';

  export interface ProFormInputPairProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: [string, string] | undefined;
    separator?: string | undefined;
    value?: InputPairValue | undefined;
    size?: InputPairSize | undefined;
    allowClear?: boolean | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | [boolean, boolean] | undefined;
    disabled?: boolean | [boolean, boolean] | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?: ((values: InputPairValue) => void) | undefined;
    onChange?: ((values: InputPairValue) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    placeholder,
    separator = '~',
    value = $bindable<InputPairValue | undefined>(undefined),
    size,
    allowClear = true,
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
    onChange,
  }: ProFormInputPairProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);

  const currentPair = $derived<InputPairValue>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      if (Array.isArray(raw)) {
        return [String(raw[0] ?? ''), String(raw[1] ?? '')];
      }
      return ['', ''];
    })(),
  );

  function updatePair(next: InputPairValue): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
    onChange?.(next);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  {rules}
  readonly={typeof readonly === 'boolean' ? readonly : undefined}
  disabled={typeof disabled === 'boolean' ? disabled : undefined}
  {hidden}
  {width}
  {colProps}
  {labelCol}
  {wrapperCol}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  value={currentPair}
>
  {#snippet children({ controlId, disabled: shellDisabled, readonly: shellReadonly, invalid })}
    <InputPair
      id={controlId}
      values={currentPair}
      {placeholder}
      {separator}
      {size}
      {allowClear}
      disabled={Array.isArray(disabled) ? disabled : shellDisabled}
      readOnly={Array.isArray(readonly) ? readonly : shellReadonly}
      {invalid}
      ariaLabel={label}
      onchange={updatePair}
    />
  {/snippet}
</ProFormFieldShell>
