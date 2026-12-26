<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import CurrencyCodeInput, {
    DEFAULT_ISO4217_CURRENCY_PRESETS,
    type CurrencyCodePresetOption,
    type CurrencyCodeValidationResult,
  } from '../CurrencyCodeInput.svelte';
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

  export interface ProFormCurrencyCodeProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly CurrencyCodePresetOption[] | undefined;
    displayLocale?: string | undefined;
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
      | ((code: string, validation: CurrencyCodeValidationResult) => void)
      | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable('USD'),
    presets = DEFAULT_ISO4217_CURRENCY_PRESETS,
    displayLocale = 'en',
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
  }: ProFormCurrencyCodeProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentCode = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : 'USD';
    })(),
  );

  function handleCurrencyChange(
    nextCode: string,
    validation: CurrencyCodeValidationResult,
  ): void {
    value = nextCode;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextCode);
    onchange?.(nextCode, validation);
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
  value={currentCode}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <CurrencyCodeInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentCode}
      {presets}
      {displayLocale}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'ISO 4217 currency code'}
      onchange={handleCurrencyChange}
    />
  {/snippet}
</ProFormFieldShell>
