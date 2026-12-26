<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import LocaleCodeInput, {
    DEFAULT_BCP47_LOCALE_PRESETS,
    type LocaleCodePresetOption,
    type LocaleValidationResult,
  } from '../LocaleCodeInput.svelte';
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

  export interface ProFormLocaleCodeProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly LocaleCodePresetOption[] | undefined;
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
      | ((localeTag: string, validation: LocaleValidationResult) => void)
      | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable('en-US'),
    presets = DEFAULT_BCP47_LOCALE_PRESETS,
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
  }: ProFormLocaleCodeProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentLocale = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : 'en-US';
    })(),
  );

  function handleLocaleChange(
    nextLocale: string,
    validation: LocaleValidationResult,
  ): void {
    value = nextLocale;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextLocale);
    onchange?.(nextLocale, validation);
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
  value={currentLocale}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <LocaleCodeInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentLocale}
      {presets}
      {displayLocale}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'BCP 47 locale tag'}
      onchange={handleLocaleChange}
    />
  {/snippet}
</ProFormFieldShell>
