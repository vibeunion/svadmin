<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import MacAddressInput, {
    DEFAULT_MAC_ADDRESS_PRESETS,
    type MacAddressPresetOption,
    type MacAddressValidationResult,
  } from '../MacAddressInput.svelte';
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

  export interface ProFormMacAddressProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly MacAddressPresetOption[] | undefined;
    allowEui64?: boolean | undefined;
    placeholder?: string | undefined;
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
    onchange?:
      | ((mac: string, analysis: MacAddressValidationResult) => void)
      | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable('00:1A:2B:3C:4D:5E'),
    presets = DEFAULT_MAC_ADDRESS_PRESETS,
    allowEui64 = true,
    placeholder,
    required,
    rules,
    readonly = false,
    disabled = false,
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
  }: ProFormMacAddressProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentMac = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : '00:1A:2B:3C:4D:5E';
    })(),
  );

  function handleMacChange(
    nextMac: string,
    analysis: MacAddressValidationResult,
  ): void {
    value = nextMac;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextMac);
    onchange?.(nextMac, analysis);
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
  value={currentMac}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <MacAddressInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentMac}
      {presets}
      {allowEui64}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'IEEE 802 MAC address'}
      onchange={handleMacChange}
    />
  {/snippet}
</ProFormFieldShell>
