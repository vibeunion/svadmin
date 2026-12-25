<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import OtpInput from '../OtpInput.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    writeProFormValue,
    useOptionalProFormContext,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    length?: number | undefined;
    type?: 'number' | 'text' | 'alphanumeric' | undefined;
    mask?: boolean | string | undefined;
    separator?: string | ((index: number, character: string) => string | undefined) | undefined;
    separatorInterval?: number | undefined;
    status?: 'error' | 'warning' | 'normal' | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | 'sm' | 'md' | 'lg' | undefined;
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
    onchange?: ((value: string) => void) | undefined;
    onFinish?: ((value: string) => void | Promise<void>) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable(''),
    length = 6,
    type = 'alphanumeric',
    mask = false,
    separator,
    separatorInterval,
    status = 'normal',
    size,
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
    onFinish,
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentValue = $derived(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : '';
    })(),
  );

  function updateValue(next: string): void {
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
  {#snippet children({ disabled: fieldDisabled, invalid, fieldProps: fp })}
    <OtpInput
      aria-label={label ?? htmlName ?? 'Verification code'}
      length={typeof fp['length'] === 'number' ? fp['length'] : length}
      type={fp['type'] === 'number' || fp['type'] === 'text' || fp['type'] === 'alphanumeric' ? fp['type'] : type}
      mask={typeof fp['mask'] === 'boolean' || typeof fp['mask'] === 'string' ? fp['mask'] : mask}
      {...(separator !== undefined ? { separator } : {})}
      {...(typeof fp['separatorInterval'] === 'number'
        ? { separatorInterval: fp['separatorInterval'] }
        : separatorInterval !== undefined
          ? { separatorInterval }
          : {})}
      status={invalid ? 'error' : status}
      {...(size !== undefined ? { size } : {})}
      disabled={fieldDisabled}
      readonly={Boolean(readonly)}
      value={currentValue}
      onchange={updateValue}
      {...(onFinish ? { onFinish } : {})}
    />
  {/snippet}
</ProFormFieldShell>
